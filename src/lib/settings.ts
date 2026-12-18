/**
 * System-wide scanner & gate policy (capstone "System-wide scanner policy").
 * Stored as a single JSON row; editable by administrators from Settings.
 * Client-safe: no server imports.
 */
export interface SystemSettings {
  /** Seconds the same person/gate is ignored after a scan (capstone 3.5 s). */
  duplicateCooldownSec: number;
  /** Seconds before an auto-direction scan may flip entry ⇄ exit again. */
  autoToggleMinSec: number;
  /** Shortest code a USB scanner burst may produce. */
  minCodeLength: number;
  /** Max milliseconds between keystrokes to count as a scanner burst. */
  maxKeyIntervalMs: number;
  /** Allow guards to open the barrier manually (always audited). */
  allowManualOverride: boolean;
  /** Require a written reason for manual overrides. */
  requireOverrideReason: boolean;
  /** Relay pulse length for the barrier controller, in milliseconds. */
  relayPulseMs: number;
  /** Deny staff who have no shift today (entry only). */
  denyOffShiftEntry: boolean;
  /** Global scanner enabled for every operator workstation. */
  globalScannerEnabled: boolean;
}

export const DEFAULT_SYSTEM_SETTINGS: SystemSettings = {
  duplicateCooldownSec: 3.5,
  autoToggleMinSec: 10,
  minCodeLength: 4,
  maxKeyIntervalMs: 35,
  allowManualOverride: true,
  requireOverrideReason: true,
  relayPulseMs: 800,
  denyOffShiftEntry: false,
  globalScannerEnabled: true,
};

const LIMITS: Record<keyof SystemSettings, [number, number] | null> = {
  duplicateCooldownSec: [0.5, 30],
  autoToggleMinSec: [0, 120],
  minCodeLength: [3, 32],
  maxKeyIntervalMs: [10, 120],
  allowManualOverride: null,
  requireOverrideReason: null,
  relayPulseMs: [200, 10_000],
  denyOffShiftEntry: null,
  globalScannerEnabled: null,
};

/** Merge an untrusted patch into settings, clamping numbers to safe ranges. */
export function sanitizeSettings(
  current: SystemSettings,
  patch: Record<string, unknown>,
): SystemSettings {
  const next: SystemSettings = { ...current };
  for (const key of Object.keys(LIMITS) as (keyof SystemSettings)[]) {
    if (!(key in patch)) continue;
    const value = patch[key];
    const range = LIMITS[key];
    if (range) {
      const n = Number(value);
      if (Number.isFinite(n)) {
        (next[key] as number) = Math.min(range[1], Math.max(range[0], n));
      }
    } else if (typeof value === "boolean") {
      (next[key] as boolean) = value;
    }
  }
  return next;
}
