// Checks that each home card subtitle (index.html) matches the subtitle in its case study header.
// Case study sources: private-src/<page>.html if present, otherwise the root page.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const index = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const cards = [...index.matchAll(
  /<a href="([^"#]+\.html)" class="project-card__link">[\s\S]*?<span class="project-card__category[^"]*">([^<]*)<\/span>/g,
)];

let failed = 0;
for (const [, page, cardSub] of cards) {
  const priv = path.join(ROOT, 'private-src', page);
  const src = fs.existsSync(priv) ? priv : path.join(ROOT, page);
  const html = fs.readFileSync(src, 'utf8');
  // v2 상세 페이지는 cs2-hero__subtitle, 옛 디자인은 cs-header__subtitle
  const m = html.match(/<p class="(?:cs2-hero__subtitle|cs-header__subtitle)[^"]*">([^<]*)<\/p>/);
  const pageSub = m ? m[1].trim() : null;
  if (pageSub !== cardSub.trim()) {
    failed++;
    console.log(`✗ ${page}\n    card: ${cardSub.trim()}\n    page: ${pageSub ?? '(no subtitle)'}`);
  } else {
    console.log(`✓ ${page}`);
  }
}
if (failed) { console.log(`\n${failed} mismatch(es)`); process.exit(1); }
console.log('\nAll card subtitles match their case study pages.');
