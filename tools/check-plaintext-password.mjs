// 평문 비밀번호 검사: .env의 STATICRYPT_PASSWORD가 커밋될 수 있는 파일에 들어 있는지 확인한다.
// 사용법: npm run check:password  (비밀번호 값은 출력하지 않는다. 걸린 파일 이름만 출력)
// 검사 대상: git이 추적하는 파일 + 무시되지 않은 새 파일(= git add 대상). .env, private-src/ 등 무시된 파일은 제외.

import { execFileSync } from 'node:child_process'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
dotenv.config({ path: join(ROOT, '.env'), quiet: true })

const password = process.env.STATICRYPT_PASSWORD
if (!password) {
  console.error('check: .env에 STATICRYPT_PASSWORD가 없습니다.')
  process.exit(1)
}

const list = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: ROOT })
  .toString('utf8').split('\0').filter(Boolean)

const needle = Buffer.from(password, 'utf8')
const hits = []
let scanned = 0
for (const rel of list) {
  const full = join(ROOT, rel)
  if (!existsSync(full) || !statSync(full).isFile()) continue
  scanned++
  if (readFileSync(full).includes(needle)) hits.push(rel)
}

if (hits.length) {
  console.error(`check: 평문 비밀번호 발견 (${hits.length}개 파일):\n  ${hits.join('\n  ')}`)
  process.exit(1)
}
console.log(`check: 평문 비밀번호 없음 (검사한 파일 ${scanned}개)`)
