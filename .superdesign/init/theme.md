# Web theme

For the design palette and usage rules, see [Branding & styling](../design-system.md#branding--styling). The production theme uses the system font stack and supports light, dark, and system settings.

Read [`packages/tokens/src/index.css`](../../packages/tokens/src/index.css) for the canonical `:root` and `.dark` values. Read [`apps/web/src/style.css`](../../apps/web/src/style.css) for chart, avatar, and other app-only variables. When passing source to a canvas, include only the token blocks and selectors the draft uses.

Consume the tokens from the web app. Put palette changes in the canonical CSS, keep sRGB hex values, and run `pnpm lint:design`.
