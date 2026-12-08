import { test, expect } from "bun:test";
import { autoProfileFor, effectiveProfileId, isHostSettingUnknown } from "./select";

const known = new Set(["common", "linux", "debian", "rhel", "cisco-ios", "dell-os10", "junos", "fortios"]);
const isKnown = (id: string) => known.has(id);
const remote = { isLocal: false, isWindows: false };

test("auto maps distro slugs to profiles", () => {
  for (const slug of ["ubuntu", "debian", "kali", "mint", "popos", "elementary", "raspbian"]) {
    expect([slug, autoProfileFor(slug, remote)]).toEqual([slug, "debian"]);
  }
  for (const slug of ["rhel", "centos", "rocky", "almalinux", "fedora", "amazon"]) {
    expect([slug, autoProfileFor(slug, remote)]).toEqual([slug, "rhel"]);
  }
  expect(autoProfileFor("alpine", remote)).toBe("linux");
  expect(autoProfileFor("generic", remote)).toBe("linux");
  expect(autoProfileFor(null, remote)).toBe("common");
  expect(autoProfileFor("", remote)).toBe("common");
});

test("local sessions use linux, or common on Windows", () => {
  expect(autoProfileFor(null, { isLocal: true, isWindows: false })).toBe("linux");
  expect(autoProfileFor(null, { isLocal: true, isWindows: true })).toBe("common");
});

const pick = (over: Parameters<typeof effectiveProfileId>[0] extends infer T ? Partial<T> : never) =>
  effectiveProfileId({ isLocal: false, isWindows: false, isKnown, ...over });

test("host setting: off, explicit, unknown, auto", () => {
  expect(pick({ hostSetting: "off", osIcon: "debian" })).toBeNull();
  expect(pick({ hostSetting: "junos", osIcon: "debian" })).toBe("junos");
  expect(pick({ hostSetting: "removed-id", osIcon: "debian" })).toBe("debian");
  expect(pick({ hostSetting: "auto", osIcon: "rocky" })).toBe("rhel");
  expect(pick({ hostSetting: null, osIcon: null })).toBe("common");
});

test("session override beats the host setting", () => {
  expect(pick({ override: "cisco-ios", hostSetting: "off" })).toBe("cisco-ios");
  expect(pick({ override: "off", hostSetting: "junos" })).toBeNull();
  expect(pick({ override: "auto", hostSetting: "junos" })).toBe("junos");
  expect(pick({ override: "nope", hostSetting: "fortios" })).toBe("fortios");
});

test("isHostSettingUnknown", () => {
  expect(isHostSettingUnknown("removed-id", isKnown)).toBe(true);
  expect(isHostSettingUnknown("junos", isKnown)).toBe(false);
  expect(isHostSettingUnknown("auto", isKnown)).toBe(false);
  expect(isHostSettingUnknown("off", isKnown)).toBe(false);
  expect(isHostSettingUnknown(null, isKnown)).toBe(false);
  expect(isHostSettingUnknown("", isKnown)).toBe(false);
});
