// Shared UI primitives. Status is always shown by an icon and a text label, never colour alone.
import { useState } from "react";

import { Icon, type IconName } from "./brand/Icon.js";

/** ok: passed · warn: not checked / needs attention · bad: failed · info: neutral · progress: in progress */
export type Tone = "ok" | "warn" | "bad" | "info" | "progress";

const MARK: Record<Tone, IconName | null> = { ok: "check", warn: "alert", bad: "x", info: "info", progress: null };

function Mark({ tone, size }: { tone: Tone; size: number }): JSX.Element {
  const icon = MARK[tone];
  return icon ? <Icon name={icon} size={size} /> : <span className="spinner" style={{ width: size - 2, height: size - 2 }} aria-hidden="true" />;
}

export function Status({ tone, label, children }: { tone: Tone; label: string; children?: React.ReactNode }): JSX.Element {
  return (
    <div className={`status tone-${tone}`} role="status">
      <span className="status-mark" aria-hidden="true">
        <Mark tone={tone} size={16} />
      </span>
      <strong className="status-label">{label}</strong>
      {children && <div className="status-body">{children}</div>}
    </div>
  );
}

/** Short status pill: icon + label. "loading" is shown as in progress. */
export function Badge({ tone, children }: { tone: Tone | "loading"; children: React.ReactNode }): JSX.Element {
  const t: Tone = tone === "loading" ? "progress" : tone;
  return (
    <span className={`badge tone-${t}`}>
      <Mark tone={t} size={13} />
      {children}
    </span>
  );
}

/** Raw technical detail for developers, collapsed by default. */
export function Technical({ text, label = "Technical detail" }: { text: string; label?: string }): JSX.Element {
  return (
    <details className="tech">
      <summary>{label}</summary>
      <pre>{text}</pre>
    </details>
  );
}

/** Copies a value (address, hash). Falls back silently if the clipboard is unavailable. */
export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }): JSX.Element {
  const [done, setDone] = useState(false);
  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch {
      setDone(false);
    }
  }
  return (
    <button type="button" className="copy-btn" onClick={() => void copy()} aria-label={`${label} to clipboard`}>
      <Icon name={done ? "check" : "copy"} size={13} />
      {done ? "Copied" : label}
    </button>
  );
}

/** qor1abcd…wxyz for compact displays. The full value is always available next to it. */
export function shorten(value: string, head = 10, tail = 6): string {
  return value.length > head + tail + 1 ? `${value.slice(0, head)}…${value.slice(-tail)}` : value;
}
