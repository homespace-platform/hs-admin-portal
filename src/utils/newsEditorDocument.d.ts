import type { EditorBlock } from "@/components/news/NewsRichEditor";

export function blocksToEditorHtml(blocks: EditorBlock[]): string;
export function sanitizeInlineMarkup(value?: string): string;
export function readPastedNewsImage(value?: string): { src: string; alt: string } | null;
export function serializePastedNewsImage(image: { src: string; alt: string }): string;
