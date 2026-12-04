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
   - `.password-gate*` in `style.css` is the old login screen. It's no longer used by the template (see "v2 design" below).
   - Some live-site gaps fall outside the spacing scale (6, 12, 4). They are kept as `--gap-*` component tokens.
   - The resume link has an underline and hover state at every breakpoint.

## v2 design (home-v2, Graphics, case studies, login screen)

The v2 pages don't load `layout.css` or `style.css`. `index.html`, `about.html`, and `explorations.html` still use the old system above.

| File | What it holds |
|------|---------------|
| `css/home-v2.css` | Theme colors (`--h2-*`, light/dark), base type, header, footer, mobile header hide, home and Graphics sections |
| `css/case-study-v2.css` | Case-study body (`cs2-*`), login screen (`cs2-gate*`), `.is-tbd`, `--cs2-*` values |
| `js/site-v2.js` | Shared: theme toggle (saves `theme` in localStorage) and mobile/tablet header hide |
| `js/home-v2.js` | Home only: work list that follows the scrolled image. Load it after `site-v2.js` |

- CSS order: `tokens.css` → `home-v2.css` (→ `case-study-v2.css` on case studies and the login screen).
- Every v2 page has the same `<head>` theme script (applies `data-theme` before first paint, default dark), the same `<header class="h2-header">` and `<footer class="h2-footer">`, and loads `js/site-v2.js`. Copy them from `home-v2.html` when you change one.
- Breakpoints follow `home-v2.css`: 1100px and below (tablet, sticky header that hides on scroll), 799px and below (mobile).
- Case-study markup: `cs2-hero` (title, `cs2-hero__subtitle`, `h2-meta cs2-tags` with `h2-tag`, optional `cs2-hero__desc`) → `cs2-cover` → `cs2-body` (`cs2-meta cs2-grid cs2-grid--3`, then `cs2-section` with `cs2-text`, `cs2-h2` / `cs2-h3`, `cs2-lede`, `cs2-grid--2` / `--media`, `cs2-video`, `cs2-img`, `cs2-caption`, `cs2-split-group` / `cs2-split` (`--media-start`, `__media`)). `npm run check:subtitles` reads `cs2-hero__subtitle`.
- `.is-tbd` marks content that isn't written yet: blue text (light `#2438FF`, dark `#8C9BFF`), and a blue dashed border on empty `cs2-video` boxes and placeholder images. Remove the class when the real content goes in.

### Home and Graphics URLs

The v2 home is now `index.html` and v2 Graphics is `explorations.html` (switched 2026-12-04). The draft URLs `home-v2.html` / `explorations-v2.html` and the v1 `about.html` were removed (2026-12-04). v1 copies of the home, Graphics, and About pages are kept locally in `../mklee-site-archive/`, not in the repo.

#### Name link target (historical)

The "MK Lee" link in the header points to `home-v2.html`. It's written in each page's header, in these files:

- `home-v2.html`, `explorations-v2.html`
- `private-src/*.html` (5 case studies)
- `tools/staticrypt-template.html` (login screen)

Change `href="home-v2.html" class="h2-header__name"` in all of them (for example `grep -l 'href="home-v2.html" class="h2-header__name"' *.html private-src/*.html tools/*.html`), then run `npm run encrypt`. The Graphics link (`explorations-v2.html`) is in the same headers.

## Editing private pages

`a3c-threads.html`, `ads-agent-threads.html`, `ads-agent-explore-panel.html`, `aaa.html`, and `brand-refresh.html` in the root are StatiCrypt-encrypted output. Don't edit them directly.

1. Edit the original in `private-src/` (same file name). This folder is gitignored and must never be committed.
2. Run `npm run encrypt`. It reads `STATICRYPT_PASSWORD` from `.env` and overwrites the root files.
3. Run `npm run check:password` before committing. It fails if the plaintext password is in any committable file.
4. Check the page with `npm run dev`. Commit only the root HTML files, never `private-src/`.

- Login screen: `tools/staticrypt-template.html` (v2 design, `.cs2-gate*` in `css/case-study-v2.css`).
- Salt: `.staticrypt.json`. Keep it. A new salt logs out everyone who used "Remember me" (30 days).
- Images in `images/` are not encrypted. Anyone with the URL can open them.

### Password popup on the home pages

`index.html` and `home-v2.html` load `js/private-gate.js` (one `<script type="module">` tag; it adds `css/private-gate.css` itself). Clicking a link to a private page opens a password dialog over the home page instead of navigating.

- The private page list is `PRIVATE_PAGES` at the top of `js/private-gate.js`. Add a file there when you add one to `private-src/`.
- The script fetches the encrypted page, reads `staticryptConfig` (ciphertext + salt), and checks the password with StatiCrypt's own `cryptoEngine` (`js/vendor/staticrypt-crypto-engine.js`, a verbatim copy; recopy it when StatiCrypt is upgraded). Nothing secret is stored in the code.
- On success it opens the page with `#staticrypt_pwd=<hashed password>` (plus `&remember_me` if checked). StatiCrypt decrypts on load, and the template removes the hash from the address bar with `history.replaceState`. "Remember me" is saved by StatiCrypt itself (`staticrypt_passphrase` / `staticrypt_expiration` in localStorage, 30 days), so later clicks skip the popup.
- New-tab clicks, external links, `file://`, and browsers without fetch/Web Crypto are not intercepted. The page's own StatiCrypt login appears instead, as it does when the URL is opened directly.
- If you change `tools/staticrypt-template.html`, run `npm run encrypt` again.
