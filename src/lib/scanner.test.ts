import { describe, expect, it } from "vitest";
import {
  AUTO_TOGGLE_MIN_MS,
  DedupeCache,
  KeystrokeBurstDetector,
  type BurstResult,
  isTooSoonForToggle,
  normalizeScan,
  parseQrCredential,
  validateBarcode,
} from "./scanner";

describe("normalizeScan", () => {
  it("strips control characters and whitespace", () => {
    expect(normalizeScan("  AV-1001\r\n")).toBe("AV-1001");
    expect(normalizeScan("AV\u0007-1001\t")).toBe("AV-1001");
  });
  it("removes configured prefix and suffix", () => {
    expect(normalizeScan("PRE-AV-1001-POST", "PRE-", "-POST")).toBe("AV-1001");
  });
});

describe("validateBarcode", () => {
  it("rejects empty, too-short and non-printable values", () => {
    expect(validateBarcode("", 4).ok).toBe(false);
    expect(validateBarcode("abc", 4).ok).toBe(false);
    expect(validateBarcode("AV-1001", 4)).toEqual({ ok: true, value: "AV-1001" });
  });
});

describe("parseQrCredential", () => {
  it("parses structured IS/CREMS QR payloads", () => {
    expect(parseQrCredential("IS:AV-1001:Maria Santos")).toMatchObject({
      code: "AV-1001",
      name: "Maria Santos",
      structured: true,
    });
    expect(parseQrCredential("CREMS|AV-1042")).toMatchObject({ code: "AV-1042" });
  });
  it("parses RFID and bare numeric credentials", () => {
    expect(parseQrCredential("RFID:1007")).toMatchObject({ code: "AV-1007" });
    expect(parseQrCredential("1003")).toMatchObject({ code: "AV-1003" });
    expect(parseQrCredential("AV-1004")).toMatchObject({ code: "AV-1004" });
  });
  it("rejects payloads with no worker code", () => {
    expect(parseQrCredential("hello world")).toBeNull();
    expect(parseQrCredential("")).toBeNull();
  });
});

describe("DedupeCache", () => {
  it("suppresses repeats inside the cooldown window", () => {
    const cache = new DedupeCache(3000);
    expect(cache.isDuplicate("1:gate", 10_000)).toBe(false);
    expect(cache.isDuplicate("1:gate", 11_000)).toBe(true);
    expect(cache.isDuplicate("1:gate", 14_000)).toBe(false);
    expect(cache.isDuplicate("2:gate", 11_000)).toBe(false);
  });
});

describe("KeystrokeBurstDetector", () => {
  const cfg = { minLength: 4, maxInterKeyMs: 35, terminator: "enter_or_tab" as const };

  function feedString(detector: KeystrokeBurstDetector, text: string, start: number, gap: number, term = "Enter") {
    let result: BurstResult = { kind: "none" };
    let t = start;
    for (const ch of text) {
      result = detector.feed(ch, t);
      t += gap;
    }
    result = detector.feed(term, t);
    return result;
  }

  it("accepts fast HID scanner bursts", () => {
    const d = new KeystrokeBurstDetector(cfg);
    const r = feedString(d, "AV-1001", 0, 12);
    expect(r).toMatchObject({ kind: "scan", value: "AV-1001" });
  });

  it("rejects human-speed typing", () => {
    const d = new KeystrokeBurstDetector(cfg);
    const r = feedString(d, "AV-1001", 0, 120);
    expect(r.kind).toBe("none");
  });

  it("resets on navigation keys", () => {
    const d = new KeystrokeBurstDetector(cfg);
    for (const ch of "AV-10") d.feed(ch, 0);
    d.feed("ArrowLeft", 50);
    expect(d.pending).toBe(0);
  });
});

describe("anti double-toggle", () => {
  it("blocks punches within AUTO_TOGGLE_MIN_MS of the last punch", () => {
    const last = new Date(100_000).toISOString();
    expect(isTooSoonForToggle(last, 100_000 + AUTO_TOGGLE_MIN_MS - 1)).toBe(true);
    expect(isTooSoonForToggle(last, 100_000 + AUTO_TOGGLE_MIN_MS + 1)).toBe(false);
    expect(isTooSoonForToggle(null, Date.now())).toBe(false);
  });
});
