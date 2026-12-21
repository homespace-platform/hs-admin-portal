import {
  useEffect,
  useRef,
  type ChangeEvent,
  type ClipboardEvent,
  type MouseEvent,
  type ReactElement,
} from "react";
import { Bold, Heading2, ImagePlus, Italic, Pilcrow, Quote, Underline, Undo2, Redo2 } from "lucide-react";
import type { NewsBlockType } from "@/types/news.type";
import {
  blocksToEditorHtml,
  readPastedNewsImage,
  sanitizeInlineMarkup,
  serializePastedNewsImage,
} from "@/utils/newsEditorDocument.js";

const NEWS_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export type EditorBlock = {
  id: string;
  type: NewsBlockType;
  text: string;
  storageObjectId: string | null;
  imageUrl: string;
  file: File | null;
  caption: string;
};

export default function NewsRichEditor({
  value,
  onChange,
}: {
  value: EditorBlock[];
  onChange: (blocks: EditorBlock[]) => void;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const filesRef = useRef(new Map<string, File>());
  const emittedValueRef = useRef<EditorBlock[] | null>(null);
  const selectedBlockRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    for (const block of value) {
      if (block.file) filesRef.current.set(block.id, block.file);
      else filesRef.current.delete(block.id);
    }
    if (emittedValueRef.current === value) return;
    if (editorRef.current) editorRef.current.innerHTML = blocksToEditorHtml(value);
  }, [value]);

  function readBlocks() {
    const editor = editorRef.current;
    if (!editor) return;
    const blocks: EditorBlock[] = [];
    for (const node of Array.from(editor.children)) {
      const element = node as HTMLElement;
      const tag = element.tagName;
      if (tag === "FIGURE") {
        const id = element.dataset.blockId || crypto.randomUUID();
        const image = element.querySelector("img");
        if (element.hasAttribute("data-pasted-image")) {
          const pastedImage = readPastedNewsImage(image?.outerHTML);
          if (pastedImage) blocks.push({ ...emptyParagraph(id), text: serializePastedNewsImage(pastedImage) });
          continue;
        }
        const captionInput = element.querySelector<HTMLInputElement>("[data-caption]");
        blocks.push({
          id,
          type: "IMAGE",
          text: "",
          storageObjectId: element.dataset.storageId || null,
          imageUrl: image?.src || "",
          file: filesRef.current.get(id) || null,
          caption: captionInput?.value || "",
        });
        continue;
      }
      const text = sanitizeInlineMarkup(element.innerHTML.replace(/\u00a0/g, " "));
      blocks.push({
        id: element.dataset.blockId || crypto.randomUUID(),
        type: tag === "H2" ? "HEADING" : tag === "BLOCKQUOTE" ? "QUOTE" : "PARAGRAPH",
        text,
        storageObjectId: null,
        imageUrl: "",
        file: null,
        caption: "",
      });
    }
    const nextValue = blocks.length ? blocks : [emptyParagraph()];
    emittedValueRef.current = nextValue;
    onChange(nextValue);
  }

  function formatBlock(tag: "p" | "h2" | "blockquote") {
    document.execCommand("formatBlock", false, tag);
    readBlocks();
  }

  function formatInline(command: "bold" | "italic" | "underline") {
    document.execCommand(command);
    readBlocks();
  }

  function selectedBlock() {
    const anchor = window.getSelection()?.anchorNode;
    const element = anchor instanceof Element ? anchor : anchor?.parentElement;
    return element?.closest<HTMLElement>(".news-rich-editor > *") ?? null;
  }

  function chooseImage() {
    selectedBlockRef.current = selectedBlock();
    fileInputRef.current?.click();
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) insertImageFile(file, selectedBlockRef.current);
  }

  function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("[data-caption]")) return;
    const file = Array.from(event.clipboardData.files).find((item) => NEWS_IMAGE_TYPES.includes(item.type));
    if (file) {
      event.preventDefault();
      insertImageFile(file, selectedBlock());
      return;
    }
    const image = readPastedNewsImage(event.clipboardData.getData("text/plain")) ??
      readPastedNewsImage(event.clipboardData.getData("text/html"));
    if (!image) return;
    event.preventDefault();
    insertImageBlock({ ...emptyParagraph(), text: serializePastedNewsImage(image) }, selectedBlock());
  }

  function insertImageFile(file: File, after: HTMLElement | null) {
    const block: EditorBlock = { ...emptyParagraph(), type: "IMAGE", file, imageUrl: URL.createObjectURL(file) };
    filesRef.current.set(block.id, file);
    insertImageBlock(block, after);
  }

  function insertImageBlock(block: EditorBlock, after: HTMLElement | null) {
    const editor = editorRef.current;
    if (!editor) return;
    const template = document.createElement("template");
    template.innerHTML = blocksToEditorHtml([block]);
    const paragraph = document.createElement("p");
    paragraph.dataset.blockId = crypto.randomUUID();
    paragraph.innerHTML = "<br>";
    if (after?.parentElement === editor) {
      after.after(template.content, paragraph);
    } else {
      editor.append(template.content, paragraph);
    }
    paragraph.focus();
    const range = document.createRange();
    range.selectNodeContents(paragraph);
    window.getSelection()?.removeAllRanges();
    window.getSelection()?.addRange(range);
    readBlocks();
  }

  function handleClick(event: MouseEvent<HTMLDivElement>) {
    const button = (event.target as HTMLElement).closest("[data-remove-image]");
    if (!button) return;
    const figure = button.closest("figure");
    if (!figure) return;
    const id = (figure as HTMLElement).dataset.blockId;
    const src = figure.querySelector("img")?.src;
    if (src?.startsWith("blob:")) URL.revokeObjectURL(src);
    if (id) filesRef.current.delete(id);
    figure.remove();
    readBlocks();
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-background focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10">
      <div className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/35 p-2">
        <ToolButton label="Hoàn tác" onClick={() => document.execCommand("undo")}><Undo2 /></ToolButton>
        <ToolButton label="Làm lại" onClick={() => document.execCommand("redo")}><Redo2 /></ToolButton>
        <span className="mx-1 h-6 w-px bg-border" />
        <ToolButton label="Đoạn văn" onClick={() => formatBlock("p")}><Pilcrow /></ToolButton>
        <ToolButton label="Tiêu đề phụ" onClick={() => formatBlock("h2")}><Heading2 /></ToolButton>
        <ToolButton label="Trích dẫn" onClick={() => formatBlock("blockquote")}><Quote /></ToolButton>
        <span className="mx-1 h-6 w-px bg-border" />
        <ToolButton label="In đậm" onClick={() => formatInline("bold")}><Bold /></ToolButton>
        <ToolButton label="In nghiêng" onClick={() => formatInline("italic")}><Italic /></ToolButton>
        <ToolButton label="Gạch chân" onClick={() => formatInline("underline")}><Underline /></ToolButton>
        <span className="mx-1 h-6 w-px bg-border" />
        <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={chooseImage} className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-semibold text-muted-foreground hover:bg-background hover:text-foreground">
          <ImagePlus className="h-4 w-4" /> Chèn ảnh
        </button>
        <input ref={fileInputRef} type="file" accept={NEWS_IMAGE_TYPES.join(",")} className="sr-only" onChange={handleFileChange} />
      </div>
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        aria-label="Nội dung bài viết"
        onInput={readBlocks}
        onClick={handleClick}
        onPaste={handlePaste}
        data-placeholder="Bắt đầu viết nội dung bài..."
        className="news-rich-editor min-h-[420px] px-5 py-4 text-[13px] leading-7 text-foreground outline-none"
      />
      <p className="border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
        Ảnh mới chỉ được lưu tạm; S3 chỉ được gọi khi bạn lưu nháp hoặc xuất bản.
      </p>
    </div>
  );
}

function emptyParagraph(id: string = crypto.randomUUID()): EditorBlock {
  return { id, type: "PARAGRAPH", text: "", storageObjectId: null, imageUrl: "", file: null, caption: "" };
}

function ToolButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactElement }) {
  return <button type="button" title={label} aria-label={label} onMouseDown={(event) => event.preventDefault()} onClick={onClick} className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-background hover:text-foreground [&_svg]:h-4 [&_svg]:w-4">{children}</button>;
}
