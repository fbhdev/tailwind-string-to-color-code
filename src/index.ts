import { palette } from "./palette.js";

export type Format = "hex" | "rgba" | "oklch";
type Colors = { [name: string]: string | Colors };
/** A tailwind.config.js-style object. Only `theme.colors` and `theme.extend.colors` are read. */
export type TailwindConfig = { theme?: { colors?: Colors; extend?: { colors?: Colors } } };

function make(p: Record<string, string>) {
  return {
    /**
     * Convert a Tailwind color name (e.g. "blue-500") to a CSS color string.
     * oklch values are returned verbatim; everything else is converted.
     * Throws on an unknown name or an unsupported color value.
     */
    tailwindColor(name: string, format: Format = "hex"): string {
      const v = p[name];
      if (typeof v !== "string") throw new Error(`Unknown Tailwind color: "${name}"`);
      if (format === "oklch" && v.startsWith("oklch")) return v;
      const rgb = toRgb(name, v);
      if (format === "oklch") return rgbToOklch(rgb);
      if (format === "rgba") return `rgba(${rgb.join(", ")}, 1)`;
      return "#" + rgb.map((n) => n.toString(16).padStart(2, "0")).join("");
    },
    colorNames: (): string[] => Object.keys(p),
  };
}

export const { tailwindColor, colorNames } = make(palette);

/**
 * Same API, with your custom colors added on top of (and overriding) the built-in palette.
 * - string: Tailwind v4 CSS. Every `--color-<name>: <value>` (e.g. in `@theme`) becomes `<name>`;
 *   `var(--x)` is resolved against the file's other custom properties, first declaration wins.
 * - object: a tailwind.config.js. `theme.colors` and `theme.extend.colors`, nested keys joined
 *   with "-", `DEFAULT` maps to the parent name.
 * Supported values: oklch() and hex.
 */
export function withTheme(source: string | TailwindConfig) {
  const custom =
    typeof source === "string"
      ? fromCss(source)
      : { ...flatten(source.theme?.colors), ...flatten(source.theme?.extend?.colors) };
  return make({ ...palette, ...custom });
}

function fromCss(css: string): Record<string, string> {
  const vars: Record<string, string> = {};
  const decls = css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?:^|[\s{;])--([\w-]+)\s*:\s*([^;}]+)/g);
  for (const [, k, v] of decls) vars[k] ??= v.trim();

  const out: Record<string, string> = {};
  for (const k of Object.keys(vars)) {
    if (!k.startsWith("color-")) continue;
    let v = vars[k];
    for (let i = 0; i < 10; i++) {
      const m = v.match(/^var\(\s*--([\w-]+)\s*(?:,(.+))?\)$/);
      const next = m && (vars[m[1]] ?? (m[1].startsWith("color-") ? palette[m[1].slice(6)] : m[2]?.trim()));
      if (!next) break; // unresolvable var() is kept and rejected on lookup
      v = next;
    }
    out[k.slice(6)] = v;
  }
  return out;
}

function flatten(c: Colors = {}, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(c)) {
    const name = k === "DEFAULT" ? prefix : prefix ? `${prefix}-${k}` : k;
    if (typeof v === "string") out[name] = v;
    else if (v && typeof v === "object") Object.assign(out, flatten(v, name));
  }
  return out;
}

function toRgb(name: string, v: string): [number, number, number] {
  if (v.startsWith("oklch")) return oklchToRgb(v);
  const h = v.match(/^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i)?.[1]; // alpha is ignored
  if (!h) throw new Error(`Unsupported color value for "${name}": ${v}`);
  const hex = h.length < 6 ? [...h].map((c) => c + c).join("") : h;
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

// "oklch(62.3% 0.214 259.815)" -> [L(0..1), C, H(deg)]. Channels may be `none` (achromatic) -> 0.
function parseOklch(s: string): [number, number, number] {
  const m = s.match(/oklch\(\s*([\d.]+%?|none)\s+([\d.]+|none)\s+([\d.]+|none)/i);
  if (!m) throw new Error(`Bad oklch string: ${s}`);
  const num = (v: string) => (v.toLowerCase() === "none" ? 0 : parseFloat(v));
  const L = m[1].endsWith("%") ? num(m[1]) / 100 : num(m[1]);
  return [L, num(m[2]), num(m[3])];
}

// OKLCH -> sRGB (0..255), via Ottosson's OKLab matrices. Clamped to gamut.
function oklchToRgb(s: string): [number, number, number] {
  const [L, C, Hdeg] = parseOklch(s);
  const h = (Hdeg * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3, m = m_ ** 3, sc = s_ ** 3;

  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * sc,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * sc,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * sc,
  ];
  return lin.map((x) => {
    const g = x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
    return Math.max(0, Math.min(255, Math.round(g * 255)));
  }) as [number, number, number];
}

// sRGB (0..255) -> "oklch(L% C H)", the inverse of oklchToRgb. Achromatic hue -> `none`, like Tailwind.
function rgbToOklch(rgb: [number, number, number]): string {
  const [r, g, b] = rgb.map((c) => {
    c /= 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = +Math.hypot(A, B).toFixed(5);
  const H = C ? +(((Math.atan2(B, A) * 180) / Math.PI + 360) % 360).toFixed(3) : "none";
  return `oklch(${+(L * 100).toFixed(3)}% ${C} ${H})`;
}
