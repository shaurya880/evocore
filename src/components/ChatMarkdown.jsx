import React from "react";

/**
 * Tiny, safe markdown renderer for chat replies: paragraphs, bullet/numbered lists,
 * fenced code, **bold**, *italic* and `inline code`. It builds React elements only,
 * so model output is never injected as HTML.
 */
function renderInline(text, keyPrefix) {
  const parts = text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g);
  return parts.map((part, i) => {
    const key = `${keyPrefix}-${i}`;
    if (/^`[^`]+`$/.test(part)) return <code key={key}>{part.slice(1, -1)}</code>;
    if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={key}>{part.slice(2, -2)}</strong>;
    if (/^\*[^*]+\*$/.test(part)) return <em key={key}>{part.slice(1, -1)}</em>;
    return part;
  });
}

function parseBlocks(source) {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const fence = line.match(/^```\s*([\w+-]*)/);
    if (fence) {
      const code = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i])) { code.push(lines[i]); i += 1; }
      i += 1; // closing fence (or end of a still-streaming block)
      blocks.push({ type: "code", lang: fence[1], text: code.join("\n") });
      continue;
    }
    if (/^\s*[-*•]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*•]\s+/, "")); i += 1; }
      blocks.push({ type: "ul", items });
      continue;
    }
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+[.)]\s+/, "")); i += 1; }
      blocks.push({ type: "ol", items });
      continue;
    }
    if (!line.trim()) { i += 1; continue; }
    const heading = line.match(/^#{1,4}\s+(.*)/);
    if (heading) { blocks.push({ type: "h", text: heading[1] }); i += 1; continue; }
    const paragraph = [];
    while (i < lines.length && lines[i].trim() && !/^```|^\s*[-*•]\s+|^\s*\d+[.)]\s+|^#{1,4}\s/.test(lines[i])) { paragraph.push(lines[i]); i += 1; }
    blocks.push({ type: "p", text: paragraph.join("\n") });
  }
  return blocks;
}

export default function ChatMarkdown({ text }) {
  const blocks = parseBlocks(text);
  return blocks.map((block, index) => {
    const key = `b${index}`;
    switch (block.type) {
      case "code":
        return <pre key={key} className="chat-code" data-lang={block.lang || undefined}><code>{block.text}</code></pre>;
      case "ul":
        return <ul key={key}>{block.items.map((item, n) => <li key={n}>{renderInline(item, `${key}-${n}`)}</li>)}</ul>;
      case "ol":
        return <ol key={key}>{block.items.map((item, n) => <li key={n}>{renderInline(item, `${key}-${n}`)}</li>)}</ol>;
      case "h":
        return <p key={key}><strong>{renderInline(block.text, key)}</strong></p>;
      default:
        return <p key={key}>{renderInline(block.text, key)}</p>;
    }
  });
}
