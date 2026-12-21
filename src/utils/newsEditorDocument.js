const escapeHtml = (value = "") =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const INLINE_TAGS = new Map([
  ["strong", "strong"],
  ["b", "strong"],
  ["em", "em"],
  ["i", "em"],
  ["u", "u"],
  ["br", "br"],
]);

export function sanitizeInlineMarkup(value = "") {
  value = value.replace(/&lt;br\s*\/?&gt;/gi, "<br>");
  const tagPattern = /<\/?[a-z][^>]*>/gi;
  let result = "";
  let cursor = 0;

  for (const match of value.matchAll(tagPattern)) {
    const token = match[0];
    const index = match.index ?? 0;
    result += escapeTextPreservingEntities(value.slice(cursor, index));

    const tag = token.match(/^<\/?\s*([a-z]+)\b/i)?.[1]?.toLowerCase();
    const normalized = tag ? INLINE_TAGS.get(tag) : undefined;
    if (normalized) {
      result += token.startsWith("</") ? `</${normalized}>` : `<${normalized}>`;
    } else {
      result += escapeHtml(token);
    }
    cursor = index + token.length;
  }

  return result + escapeTextPreservingEntities(value.slice(cursor));
}

function escapeTextPreservingEntities(value) {
  return value
    .replace(/&(?!amp;|lt;|gt;|quot;|#\d+;|#x[\da-f]+;)/gi, "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function readPastedNewsImage(value = "") {
  const text = value.trim();
  if (!/(?:<|&lt;)img\s/i.test(text)) return null;
  const template = document.createElement("template");
  template.innerHTML = text;
  if (/^&lt;img\s/i.test(text) && !template.content.childElementCount) {
    template.innerHTML = template.content.textContent ?? "";
  }
  const images = template.content.querySelectorAll("img");
  if (images.length !== 1 || template.content.textContent?.trim()) return null;

  const image = images[0];
  try {
    const url = new URL(image.getAttribute("src") ?? "");
    const trustedHost = url.hostname === "homespace.id.vn" ||
      url.hostname === "www.homespace.id.vn" || url.hostname.endsWith(".vnecdn.net");
    if (url.protocol !== "https:" || !trustedHost || url.username || url.password || url.port) return null;
    return { src: url.href, alt: image.alt || "Ảnh trong bài viết" };
  } catch {
    return null;
  }
}

export function serializePastedNewsImage({ src, alt }) {
  // Keep URL images compatible with the public renderer's existing paragraph format.
  return escapeHtml(`<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}">`);
}

export function blocksToEditorHtml(blocks) {
  return blocks
    .map((block) => {
      const id = escapeHtml(block.id);
      const pastedImage = block.type === "PARAGRAPH" ? readPastedNewsImage(block.text) : null;
      if (block.type === "IMAGE" || pastedImage) {
        const src = escapeHtml(pastedImage?.src ?? block.imageUrl ?? "");
        const alt = escapeHtml(pastedImage?.alt ?? "Ảnh trong bài viết");
        const storageId = escapeHtml(block.storageObjectId || "");
        const caption = escapeHtml(block.caption || "");
        const captionInput = pastedImage ? "" : `<input data-caption maxlength="500" value="${caption}" placeholder="Nhập chú thích ảnh...">`;
        return `<figure data-block-id="${id}" data-storage-id="${storageId}"${pastedImage ? " data-pasted-image" : ""} contenteditable="false"><img src="${src}" alt="${alt}" referrerpolicy="no-referrer">${captionInput}<button type="button" data-remove-image>Xóa ảnh</button></figure>`;
      }
      const tag = block.type === "HEADING" ? "h2" : block.type === "QUOTE" ? "blockquote" : "p";
      return `<${tag} data-block-id="${id}">${sanitizeInlineMarkup(block.text || "")}</${tag}>`;
    })
    .join("");
}
