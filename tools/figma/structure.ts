import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fetchFile } from './client'
import type { FigmaNode } from './types'

type FrameInfo = {
  id: string
  name: string
  width: number
  height: number
  children: string[]
}

type PageStructure = {
  id: string
  name: string
  frames: FrameInfo[]
}

type SiteStructure = {
  fileName: string
  lastModified: string
  pages: PageStructure[]
}

function summarizeNode(node: FigmaNode): string {
  return `${node.type}:${node.name}`
}

function parseFrame(node: FigmaNode): FrameInfo {
  return {
    id: node.id,
    name: node.name,
    width: node.absoluteBoundingBox?.width ?? 0,
    height: node.absoluteBoundingBox?.height ?? 0,
    children: (node.children ?? []).map(summarizeNode),
  }
}

export async function extractStructure(outputPath: string): Promise<SiteStructure> {
  console.log('🏗️  사이트 구조 파싱 중...')

  const file = await fetchFile()

  const structure: SiteStructure = {
    fileName: file.name,
    lastModified: file.lastModified,
    pages: file.document.children.map((page) => ({
      id: page.id,
      name: page.name,
      frames: (page.children ?? [])
        .filter((node) => node.type === 'FRAME' && node.visible !== false)
        .map(parseFrame),
    })),
  }

  await mkdir(path.dirname(outputPath), { recursive: true })
  await writeFile(outputPath, JSON.stringify(structure, null, 2), 'utf-8')

  const totalFrames = structure.pages.reduce((sum, p) => sum + p.frames.length, 0)
  console.log(`✅ 구조 파싱 완료: ${structure.pages.length}페이지, ${totalFrames}개 프레임 → ${outputPath}`)

  return structure
}
