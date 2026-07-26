export interface PdfDocBlock { id: string; type: 'h2' | 'h4' | 'p' | 'subtitle'; text: string; }
export interface PdfPage { pageNumber: number; blocks: PdfDocBlock[]; }
