// Decides which highlight profile a terminal session uses.

const DEBIAN_FAMILY = new Set(["ubuntu", "debian", "kali", "mint", "popos", "elementary", "raspbian"]);
const RHEL_FAMILY = new Set(["rhel", "centos", "rocky", "almalinux", "fedora", "amazon"]);

/** Host setting value meaning "pick from the detected OS". */
export const AUTO = "auto";
/** Host setting / override value meaning "no highlighting". */
export const OFF = "off";

/** Profile for "Auto": from the detected distro slug (`Host.os_icon`). */
export function autoProfileFor(
  osIcon: string | null | undefined,
  opts: { isLocal: boolean; isWindows: boolean }
): string {
  if (opts.isLocal) return opts.isWindows ? "common" : "linux";
  if (!osIcon) return "common";
  if (DEBIAN_FAMILY.has(osIcon)) return "debian";
  if (RHEL_FAMILY.has(osIcon)) return "rhel";
  return "linux";
}

type Choice = { kind: "off" } | { kind: "profile"; id: string } | { kind: "next" };

function interpret(value: string | null | undefined, isKnown: (id: string) => boolean): Choice {
  if (value === OFF) return { kind: "off" };
  if (value && value !== AUTO && isKnown(value)) return { kind: "profile", id: value };
  return { kind: "next" };
}

/**
 * Session override → host setting → Auto. `"off"` at either level turns
 * highlighting off (`null`); `"auto"`, empty and unknown ids fall through.
 */
export function effectiveProfileId(input: {
  override?: string | null;
  hostSetting?: string | null;
  osIcon?: string | null;
  isLocal: boolean;
  isWindows: boolean;
  isKnown: (id: string) => boolean;
}): string | null {
  for (const value of [input.override, input.hostSetting]) {
    const choice = interpret(value, input.isKnown);
    if (choice.kind === "off") return null;
    if (choice.kind === "profile") return choice.id;
  }
  return autoProfileFor(input.osIcon, input);
}

/** True when a host points at a profile this version does not have. */
export function isHostSettingUnknown(
  hostSetting: string | null | undefined,
  isKnown: (id: string) => boolean
): boolean {
  return !!hostSetting && hostSetting !== AUTO && hostSetting !== OFF && !isKnown(hostSetting);
}
