import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { JSDOM } from "jsdom";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import ts from "typescript";
import { readPastedNewsImage } from "../src/utils/newsEditorDocument.js";

const editorUrl = new URL("../src/components/news/NewsRichEditor.tsx", import.meta.url);
const loader = registerHooks({
  resolve(specifier, context, next) {
    const resolved = specifier.startsWith("@/") ? new URL(`../src/${specifier.slice(2)}`, import.meta.url).href : specifier;
    return next(resolved, context);
  },
  load(url, context, next) {
    if (url !== editorUrl.href) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(editorUrl, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX },
    });
    return { format: "module", source: outputText, shortCircuit: true };
  },
});
const { default: NewsRichEditor } = await import(editorUrl.href);
loader.deregister();

const { window } = new JSDOM('<div id="root"></div>', { url: "https://admin.homespace.id.vn" });
for (const key of ["window", "document", "Element"]) globalThis[key] = window[key];
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const banner = "https://www.homespace.id.vn/banner/banner-01.png";
const escapedBanner = `&lt;img src=&quot;${banner}&quot; alt=&quot;Blockchain &amp;amp; AI&quot;&gt;`;
const paragraph = { id: "intro", type: "PARAGRAPH", text: "Nội dung", file: null, storageObjectId: null, imageUrl: "", caption: "" };

function paste(editor, files = [], data = {}) {
  const event = new window.Event("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "clipboardData", { value: { files, getData: (type) => data[type] ?? "" } });
  act(() => editor.dispatchEvent(event));
  return event.defaultPrevented;
}

test("displays a saved banner and preserves its text representation on edit", () => {
  const root = createRoot(document.querySelector("#root"));
  let blocks;
  try {
    act(() => root.render(createElement(NewsRichEditor, {
      value: [{ ...paragraph, text: escapedBanner }],
      onChange: (value) => { blocks = value; },
    })));
    const editor = document.querySelector(".news-rich-editor");
    assert.equal(editor.querySelector("figure img").src, banner);
    assert.equal(editor.querySelector("figure img").alt, "Blockchain & AI");
    act(() => editor.dispatchEvent(new window.Event("input", { bubbles: true })));
    assert.deepEqual(blocks, [{ ...paragraph, text: escapedBanner }]);
  } finally {
    act(() => root.unmount());
  }
});

test("pastes clipboard files for upload and saves pasted banner URLs in the article", () => {
  const root = createRoot(document.querySelector("#root"));
  let blocks;
  try {
    act(() => root.render(createElement(NewsRichEditor, {
      value: [paragraph, { ...paragraph, id: "outro", text: "Đoạn tiếp theo" }],
      onChange: (value) => { blocks = value; },
    })));
    const editor = document.querySelector(".news-rich-editor");
    window.getSelection().collapse(editor.querySelector("p").firstChild, 0);
    const file = new File(["image"], "clipboard.png", { type: "image/png" });
    assert.equal(paste(editor, [file]), true);
    assert.equal(blocks[1].type, "IMAGE");
    assert.equal(blocks[1].file, file);
    assert.match(blocks[1].imageUrl, /^blob:/);
    assert.equal(blocks.at(-1).text, "Đoạn tiếp theo");
    assert.equal(paste(editor, [], { "text/html": `<img src="${banner}" alt="Blockchain &amp; AI">` }), true);
    const remote = blocks.find((block) => block.text === escapedBanner);
    assert.equal(remote?.type, "PARAGRAPH");
    assert.equal(editor.querySelector("[data-pasted-image] img").src, banner);
    assert.equal(paste(editor, [], { "text/plain": "Một đoạn chữ" }), false);
  } finally {
    act(() => root.unmount());
  }
});

test("keeps the image URL allowlist and preserves mixed clipboard text", () => {
  assert.equal(readPastedNewsImage('<img src="https://homespace.id.vn.example.com/banner.png">'), null);
  assert.equal(readPastedNewsImage(`Chú thích <img src="${banner}">`), null);
});
