import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fetchFile, fetchImages } from './client'
import type { FigmaNode, FigmaPage } from './types'

type ImageInfo = {
  id: string
  name: string
  page: string
  localPath: string
}

function collectFrames(page: FigmaPage): FigmaNode[] {
  // 최상위 FRAME 노드만 수집 (섹션, 컴포넌트 제외)
  return (page.children ?? []).filter(
    (node) => node.type === 'FRAME' && node.visible !== false
  )
}

async function downloadImage(url: string, destPath: string): Promise<void> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`이미지 다운로드 실패: ${url} (${res.status})`)
  const buffer = await res.arrayBuffer()
  await writeFile(destPath, Buffer.from(buffer))
}

export async function extractImages(outputDir: string): Promise<ImageInfo[]> {
  console.log('🖼️  이미지 추출 중...')

  const file = await fetchFile()
  const pages = file.document.children

  const allFrames: Array<{ node: FigmaNode; page: string }> = []
  for (const page of pages) {
    const frames = collectFrames(page)
    for (const frame of frames) {
      allFrames.push({ node: frame, page: page.name })
    }
  }

  if (allFrames.length === 0) {
    console.log('⚠️  추출할 프레임이 없습니다.')
    return []
  }

  const nodeIds = allFrames.map((f) => f.node.id)
  const imagesRes = await fetchImages(nodeIds, 'png', 2)

  await mkdir(outputDir, { recursive: true })

  const results: ImageInfo[] = []

  for (const { node, page } of allFrames) {
    const imageUrl = imagesRes.images[node.id]
    if (!imageUrl) continue

    const safeName = node.name.replace(/[^a-z0-9가-힣]+/gi, '-').toLowerCase()
    const filename = `${safeName}.png`
    const localPath = path.join(outputDir, filename)

    await downloadImage(imageUrl, localPath)

    results.push({
      id: node.id,
      name: node.name,
      page,
      localPath: `/images/figma/${filename}`,
    })

    console.log(`  ✓ ${node.name} (${page})`)
  }

  console.log(`✅ 이미지 추출 완료: ${results.length}개`)
  return results
}
