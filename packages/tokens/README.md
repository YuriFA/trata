# @trata/tokens

Design tokens as CSS - the single home of the shared palette, one copy in
`src/index.css`. The app imports it (`@import "@trata/tokens/css"` in
`apps/web/src/style.css`) and must not re-declare token values.

| Consumer | File | Theme mechanism |
|---|---|---|
| `apps/web` | `src/index.css` | `:root` / `.dark` + `@custom-variant dark` |

The file carries the semantic palette (`:root` / `.dark`), the radius
tokens, the `@theme inline` sidebar wiring and a base layer
(`border-border`, body bg/fg + system font stack).

## Values stay sRGB hex

Every color is a plain sRGB hex string, with no oklch and no conversion
step: the mechanical design tests (`apps/web/src/__tests__/design-*.test.ts`,
`.superdesign/design-system.md` drift) diff the palette as text. A genuinely
new color is a deliberate token change here, never a raw value in app code.

## Palette

Direction: Warm Paper Minimal - warm paper background, ink text, deep teal
brand primary, flat hairline borders, pastel tint accents, both light and
dark themes. The `brand-*` accents (`brand-indigo`, `brand-violet`,
`brand-lilac`, `brand-aliceblue`, `brand-orange`, `brand-green`,
`brand-leaf`) are the categorical DATA palette (category colors, vivid in
both themes), not the UI accent.

## License

Private package for the Trata project.
