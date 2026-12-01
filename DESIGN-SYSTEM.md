# Design System — mklee.site

Source: Figma "Website Building 2026". Load order on every page: `css/tokens.css` → `css/layout.css` → `css/style.css`.

## Breakpoints

| Name    | Range       | Case-study gutter (`--page-gutter`) | Shell gutter (`--shell-gutter`) |
|---------|-------------|------|------|
| Desktop | 1280px+     | 160  | 40   |
| Tablet  | 800–1279px  | 100  | 32   |
| Mobile  | 0–799px     | 20   | 20   |

Media queries use `max-width: 1279px` and `max-width: 799px` (CSS variables can't be used in media queries). Put per-breakpoint values in `tokens.css`, not in component rules.

## Width systems (decided)

The two width systems stay separate. The reference is the live site (last commit), not Figma.

| System | Used by | Max width | Gutter (desktop / tablet / mobile) |
|--------|---------|-----------|------|
| Shell (`l-container l-container--shell`) | Nav, home, About, Explorations, Footer, password gate | 1200 | 40 / 32 / 20 |
| Case-study body (`l-container`) | Case-study content | 960 content | 160 / 100 / 20 |

Nav and Footer keep their current values and are not matched to Figma.

## Tokens (`css/tokens.css`)

- **Type:** `--text-heading-1/2/3`, `--text-body-1/2`, `--text-caption-2/3`, `--text-link-1/2`, `--text-nav`. Line height: `--leading-heading`, `--leading-body`, `--leading-caption`. Weight: `--weight-bold/medium/regular`. Fonts: `--font-sans` (Geist), `--font-mono` (Geist Mono).
- **Color:** `--color-text-body`, `--color-text-caption`, `--color-text-accent`, `--color-bg-white`, `--color-bg-salmon`, `--color-bg-placeholder`, `--color-bg-video`, `--color-bg-input`, `--color-divider`, `--color-border-img`, `--color-tag-blue/pink/olive/purple`, `--color-nav-white`.
- **Spacing scale:** `--space-8, 16, 20, 24, 32, 40, 48, 64, 80, 96, 100, 120, 160, 180`. Use these for every gap, margin, and padding between elements.
- **Layout:** `--content-max`, `--page-gutter`, `--shell-max`, `--shell-gutter`, `--stack-gap`, `--stack-gap-header`, `--grid-gap`, `--media-gap`, `--section-space`, `--section-gap`, `--split-*`, `--cs-*`, `--nav-height`, `--nav-offset-mobile`.
- **Component:** `--size-nav-icon`, `--size-aside-media`, `--size-field`, `--size-control`, `--tag-padding-*`, `--input-padding-block`, `--gap-tag` 6, `--gap-field` 12, `--gap-interests` 12, `--gap-interest-item` 4, `--gap-nav-logo-mobile` 4, `--resume-arrow-offset` 2, `--gap-title-subtitle` 4. These are the only values allowed outside the spacing scale, and only inside a component.
- **Shape:** `--radius-sm` 4, `--radius-md` 8 (images, cards, video), `--radius-pill`, `--radius-circle`. Borders: `--border-hairline` 0.75, `--border-thin` 1, `--border-thick` 2. Underline: `--underline-offset-sm/lg`.
- **Layer and motion:** `--z-nav`, `--opacity-hover` 0.5, `--opacity-pressed` 0.2, `--duration-fast` 0.15s, `--duration-base` 0.2s, `--duration-slow` 0.3s, `--ease-default`.
- **Shadow:** none in use. Add `--shadow-*` if you need one.

## Type classes

| Class | Use |
|-------|-----|
| `t-h1` / `t-h2` / `t-h3` | Headings (Bold, includes bottom paragraph spacing) |
| `t-body-1` | Bold body |
| `t-body-2` | Default body |
| `t-link-1` / `t-link-2` | Link text (Regular / Medium) |
| `t-caption-2` / `t-caption-3` | Mono captions, labels, tags |

Give every text element a `t-*` class. Change color with a component class, not a new size.

## Layout classes (`css/layout.css`)

| Class | What it does |
|-------|--------------|
| `l-container` | Case-study width: 960 content + `--page-gutter` |
| `l-container l-container--shell` | Nav, home, About, Explorations, Footer: max 1200, `--shell-gutter` |
| `l-stack` | Vertical flex, `--stack-gap`; children lose their margins |
| `l-stack--header` / `l-stack--split` | Header gap / text gap inside a split |
| `l-grid` + `l-grid--2` / `l-grid--3` | Equal columns, `--grid-gap`. `--3` becomes 1 column on tablet, `--2` on mobile |
| `l-grid--media` | Side-by-side media, `--media-gap` |
| `l-split` (+ `__media`, `--media-start`) | Text and image in two columns. HTML order is the mobile stacking order |
| `l-split-group` | Groups split rows |

## Rules

1. Don't hardcode px, hex, or durations in `style.css`. Use a token, and if none fits, add one to `tokens.css` with tablet and mobile values.
2. Spacing comes from the `--space-*` scale. Values outside it are allowed only as component tokens.
3. Page width and gutters come from `l-container`. Don't put `max-width` or `padding-inline` on component classes.
4. Use `l-stack` or `l-grid` for vertical rhythm and columns before writing custom flex or grid rules.
5. Text contrast must meet WCAG AA. Images need meaningful `alt` text.
6. Known exceptions:
   - `.hero__text` is t-h3 at Regular weight.
   - The mobile About heading uses the h2 size.
   - `.password-gate__inner` is the StatiCrypt login screen (`tools/staticrypt-template.html`), so it uses the shell tokens instead of the l-* classes.
   - Some live-site gaps fall outside the spacing scale (6, 12, 4). They are kept as `--gap-*` component tokens.
   - The resume link has an underline and hover state at every breakpoint.

## Editing private pages

`a3c-threads.html`, `ads-agent-threads.html`, `ads-agent-explore-panel.html`, `aaa.html`, and `brand-refresh.html` in the root are StatiCrypt-encrypted output. Don't edit them directly.

1. Edit the original in `private-src/` (same file name). This folder is gitignored and must never be committed.
2. Run `npm run encrypt`. It reads `STATICRYPT_PASSWORD` from `.env` and overwrites the root files.
3. Run `npm run check:password` before committing. It fails if the plaintext password is in any committable file.
4. Check the page with `npm run dev`. Commit only the root HTML files, never `private-src/`.

- Login screen: `tools/staticrypt-template.html` (uses `.password-gate*` from `style.css`).
- Salt: `.staticrypt.json`. Keep it. A new salt logs out everyone who used "Remember me" (30 days).
- Images in `images/` are not encrypted. Anyone with the URL can open them.
