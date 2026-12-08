// Display names for built-in highlight profiles.
import type { TFunction } from "i18next";
import { BUILTIN_PROFILES } from "./builtins";

/** Built-in profile ids in the order they are offered to the user. */
export const PROFILE_ORDER = [
  "common",
  "linux",
  "debian",
  "rhel",
  "cisco-ios",
  "dell-os10",
  "junos",
  "fortios",
].filter((id) => BUILTIN_PROFILES.has(id));

export function profileLabel(t: TFunction, id: string): string {
  return t(`settings.terminal.highlightProfiles.${id}`, {
    defaultValue: BUILTIN_PROFILES.get(id)?.name ?? id,
  });
}
