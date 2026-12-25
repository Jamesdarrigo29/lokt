import { ReactNode } from "react";

/** Inline **bold** and [n] citation markers. Everything else stays plain text. */
function inline(text: string, onCite: (index: number) => void, cited: Set<number>): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\[\d+\])/).map((part, i) => {
    const cite = /^\[(\d+)\]$/.exec(part);
    if (cite) {
      const index = Number(cite[1]);
      if (!cited.has(index)) return part;
      return (
        <button key={i} type="button" className="cite" aria-label={`Show source ${index}`} onClick={() => onCite(index)}>
          {index}
        </button>
      );
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={i}>{inline(part.slice(2, -2), onCite, cited)}</strong>;
    }
    return part;
  });
}

/** Renders the small subset of Markdown the model uses: paragraphs, headings, lists and bold. */
export default function Answer({
  text,
  cited,
  onCite,
}: {
  text: string;
  cited: Set<number>;
  onCite: (index: number) => void;
}) {
  const blocks: ReactNode[] = [];
  let items: ReactNode[] = [];
  let ordered = false;
  let start = 1;

  const flush = () => {
    if (!items.length) return;
    const key = `list-${blocks.length}`;
    blocks.push(
      ordered ? (
        <ol key={key} start={start}>
          {items}
        </ol>
      ) : (
        <ul key={key}>{items}</ul>
      )
    );
    items = [];
  };

  text.split("\n").forEach((line, i) => {
    const item = /^\s*(?:[-*•]|(\d+)[.)])\s+(.*)$/.exec(line);
    if (item) {
      const isOrdered = item[1] !== undefined;
      if (items.length && isOrdered !== ordered) flush();
      if (!items.length) {
        ordered = isOrdered;
        start = isOrdered ? Number(item[1]) : 1;
      }
      items.push(<li key={i}>{inline(item[2], onCite, cited)}</li>);
      return;
    }
    if (!line.trim()) return;

    flush();
    const heading = /^#{1,6}\s+(.*)$/.exec(line);
    blocks.push(
      <p key={i}>
        {heading ? <strong>{inline(heading[1], onCite, cited)}</strong> : inline(line, onCite, cited)}
      </p>
    );
  });
  flush();

  return <>{blocks}</>;
}
