import { test, expect } from "bun:test";
import { TERMINAL_THEMES, resolveHighlightColors, type TerminalTheme } from "./terminalThemes";

const TOKENS = [
  "error", "warning", "success", "info", "debug", "ip", "mac", "command",
  "interface", "keyword", "muted",
] as const;

test("every theme resolves all 11 tokens to #rrggbb", () => {
  for (const theme of TERMINAL_THEMES) {
    const colors = resolveHighlightColors(theme);
    for (const token of TOKENS) {
      expect([theme.id, token, colors[token]]).toEqual([
        theme.id,
        token,
        expect.stringMatching(/^#[0-9a-fA-F]{6}/),
      ]);
    }
  }
});

test("explicit semantic token wins over the palette fallback", () => {
  const base = TERMINAL_THEMES[0];
  const theme: TerminalTheme = { ...base, semantic: { ...base.semantic, muted: "#123456" } };
  expect(resolveHighlightColors(theme).muted).toBe("#123456");
  expect(resolveHighlightColors(base).muted).toBe(base.xterm.brightBlack!);
  expect(resolveHighlightColors(base).interface).toBe(base.xterm.blue!);
  expect(resolveHighlightColors(base).keyword).toBe(base.xterm.magenta!);
});
