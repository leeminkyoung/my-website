import type { FigmaFile, FigmaStylesResponse, FigmaImagesResponse } from './types'

const BASE_URL = 'https://api.figma.com/v1'

function getToken(): string {
  const token = process.env.FIGMA_TOKEN
  if (!token) throw new Error('FIGMA_TOKEN 환경변수가 설정되지 않았습니다.')
  return token
}

function getFileKey(): string {
  const key = process.env.FIGMA_FILE_KEY
  if (!key) throw new Error('FIGMA_FILE_KEY 환경변수가 설정되지 않았습니다.')
  return key
}

async function figmaFetch<T>(path: string): Promise<T> {
  const url = `${BASE_URL}${path}`
  const res = await fetch(url, {
    headers: { 'X-Figma-Token': getToken() },
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Figma API 오류 (${res.status}): ${text}`)
  }

  return res.json() as Promise<T>
}

export function fetchFile(): Promise<FigmaFile> {
  return figmaFetch<FigmaFile>(`/files/${getFileKey()}`)
}

export function fetchStyles(): Promise<FigmaStylesResponse> {
  return figmaFetch<FigmaStylesResponse>(`/files/${getFileKey()}/styles`)
}

export function fetchImages(nodeIds: string[], format: 'png' | 'svg' | 'jpg' = 'png', scale = 2): Promise<FigmaImagesResponse> {
  const ids = nodeIds.join(',')
  return figmaFetch<FigmaImagesResponse>(
    `/images/${getFileKey()}?ids=${encodeURIComponent(ids)}&format=${format}&scale=${scale}`
  )
}

export { getFileKey }
