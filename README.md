![Convert tailwind string into color codes](https://raw.githubusercontent.com/fbhdev/tailwind-string-to-color-code/main/assets/og-image.png)

# tailwind-string-to-color-code

Convert a Tailwind color name (e.g. `blue-500`) to `hex`, `rgba`, or `oklch`.

[npm](https://www.npmjs.com/package/tailwind-string-to-color-code) · palette from **Tailwind CSS v4.3.5**

## Install

```bash
npm i tailwind-string-to-color-code
```

## Usage

```ts
import { tailwindColor } from "tailwind-string-to-color-code";

tailwindColor("blue-500");          // "#2b7fff"        (hex is the default)
tailwindColor("blue-500", "rgba");  // "rgba(43, 127, 255, 1)"
tailwindColor("blue-500", "oklch"); // "oklch(62.3% 0.214 259.815)"

tailwindColor("blurple-500");       // throws: Unknown Tailwind color
```

`colorNames()` returns every supported name.

### Custom colors from your Tailwind config

`withTheme()` returns the same `tailwindColor` / `colorNames` pair with your own colors
added on top of the built-in palette (and overriding it on a name clash).

```ts
import { readFileSync } from "node:fs";
import { withTheme } from "tailwind-string-to-color-code";

// Tailwind v4: pass your CSS. Every `--color-<name>` (e.g. inside `@theme`) becomes `<name>`.
const { tailwindColor } = withTheme(readFileSync("src/app.css", "utf8"));
tailwindColor("brand-500");          // from `--color-brand-500: #f06;` -> "#ff0066"
tailwindColor("primary", "oklch");   // `--color-primary: var(--primary);` is resolved

// Tailwind v3 (or a v4 `@config` file): pass the config object.
import config from "./tailwind.config.js";
withTheme(config).tailwindColor("brand"); // theme.colors / theme.extend.colors, DEFAULT -> "brand"
```

- Values may be `oklch(...)` or hex. Anything else (`rgb()`, `color-mix()`, named colors)
  throws `Unsupported color value` when you look that name up.
- `var(--x)` resolves against the other custom properties in the same CSS, falling back to the
  built-in palette and then to the `var()` fallback. The first declaration wins, so `:root`
  beats a later `.dark` override.
- Hex colors converted to `oklch` round-trip back to the same hex.

## Notes

- Source of truth is the **Tailwind CSS v4.3.5** palette (`tailwindcss/colors`), where
  colors are authored in **oklch** — so `oklch` is returned verbatim. `hex`/`rgba` are
  derived from it (sRGB, gamut-clamped). Hex values therefore match Tailwind **v4**, not v3.
- Achromatic families (`neutral-*`, `gray-*`, `zinc-50`, `mauve-50`, ...) return an
  omitted hue since Tailwind v4.3.3: `tailwindColor("neutral-500", "oklch")` is
  `"oklch(55.6% 0 none)"`. `hex`/`rgba` are unaffected. Don't compare oklch strings
  for equality; compare `hex` instead.
- Regenerate the palette after a Tailwind bump: `npm run gen`.
