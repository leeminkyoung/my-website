import { config } from 'dotenv'
import path from 'node:path'
import { extractImages } from './figma/images'
import { extractStructure } from './figma/structure'

// 프로젝트 루트 기준 경로
const ROOT = path.resolve(import.meta.dirname, '..')

config({ path: path.join(ROOT, '.env') })

async function main() {
  console.log('🔄 Figma 동기화 시작...\n')
  console.log('ℹ️  토큰은 css/tokens.css에서 직접 관리합니다.\n')

  const results = await Promise.allSettled([
    extractImages(path.join(ROOT, 'images/figma')),
    extractStructure(path.join(ROOT, 'generated/structure.json')),
  ])

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')

  const labels = ['이미지', '사이트 구조']
  let hasError = false

  for (const [i, result] of results.entries()) {
    if (result.status === 'rejected') {
      console.error(`❌ ${labels[i]} 실패: ${result.reason}`)
      hasError = true
    }
  }

  if (hasError) {
    process.exit(1)
  }

  console.log('\n🎉 Figma 동기화 완료!')
}

main()
