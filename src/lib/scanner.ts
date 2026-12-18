/**
 * Scanner core — ported from the PUP Bataan gate capstone
 * (src/lib/scanner/core.ts) and upgraded for IS SYSTEM punch flows.
 * Framework-free and dependency-free so it is unit-testable with vitest.
 */

export const SCANNER_FORMATS = [
  "code_128",
  "code_39",
  "qr_code",
  "ean_13",
  "ean_8",
  "upc_a",
  "upc_e",
  "itf",
  "codabar",
  "data_matrix",
] as const;
export type ScannerFormat = (typeof SCANNER_FORMATS)[number];

export type Terminator = "enter" | "tab" | "enter_or_tab";

/** System-wide policy (mirrors capstone ScannerPolicy). */
export interface ScannerPolicy {
  cooldownMs: number;
  minLength: number;
  maxInterKeyMs: number;
  terminator: Terminator;
  formats: ScannerFormat[];
}

export const DEFAULT_SCANNER_POLICY: ScannerPolicy = {
  cooldownMs: 3000,
  minLength: 4,
  maxInterKeyMs: 35,
  terminator: "enter_or_tab",
  formats: [...SCANNER_FORMATS],
};

export const MAX_BARCODE_LENGTH = 128;

/** Minimum gap between an auto IN→OUT (or OUT→IN) direction flip. */
export const AUTO_TOGGLE_MIN_MS = 10_000;

/** Strip configured prefix/suffix, control characters and whitespace. */
export function normalizeScan(raw: string, prefix = "", suffix = ""): string {
  let v = String(raw ?? "").replace(/[\u0000-\u001F\u007F]/g, "").trim();
  if (prefix && v.startsWith(prefix)) v = v.slice(prefix.length);
  if (suffix && v.endsWith(suffix)) v = v.slice(0, v.length - suffix.length);
  return v.trim();
}

export type ValidationResult =
  | { ok: true; value: string }
  | { ok: false; reason: string };

export function validateBarcode(value: string, minLength: number): ValidationResult {
  if (!value) return { ok: false, reason: "Empty scan" };
  if (value.length < minLength)
    return { ok: false, reason: `Too short (min ${minLength} characters)` };
  if (value.length > MAX_BARCODE_LENGTH)
    return { ok: false, reason: `Too long (max ${MAX_BARCODE_LENGTH} characters)` };
  if (!/^[\x20-\x7E]+$/.test(value))
    return { ok: false, reason: "Contains unsupported characters" };
  return { ok: true, value };
}

/** Suppresses repeats of the same credential at the same zone within `cooldownMs`. */
export class DedupeCache {
  private seen = new Map<string, number>();
  cooldownMs: number;
  constructor(cooldownMs: number) {
    this.cooldownMs = cooldownMs;
  }

  /** Returns true when `key` was already seen within the cooldown window. */
  isDuplicate(key: string, now: number): boolean {
    const last = this.seen.get(key);
    if (last !== undefined && now - last < this.cooldownMs) return true;
    this.seen.set(key, now);
    if (this.seen.size > 500) {
      for (const [k, t] of this.seen)
        if (now - t >= this.cooldownMs) this.seen.delete(k);
    }
    return false;
  }

  clear() {
    this.seen.clear();
  }
}

export interface BurstConfig {
  minLength: number;
  maxInterKeyMs: number;
  terminator: Terminator;
}

export type BurstResult =
  | { kind: "none" }
  | { kind: "scan"; value: string; avgIntervalMs: number };

/**
 * Distinguishes keyboard-emulating (HID) barcode scanners from humans.
 * Scanners emit characters ~1–20 ms apart and finish with Enter/Tab; humans
 * type at ~80–250 ms per key. Ported unchanged from the capstone.
 */
export class KeystrokeBurstDetector {
  private chars: string[] = [];
  private times: number[] = [];
  config: BurstConfig;
  constructor(config: BurstConfig) {
    this.config = config;
  }

  reset() {
    this.chars = [];
    this.times = [];
  }

  get pending(): number {
    return this.chars.length;
  }

  private isTerminator(key: string): boolean {
    const t = this.config.terminator;
    return (
      (key === "Enter" && (t === "enter" || t === "enter_or_tab")) ||
      (key === "Tab" && (t === "tab" || t === "enter_or_tab"))
    );
  }

