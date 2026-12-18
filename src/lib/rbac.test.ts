import { describe, expect, it } from "vitest";
import { can, canOpenPage, homeFor } from "./rbac";
import { DEFAULT_SYSTEM_SETTINGS, sanitizeSettings } from "./settings";

describe("rbac", () => {
  it("lets guards run the gate but not manage people or accounts", () => {
    expect(can("guard", "gate.scan")).toBe(true);
    expect(can("guard", "gate.override")).toBe(true);
    expect(can("guard", "logs.view")).toBe(true);
    expect(can("guard", "logs.delete")).toBe(false);
    expect(can("guard", "workers.manage")).toBe(false);
    expect(can("guard", "users.manage")).toBe(false);
  });

  it("keeps purges, accounts and policy for administrators", () => {
    expect(can("supervisor", "logs.delete")).toBe(false);
    expect(can("supervisor", "users.manage")).toBe(false);
    expect(can("supervisor", "settings.system")).toBe(false);
    expect(can("admin", "logs.delete")).toBe(true);
    expect(can("admin", "settings.system")).toBe(true);
  });

  it("rejects unknown roles", () => {
    expect(can("root", "gate.scan")).toBe(false);
    expect(can(undefined, "self.view")).toBe(false);
  });

  it("guards pages by prefix and sends each role home", () => {
    expect(canOpenPage("guard", "/app/gates")).toBe(true);
    expect(canOpenPage("guard", "/app/users")).toBe(false);
    expect(canOpenPage("guard", "/app/employees/3")).toBe(false);
    expect(canOpenPage("supervisor", "/app/employees/3")).toBe(true);
    expect(canOpenPage("staff", "/app/schedule")).toBe(true);
    expect(homeFor("guard")).toBe("/app/gates");
    expect(homeFor("admin")).toBe("/app/dashboard");
  });
});

describe("system settings", () => {
  it("clamps numbers and ignores unknown or mistyped keys", () => {
    const next = sanitizeSettings(DEFAULT_SYSTEM_SETTINGS, {
      duplicateCooldownSec: 999,
      relayPulseMs: 10,
      allowManualOverride: "yes",
      hacker: true,
    });
    expect(next.duplicateCooldownSec).toBe(30);
    expect(next.relayPulseMs).toBe(200);
    expect(next.allowManualOverride).toBe(true);
    expect("hacker" in next).toBe(false);
  });
});
