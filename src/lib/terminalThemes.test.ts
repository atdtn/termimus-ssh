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

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

test("muted, interface and keyword stay readable (≥ 3:1) on every theme", () => {
  for (const theme of TERMINAL_THEMES) {
    const colors = resolveHighlightColors(theme);
    const bg = theme.xterm.background!.slice(0, 7);
    for (const token of ["muted", "interface", "keyword"] as const) {
      const ratio = contrast(colors[token].slice(0, 7), bg);
      expect([theme.id, token, ratio >= 3]).toEqual([theme.id, token, true]);
    }
  }
});
