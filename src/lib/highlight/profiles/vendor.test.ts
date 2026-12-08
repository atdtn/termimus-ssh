import { describe, test, expect } from "bun:test";
import { BUILTIN_PROFILES } from "../builtins";
import { resolveProfile, toMatchRules } from "../resolve";
import { matchLine } from "../match";

/** [matched text, qualified rule id] for a line under a built-in profile. */
export function tokensFor(profileId: string, line: string): Array<[string, string]> {
  const rules = toMatchRules(resolveProfile(profileId, BUILTIN_PROFILES, new Set()));
  return matchLine(line, rules).map((s) => [line.slice(s.start, s.end), s.ruleId]);
}

type Row = [string, Array<[string, string]>];

const FIXTURES: Record<string, Row[]> = {
  linux: [
    ["Dec  8 22:48:11 node01 sshd[812]: Accepted publickey for root", [["Dec  8 22:48:11", "linux/timestamp"]]],
    ["2026-12-08T22:48:11.123+01:00 node01 kernel: eth0: link up", [["2026-12-08T22:48:11.123+01:00", "linux/timestamp"]]],
    ["[   12.345678] usb 1-1: new device", [["[   12.345678]", "linux/timestamp"]]],
    ["     Active: active (running) since Tue", [["active (running)", "linux/systemd-ok"]]],
    ["     Active: failed (Result: exit-code) since Tue", [["failed (Result: exit-code)", "linux/systemd-failed"]]],
    ["     Active: inactive (dead)", [["inactive (dead)", "linux/systemd-inactive"]]],
    ["bash: foo: command not found", [["command not found", "linux/shell-error"]]],
    ["ls: cannot access 'x': No such file or directory", [["No such file or directory", "linux/shell-error"]]],
  ],
  debian: [
    ["E: Unable to locate package foo", [["E:", "debian/apt-error"]]],
    ["W: Some index files failed to download.", [["W:", "debian/apt-warning"], ["failed", "common/error"]]],
    ["Hit:1 http://deb.debian.org/debian trixie InRelease", [["Hit:1", "debian/apt-progress"]]],
    ["Err:2 http://security.debian.org trixie-security InRelease", [["Err:2", "debian/apt-error"]]],
    ["dpkg: error processing package foo (--configure):", [["dpkg: error processing package", "debian/dpkg-error"]]],
    ["Setting up foo (1.2-3) ...", [["Setting up", "debian/apt-setup"]]],
    ["Dec  8 22:48:11 node01 kernel: x", [["Dec  8 22:48:11", "linux/timestamp"]]],
  ],
  rhel: [
    ["Error: Unable to find a match: foo", [["Error:", "rhel/dnf-error"]]],
    ["Problem: conflicting requests", [["Problem:", "rhel/dnf-error"]]],
    ["Complete!", [["Complete!", "rhel/dnf-done"]]],
    ["Nothing to do.", [["Nothing to do.", "rhel/dnf-noop"]]],
    ["type=AVC msg=audit(1700000000.123:456): avc:  denied  { read } for pid=1", [["avc:  denied", "rhel/selinux-denied"]]],
  ],
};

for (const [profileId, rows] of Object.entries(FIXTURES)) {
  describe(profileId, () => {
    test("profile is built in", () => {
      expect(BUILTIN_PROFILES.has(profileId)).toBe(true);
    });
    for (const [line, expected] of rows) {
      test(line, () => {
        expect(tokensFor(profileId, line)).toEqual(expected);
      });
    }
  });
}

test("every built-in rule has examples, each matched in full by that rule alone", () => {
  for (const profile of BUILTIN_PROFILES.values()) {
    for (const rule of profile.rules) {
      const qualifiedId = `${profile.id}/${rule.id}`;
      const [matchRule] = toMatchRules([{ ...rule, qualifiedId }]);
      expect([qualifiedId, (rule.examples ?? []).length > 0]).toEqual([qualifiedId, true]);
      for (const example of rule.examples ?? []) {
        expect([qualifiedId, example, matchLine(example, [matchRule])]).toEqual([
          qualifiedId,
          example,
          [{ start: 0, end: example.length, ruleId: qualifiedId }],
        ]);
      }
    }
  }
});
