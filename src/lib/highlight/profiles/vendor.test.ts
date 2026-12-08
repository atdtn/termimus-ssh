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
  "cisco-ios": [
    ["Router#show ip interface brief", [["Router#", "cisco-ios/prompt"]]],
    ["GigabitEthernet0/0   10.0.0.1  YES manual up  up", [["GigabitEthernet0/0", "cisco-ios/interface"], ["10.0.0.1", "common/ipv4"], ["up", "cisco-ios/up"], ["up", "cisco-ios/up"]]],
    ["Gi1/0/2  unassigned  YES unset  administratively down down", [["Gi1/0/2", "cisco-ios/interface"], ["administratively down", "cisco-ios/admin-down"], ["down", "cisco-ios/down"]]],
    ["Gi1/0/5  notconnect  1  auto  auto 10/100/1000BaseTX", [["Gi1/0/5", "cisco-ios/interface"], ["notconnect", "cisco-ios/notconnect"]]],
    ["Gi1/0/7  err-disabled 1 auto auto", [["Gi1/0/7", "cisco-ios/interface"], ["err-disabled", "cisco-ios/err-disabled"]]],
    ["*Dec  8 22:48:11.123: %LINK-3-UPDOWN: Interface GigabitEthernet0/1, changed state to down", [["%LINK-3-UPDOWN:", "cisco-ios/syslog-error"], ["GigabitEthernet0/1", "cisco-ios/interface"], ["down", "cisco-ios/down"]]],
    ["%LINEPROTO-5-UPDOWN: Line protocol on Interface Vlan10, changed state to up", [["%LINEPROTO-5-UPDOWN:", "cisco-ios/syslog-info"], ["Vlan10", "cisco-ios/interface"], ["up", "cisco-ios/up"]]],
    ["%SYS-4-CONFIG_NEWER: Configurations from version 17.9 may not be correctly understood", [["%SYS-4-CONFIG_NEWER:", "cisco-ios/syslog-warning"]]],
    ["% Invalid input detected at '^' marker.", [["% Invalid input detected at '^' marker.", "cisco-ios/cli-error"]]],
    ["           ^", [["^", "cisco-ios/caret"]]],
    ["Router(config-if)#no shutdown", [["Router(config-if)#", "cisco-ios/prompt"], ["no shutdown", "cisco-ios/no-shutdown"]]],
    [" 10 permit ip 10.0.0.0 0.0.0.255 any", [["permit", "cisco-ios/permit"], ["10.0.0.0", "common/ipv4"], ["0.0.0.255", "common/ipv4"]]],
    [" 20 deny   ip any any log", [["deny", "cisco-ios/deny"]]],
    ["  BGP state = Established, up for 1d02h", [["Established", "cisco-ios/routing-ok"], ["up", "cisco-ios/up"]]],
    ["10.0.0.3  4 65002  0  0  1  0  0 never    Active", [["10.0.0.3", "common/ipv4"], ["Active", "cisco-ios/routing-transit"]]],
    ["10.1.1.1  1  FULL/DR  00:00:35  10.0.12.1  GigabitEthernet0/1", [["10.1.1.1", "common/ipv4"], ["FULL", "cisco-ios/routing-ok"], ["10.0.12.1", "common/ipv4"], ["GigabitEthernet0/1", "cisco-ios/interface"]]],
    ["Gi1/0/1  Desg FWD 4  128.1  P2p", [["Gi1/0/1", "cisco-ios/interface"], ["FWD", "cisco-ios/stp-fwd"]]],
    ["Gi1/0/2  Altn BLK 4  128.2  P2p", [["Gi1/0/2", "cisco-ios/interface"], ["BLK", "cisco-ios/stp-block"]]],
    ["Building configuration...", [["Building configuration...", "cisco-ios/building"]]],
    ["[OK]", [["[OK]", "cisco-ios/ok-bracket"]]],
    ["Router uptime is 1 week, 2 days", []],
    ["Load for five secs: 5%/0%", []],
  ],
  "dell-os10": [
    ["OS10(conf-if-eth1/1/1)# no shutdown", [["OS10(conf-if-eth1/1/1)#", "cisco-ios/prompt"], ["no shutdown", "cisco-ios/no-shutdown"]]],
    ["Eth 1/1/1                       up       25G      full     A    1    -", [["Eth 1/1/1", "cisco-ios/interface"], ["up", "cisco-ios/up"]]],
    ["Ethernet 1/1/1 is up, line protocol is up", [["Ethernet 1/1/1", "dell-os10/interface"], ["up", "cisco-ios/up"], ["up", "cisco-ios/up"]]],
    ["interface ethernet1/1/2", [["ethernet1/1/2", "dell-os10/interface"]]],
    ["interface port-channel10", [["port-channel10", "dell-os10/interface"]]],
    ["% Error: Invalid input at \"^\" marker.", [["% Error: Invalid input at \"^\" marker.", "dell-os10/cli-error"]]],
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
