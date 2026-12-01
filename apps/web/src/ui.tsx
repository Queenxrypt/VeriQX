// Small shared status components. Status is shown by text and a symbol, not color alone.

export type Tone = "ok" | "warn" | "bad" | "info";

const box: React.CSSProperties = { border: "1px solid #ccc", borderRadius: 6, padding: "0.75rem 1rem", marginTop: "0.75rem" };

export function Status({ tone, label, children }: { tone: Tone; label: string; children?: React.ReactNode }): JSX.Element {
  const color = { ok: "#1b5e20", warn: "#8a5a00", bad: "#b00020", info: "#333" }[tone];
  const mark = { ok: "✓", warn: "!", bad: "✕", info: "i" }[tone];
  return (
    <div style={{ ...box, borderColor: color }} role="status">
      <strong style={{ color }}>
        <span aria-hidden="true">[{mark}]</span> {label}
      </strong>
      {children && <div style={{ marginTop: "0.35rem" }}>{children}</div>}
    </div>
  );
}

export function Technical({ text }: { text: string }): JSX.Element {
  return (
    <details style={{ marginTop: "0.35rem" }}>
      <summary>Technical detail</summary>
      <code style={{ wordBreak: "break-all", whiteSpace: "pre-wrap", display: "block" }}>{text}</code>
    </details>
  );
}
