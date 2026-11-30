// Figma API 응답 타입 정의

export type RGB = { r: number; g: number; b: number }
export type RGBA = RGB & { a: number }

export type Paint =
  | { type: 'SOLID'; color: RGBA; opacity?: number }
  | { type: 'IMAGE'; imageRef: string; scaleMode: string }
  | { type: string }

export type TypeStyle = {
  fontFamily: string
  fontPostScriptName: string
  fontWeight: number
  fontSize: number
  lineHeightPx: number
  letterSpacing: number
  textCase?: string
  textDecoration?: string
}

export type FigmaNode = {
  id: string
  name: string
  type: string
  children?: FigmaNode[]
  fills?: Paint[]
  strokes?: Paint[]
  style?: TypeStyle
  absoluteBoundingBox?: { x: number; y: number; width: number; height: number }
  backgroundColor?: RGBA
  visible?: boolean
}

export type FigmaPage = {
  id: string
  name: string
  type: 'CANVAS'
  children: FigmaNode[]
}

export type FigmaFile = {
  name: string
  lastModified: string
  document: {
    id: string
    name: string
    type: 'DOCUMENT'
    children: FigmaPage[]
  }
  styles: Record<string, FigmaStyle>
}

export type FigmaStyle = {
  key: string
  name: string
  styleType: 'FILL' | 'TEXT' | 'EFFECT' | 'GRID'
  description: string
  nodeId: string
}

export type FigmaStylesResponse = {
  meta: {
    styles: FigmaStyle[]
  }
}

export type FigmaImagesResponse = {
  images: Record<string, string | null>
  err?: string
}