  private get staleAfterMs(): number {
    return Math.max(100, this.config.maxInterKeyMs * 4);
  }

  feed(key: string, now: number): BurstResult {
    const last = this.times[this.times.length - 1];
    if (last !== undefined && now - last > this.staleAfterMs) this.reset();

    if (this.isTerminator(key)) {
      const result = this.evaluate();
      this.reset();
      return result;
    }

    if (key.length === 1) {
      this.chars.push(key);
      this.times.push(now);
      if (this.chars.length > MAX_BARCODE_LENGTH + 16) this.reset();
    } else if (key !== "Shift") {
      this.reset();
    }
    return { kind: "none" };
  }

  private evaluate(): BurstResult {
    const n = this.chars.length;
    if (n < Math.max(1, this.config.minLength)) return { kind: "none" };
    let avg = 0;
    if (n > 1) avg = (this.times[n - 1] - this.times[0]) / (n - 1);
    if (n > 1 && avg > this.config.maxInterKeyMs) return { kind: "none" };
    if (n === 1) return { kind: "none" };
    return { kind: "scan", value: this.chars.join(""), avgIntervalMs: Math.round(avg * 10) / 10 };
  }
}

export type CredentialKind = "qr" | "rfid" | "barcode" | "manual";

/** Map a raw credential string to the kind expected by the punch pipeline. */
export function inferCredentialType(
  value: string,
  source: "camera" | "usb_gun" | "manual" | "hardware",
): CredentialKind {
  if (source === "manual") return "manual";
  if (/^QR-/i.test(value)) return "qr";
  if (/^RFID-/i.test(value)) return "rfid";
  return "barcode";
}

export interface ParsedCredential {
  /** Worker lookup key extracted from the payload (e.g. "AV-1001"). */
  code: string;
  /** Display name embedded in the payload, if present. */
  name: string;
  kind: CredentialKind;
  /** True when the payload used an IS SYSTEM / CREMS structured prefix. */
  structured: boolean;
}

const QR_PREFIX = /^(?:IS|CREMS|ATTENDANCE|ISYSTEM)\s*[:|-]\s*/i;
const RFID_PREFIX = /^RFID[-:]?/i;

/**
 * Extract the worker code from a scanned credential. Accepts:
 *   - structured QR payloads: "IS:AV-1001:Maria Santos", "CREMS|AV-1001"
 *   - RFID tags:             "RFID:AV-1001" / "RFID-1001"
 *   - bare worker codes / barcodes: "AV-1001", "1001", "CODE128-AV-1001"
 */
export function parseQrCredential(raw: string): ParsedCredential | null {
  const cleaned = normalizeScan(raw);
  if (!cleaned) return null;

  const structured = QR_PREFIX.test(cleaned);
  let body = cleaned.replace(QR_PREFIX, "").trim();
  let name = "";

  // "AV-1001:Maria Santos" — trailing segment after the code is a display name.
  const codeMatch = body.match(/^(AV-\d{3,6}|\d{3,6})\b/i);
  if (codeMatch) {
    name = body.slice(codeMatch[0].length).replace(/^[:\-|\s]+/, "").trim();
    body = codeMatch[0];
  }

  body = body.replace(RFID_PREFIX, "").trim();
  const codeMatch2 = body.match(/^(?:AV-)?(\d{3,6})$/i);
  if (!codeMatch2) {
    // Last resort: any AV-#### token embedded in the payload.
    const embedded = cleaned.match(/AV-\d{3,6}/i);
    if (!embedded) return null;
    return {
      code: embedded[0].toUpperCase(),
      name: "",
      kind: "qr",
      structured,
    };
  }

  return {
    code: `AV-${codeMatch2[1]}`.toUpperCase(),
    name,
    kind: inferCredentialType(cleaned, "camera"),
    structured,
  };
}

/** True when two punches are too close together to be a real direction flip. */
export function isTooSoonForToggle(lastPunchAt: string | null, now: number): boolean {
  if (!lastPunchAt) return false;
  const t = new Date(lastPunchAt).getTime();
  if (!Number.isFinite(t)) return false;
  return now - t < AUTO_TOGGLE_MIN_MS;
}
