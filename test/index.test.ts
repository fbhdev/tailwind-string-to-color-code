import { describe, it, expect } from "vitest";
import { tailwindColor, colorNames, withTheme } from "../src/index.js";

describe("tailwindColor", () => {
  it("returns Tailwind's exact oklch verbatim", () => {
    expect(tailwindColor("blue-500", "oklch")).toBe("oklch(62.3% 0.214 259.815)");
  });

  it("derives hex from oklch (cross-checked against culori)", () => {
    expect(tailwindColor("blue-500", "hex")).toBe("#2b7fff");
    expect(tailwindColor("red-500")).toBe("#fb2c36"); // default format = hex
    expect(tailwindColor("white", "hex")).toBe("#ffffff");
    expect(tailwindColor("black", "hex")).toBe("#000000");
  });

  it("handles achromatic `none` channels (Tailwind v4.3.3+)", () => {
    expect(tailwindColor("neutral-500", "oklch")).toBe("oklch(55.6% 0 none)");
    expect(tailwindColor("neutral-500", "hex")).toBe("#737373");
  });

  it("derives rgba", () => {
    expect(tailwindColor("blue-500", "rgba")).toBe("rgba(43, 127, 255, 1)");
  });

  it("throws on unknown names", () => {
    expect(() => tailwindColor("blurple-500")).toThrow(/Unknown Tailwind color/);
  });

  it("parses every palette entry without throwing", () => {
    // Guards the whole palette against upstream oklch format changes,
    // which is how the `none` channel break got in.
    for (const name of colorNames()) {
      expect(tailwindColor(name, "hex")).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it("exposes the full name list", () => {
    expect(colorNames()).toContain("blue-500");
    expect(colorNames().length).toBeGreaterThan(200);
  });

  it("rejects prototype keys as unknown", () => {
    expect(() => tailwindColor("toString")).toThrow(/Unknown Tailwind color/);
  });
});

describe("withTheme", () => {
  it("reads --color-* from Tailwind v4 CSS, resolving var()", () => {
    const t = withTheme(`
      /* --color-ignored: #123456; */
      @theme inline {
        --color-brand-500: #f06;
        --color-mint: oklch(0.85 0.13 165);
        --color-primary: var(--primary);
        --color-link: var(--color-blue-500);
        --color-fallback: var(--missing, #00ff00);
        --color-red-500: #000;
        --color-mixed: color-mix(in oklch, red, blue);
        --font-sans: Inter;
      }
      .btn--primary:hover { color: red; }
      :root { --primary: oklch(0.205 0 0); }
      .dark { --primary: oklch(0.985 0 0); }
    `);
    expect(t.tailwindColor("brand-500")).toBe("#ff0066");
    expect(t.tailwindColor("brand-500", "rgba")).toBe("rgba(255, 0, 102, 1)");
    expect(t.tailwindColor("mint", "oklch")).toBe("oklch(0.85 0.13 165)");
    expect(t.tailwindColor("primary", "oklch")).toBe("oklch(0.205 0 0)"); // first declaration (:root) wins
    expect(t.tailwindColor("link")).toBe("#2b7fff");
    expect(t.tailwindColor("fallback")).toBe("#00ff00");
    expect(t.tailwindColor("red-500")).toBe("#000000"); // overrides built-in
    expect(t.tailwindColor("blue-500")).toBe("#2b7fff"); // built-ins kept
    expect(() => t.tailwindColor("mixed")).toThrow(/Unsupported color value for "mixed"/);
    expect(() => t.tailwindColor("ignored")).toThrow(/Unknown/);
    expect(() => t.tailwindColor("sans")).toThrow(/Unknown/);
    expect(t.colorNames()).toContain("brand-500");
    expect(tailwindColor("red-500")).toBe("#fb2c36"); // default instance untouched
  });

  it("reads theme.colors / theme.extend.colors from a JS config", () => {
    const t = withTheme({
      theme: {
        colors: { ink: "#111" },
        extend: { colors: { brand: { DEFAULT: "#ff0066", 500: "#123456", dark: { 900: "#000000" } } } },
      },
    });
    expect(t.tailwindColor("ink")).toBe("#111111");
    expect(t.tailwindColor("brand")).toBe("#ff0066");
    expect(t.tailwindColor("brand-500")).toBe("#123456");
    expect(t.tailwindColor("brand-dark-900")).toBe("#000000");
  });

  it("converts hex to oklch and back losslessly", () => {
    const hexes = ["#ff0066", "#00c0e1", "#010203", "#fefefe", "#7f7f7f", "#000000", "#ffffff"];
    const colors = Object.fromEntries(hexes.map((h) => [h.slice(1), h]));
    const a = withTheme({ theme: { colors } });
    const oklch = Object.fromEntries(hexes.map((h) => [h.slice(1), a.tailwindColor(h.slice(1), "oklch")]));
    const b = withTheme({ theme: { colors: oklch } });
    for (const h of hexes) expect(b.tailwindColor(h.slice(1))).toBe(h);
    expect(oklch["7f7f7f"]).toMatch(/ 0 none\)$/); // achromatic hue is omitted, like Tailwind
  });
});
