// 비공개 페이지 암호화: private-src/*.html → 루트의 같은 파일 이름 (StatiCrypt)
// 사용법: npm run encrypt
// - 비밀번호는 .env의 STATICRYPT_PASSWORD에서 읽는다. StatiCrypt가 같은 이름의 환경 변수를 직접 읽으므로
//   커맨드라인 인자로 넘기지 않는다. 이 스크립트는 비밀번호를 출력하지 않는다.
// - salt는 루트의 .staticrypt.json에 고정되어 있다. 다시 암호화해도 "Remember me" 로그인이 유지된다.

import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SRC_DIR = join(ROOT, 'private-src')
const CONFIG = join(ROOT, '.staticrypt.json')
const CLI = join(ROOT, 'node_modules', 'staticrypt', 'cli', 'index.js')
const REMEMBER_DAYS = '30'

dotenv.config({ path: join(ROOT, '.env'), quiet: true })

function fail(msg) {
  console.error(`encrypt: ${msg}`)
  process.exit(1)
}

if (!process.env.STATICRYPT_PASSWORD) fail('.env에 STATICRYPT_PASSWORD가 없습니다.')
if (!existsSync(SRC_DIR)) fail('private-src/ 폴더가 없습니다.')
if (!existsSync(CONFIG)) fail('.staticrypt.json(salt)이 없습니다. 새로 만들면 기존 "Remember me" 로그인이 풀립니다.')

const files = readdirSync(SRC_DIR).filter(f => f.endsWith('.html')).sort()
if (files.length === 0) fail('private-src/에 HTML 파일이 없습니다.')

for (const file of files) {
  const html = readFileSync(join(SRC_DIR, file), 'utf8')
  const title = (html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? 'MK Lee').trim()

  const result = spawnSync(process.execPath, [
    // StatiCrypt는 config 경로 앞에 './'를 붙이므로 경로는 ROOT 기준 상대 경로로 넘긴다
    CLI, `private-src/${file}`,
    '--directory', '.',
    '--config', '.staticrypt.json',
    '--template', 'tools/staticrypt-template.html',
    '--template-title', title,
    '--remember', REMEMBER_DAYS,
    '--short', // 짧은 비밀번호 경고(대화형 확인)를 끈다. 사용자가 이미 알고 결정한 사항.
  ], { cwd: ROOT, env: process.env, encoding: 'utf8' })

  if (result.status !== 0) {
    fail(`${file} 암호화 실패\n${result.stderr || result.stdout}`)
  }
  console.log(`encrypted: private-src/${file} → ${file}`)
}
