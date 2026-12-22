import { Fragment, type ReactNode } from "react";

/**
 * Markdown versi mini buat badan artikel. Sengaja dirender jadi elemen
 * React (bukan HTML mentah), jadi isi artikel gak bisa nyelipin script.
 *
 * Yang didukung:
 *   ## Judul / ### Subjudul
 *   - poin  atau  1. poin
 *   > kutipan
 *   **tebal**, *miring*, [teks](https://link)
 *   paragraf dipisah baris kosong
 */
function inline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${keyBase}-${i++}`;
    if (m[2]) out.push(<strong key={k}>{m[2]}</strong>);
    else if (m[3]) out.push(<em key={k}>{m[3]}</em>);
    else if (m[4] && m[5])
      out.push(
        <a key={k} href={m[5]} target="_blank" rel="noopener noreferrer nofollow">
          {m[4]}
        </a>,
      );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function withBreaks(lines: string[], keyBase: string): ReactNode[] {
  return lines.flatMap((l, i) => [
    ...(i > 0 ? [<br key={`${keyBase}-br${i}`} />] : []),
    <Fragment key={`${keyBase}-l${i}`}>{inline(l, `${keyBase}-l${i}`)}</Fragment>,
  ]);
}

export function Markdown({ source }: { source: string }) {
  const blocks = source.replace(/\r\n/g, "\n").split(/\n{2,}/);
  return (
    <>
      {blocks.map((raw, bi) => {
        const block = raw.trim();
        if (!block) return null;
        const lines = block.split("\n");
        const k = `b${bi}`;
        if (/^###\s/.test(block)) return <h3 key={k}>{inline(block.slice(4), k)}</h3>;
        if (/^##\s/.test(block)) return <h2 key={k}>{inline(block.slice(3), k)}</h2>;
        if (/^#\s/.test(block)) return <h2 key={k}>{inline(block.slice(2), k)}</h2>;
        if (lines.every((l) => /^\s*[-*]\s+/.test(l)))
          return (
            <ul key={k}>
              {lines.map((l, i) => (
                <li key={i}>{inline(l.replace(/^\s*[-*]\s+/, ""), `${k}-${i}`)}</li>
              ))}
            </ul>
          );
        if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l)))
          return (
            <ol key={k}>
              {lines.map((l, i) => (
                <li key={i}>{inline(l.replace(/^\s*\d+[.)]\s+/, ""), `${k}-${i}`)}</li>
              ))}
            </ol>
          );
        if (lines.every((l) => /^>\s?/.test(l)))
          return (
            <blockquote key={k}>
              {withBreaks(lines.map((l) => l.replace(/^>\s?/, "")), k)}
            </blockquote>
          );
        return <p key={k}>{withBreaks(lines, k)}</p>;
      })}
    </>
  );
}

/** Teks polos buat deskripsi meta (tanpa tanda markdown). */
export function plainText(source: string, max = 160): string {
  const t = source
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#>*_`-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}
