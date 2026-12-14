import { escapeHtml } from "../util";

function safeHref(href: string): string {
  const value = href.trim();
  if (/^(https?:\/\/|mailto:|\/|#)/i.test(value)) return value.replace(/"/g, "%22");
  return "#";
}

function inline(text: string): string {
  const codes: string[] = [];
  let out = escapeHtml(text).replace(/`([^`]+)`/g, (_match, code: string) => {
    codes.push(`<code>${code}</code>`);
    return `\u0000${codes.length - 1}\u0000`;
  });

  out = out.replace(
    /!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^"]*)&quot;)?\)/g,
    (_match, alt: string, src: string, title?: string) =>
      `<img src="${safeHref(src)}" alt="${alt}"${title ? ` title="${title}"` : ""} loading="lazy">`,
  );
  out = out.replace(
    /\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;([^"]*)&quot;)?\)/g,
    (_match, label: string, href: string, title?: string) =>
      `<a href="${safeHref(href)}"${title ? ` title="${title}"` : ""} rel="noopener">${label}</a>`,
  );
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  out = out.replace(/~~([^~]+)~~/g, "<del>$1</del>");
  out = out.replace(/\u0000(\d+)\u0000/g, (_match, index: string) => codes[Number(index)] ?? "");
  return out;
}

/** Small Markdown renderer: headings, lists, tables, quotes, code, links, images. */
export function markdownToHtml(source: string): string {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const output: string[] = [];
  const paragraph: string[] = [];

  const flush = () => {
    if (paragraph.length > 0) output.push(`<p>${inline(paragraph.join(" "))}</p>`);
    paragraph.length = 0;
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i] ?? "";

    if (/^```/.test(line)) {
      flush();
      const language = line.replace(/^```/, "").trim();
      const code: string[] = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i] ?? "")) {
        code.push(lines[i] ?? "");
        i += 1;
      }
      i += 1;
      output.push(
        `<pre><code${language ? ` class="language-${escapeHtml(language)}"` : ""}>${escapeHtml(
          code.join("\n"),
        )}</code></pre>`,
      );
      continue;
    }

    if (!line.trim()) {
      flush();
      i += 1;
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      flush();
      const level = heading[1]!.length;
      output.push(`<h${level}>${inline(heading[2]!)}</h${level}>`);
      i += 1;
      continue;
    }

    if (/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      flush();
      output.push("<hr>");
      i += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      flush();
      const quote: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i] ?? "")) {
        quote.push((lines[i] ?? "").replace(/^>\s?/, ""));
        i += 1;
      }
      output.push(`<blockquote>${markdownToHtml(quote.join("\n"))}</blockquote>`);
      continue;
    }

    if (/^\s*(?:[-*+]|\d+\.)\s+/.test(line)) {
      flush();
      const ordered = /^\s*\d+\./.test(line);
      const items: string[] = [];
      while (i < lines.length && /^\s*(?:[-*+]|\d+\.)\s+/.test(lines[i] ?? "")) {
        items.push(inline((lines[i] ?? "").replace(/^\s*(?:[-*+]|\d+\.)\s+/, "")));
        i += 1;
      }
      const tag = ordered ? "ol" : "ul";
      output.push(`<${tag}>${items.map((item) => `<li>${item}</li>`).join("")}</${tag}>`);
      continue;
    }

    const nextLine = lines[i + 1] ?? "";
    if (line.includes("|") && /^\s*\|?[\s:-]+\|[\s:|-]*$/.test(nextLine)) {
      flush();
      const split = (row: string) =>
        row
          .replace(/^\s*\|/, "")
          .replace(/\|\s*$/, "")
          .split("|")
          .map((cell) => cell.trim());
      const rows: string[][] = [split(line)];
      i += 2;
      while (i < lines.length && (lines[i] ?? "").includes("|")) {
        rows.push(split(lines[i] ?? ""));
        i += 1;
      }
      const [head, ...body] = rows;
      output.push(
        `<table><thead><tr>${(head ?? []).map((cell) => `<th>${inline(cell)}</th>`).join("")}</tr></thead>` +
          `<tbody>${body
            .map((row) => `<tr>${row.map((cell) => `<td>${inline(cell)}</td>`).join("")}</tr>`)
            .join("")}</tbody></table>`,
      );
      continue;
    }

    paragraph.push(line.trim());
    i += 1;
  }

  flush();
  return output.join("\n");
}
