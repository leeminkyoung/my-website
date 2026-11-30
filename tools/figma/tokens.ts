import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fetchFile, fetchStyles } from './client'
import type { FigmaFile, FigmaNode, RGBA } from './types'

function rgbaToHex({ r, g, b, a }: RGBA): string {
  const toHex = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0')
  const hex = `#${toHex(r)}${toHex(g)}${toHex(b)}`
  if (a !== undefined && a < 1) {
    return `${hex}${toHex(a)}`
  }
  return hex
}

function toCssVarName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function findNodeById(node: FigmaNode, id: string): FigmaNode | null {
  if (node.id === id) return node
  if (!node.children) return null
  for (const child of node.children) {
    const found = findNodeById(child, id)
    if (found) return found
  }
  return null
}

export async function extractTokens(outputPath: string): Promise<void> {
  console.log('🎨 디자인 토큰 추출 중...')

  const [file, stylesRes] = await Promise.all([fetchFile(), fetchStyles()])
  const styles = stylesRes.meta.styles

  const cssVars: string[] = []

  for (const style of styles) {
    const nodeId = style.nodeId
    const node = findNodeById(file.document as unknown as FigmaNode, nodeId)
    if (!node) continue

    const varName = toCssVarName(style.name)

    if (style.styleType === 'FILL') {
      const solidFill = node.fills?.find((f) => f.type === 'SOLID')
      if (solidFill && solidFill.type === 'SOLID') {
        const hex = rgbaToHex(solidFill.color)
        cssVars.push(`  --color-${varName}: ${hex};`)
      }
    }

    if (style.styleType === 'TEXT' && node.style) {
      const { fontFamily, fontSize, fontWeight, lineHeightPx } = node.style
      cssVars.push(`  --font-family-${varName}: '${fontFamily}';`)
      cssVars.push(`  --font-size-${varName}: ${fontSize}px;`)
      cssVars.push(`  --font-weight-${varName}: ${fontWeight};`)
      cssVars.push(`  --line-height-${varName}: ${lineHeightPx}px;`)
    }
  }

  if (cssVars.length === 0) {
    console.log('⚠️  추출된 토큰 없음 (remote 스타일) — tokens.css 유지')
    return
  }

  const css = `:root {\n${cssVars.join('\n')}\n}\n`

  await mkdir(path.dirname(outputPath), { recursive: true })
  await writeFile(outputPath, css, 'utf-8')

  console.log(`✅ 토큰 추출 완료: ${cssVars.length}개 → ${outputPath}`)
}
