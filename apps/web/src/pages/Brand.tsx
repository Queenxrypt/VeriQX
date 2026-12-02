import { useEffect } from "react";

import { Icon, type IconName } from "../brand/Icon.js";
import { AppIcon, LogoPrimary, LogoStacked, LogoSymbol } from "../brand/Logo.js";
import { Badge, Status } from "../ui.js";

const COLOURS = [
  { group: "Neutrals", items: [
    { name: "Background", token: "--c-bg", hex: "#FAF9F7" },
    { name: "Surface", token: "--c-surface", hex: "#FFFFFF" },
    { name: "Surface 2", token: "--c-surface-2", hex: "#F4F2EF" },
    { name: "Border", token: "--c-line", hex: "#E6E3DE" },
    { name: "Text", token: "--c-text", hex: "#16151A" },
    { name: "Muted text", token: "--c-muted", hex: "#6C6975" },
    { name: "Dark surface", token: "--c-dark", hex: "#15141A" },
  ] },
  { group: "Violet (used selectively)", items: [
    { name: "Violet", token: "--c-violet", hex: "#5428A8" },
    { name: "Violet hover", token: "--c-violet-hover", hex: "#43208A" },
    { name: "Violet tint", token: "--c-violet-tint", hex: "#EFEAF8" },
    { name: "Violet wash", token: "--c-violet-wash", hex: "#F6F3FB" },
    { name: "Violet on dark", token: "--c-violet-on-dark", hex: "#B9A3F0" },
  ] },
  { group: "Status", items: [
    { name: "Verified", token: "--c-ok", hex: "#1C7C4A" },
    { name: "Attention", token: "--c-warn", hex: "#8F5400" },
    { name: "Failed", token: "--c-bad", hex: "#B3362C" },
    { name: "Neutral", token: "--c-neutral", hex: "#5D5A66" },
  ] },
];

const ASSETS = [
  ["veriqx-logo.svg", "Primary"],
  ["veriqx-logo-mono.svg", "Primary, monochrome"],
  ["veriqx-logo-reversed.svg", "Primary, reversed"],
  ["veriqx-logo-stacked.svg", "Stacked"],
  ["veriqx-logo-stacked-reversed.svg", "Stacked, reversed"],
  ["veriqx-symbol.svg", "Symbol"],
  ["veriqx-symbol-mono.svg", "Symbol, monochrome"],
  ["veriqx-symbol-reversed.svg", "Symbol, reversed"],
  ["veriqx-app-icon.svg", "App icon / favicon"],
];

const ICONS: IconName[] = ["wallet", "network", "coin", "key", "shield", "send", "activity", "grid", "tool", "layers", "refresh", "external", "copy", "lock", "check", "x", "alert", "info", "github", "book"];

export function Brand(): JSX.Element {
  useEffect(() => {
    document.title = "VeriQX · Brand";
  }, []);

  return (
    <div className="lp brand-page">
      <header className="lp-nav">
        <div className="lp-nav-inner">
          <a href="#/" className="lp-nav-brand" aria-label="VeriQX home">
            <LogoPrimary />
          </a>
          <div className="lp-nav-cta">
            <a className="btn btn-primary btn-sm" href="#/app">
              Open workspace <Icon name="arrow" size={16} className="btn-arrow" />
            </a>
          </div>
        </div>
      </header>

      <main className="brand-main">
        <span className="kicker">Brand</span>
        <h1 className="h2 brand-h1">The VeriQX identity</h1>
        <p className="lead brand-lead">
          Two crossing strokes stand for the classical and post-quantum signatures. Where they cross, the mark opens into a
          diamond, and the verified block sits inside it.
        </p>

        <h2 className="brand-h2">Logo</h2>
        <div className="brand-grid">
          <figure className="brand-tile is-wide">
            <LogoPrimary className="brand-xl" />
            <figcaption>Primary</figcaption>
          </figure>
          <figure className="brand-tile is-dark on-dark">
            <LogoPrimary tone="reversed" className="brand-lg" />
            <figcaption>Reversed</figcaption>
          </figure>
          <figure className="brand-tile">
            <LogoStacked className="brand-lg" />
            <figcaption>Stacked</figcaption>
          </figure>
          <figure className="brand-tile is-dark on-dark">
            <LogoStacked tone="reversed" className="brand-lg" />
            <figcaption>Stacked, reversed</figcaption>
          </figure>
          <figure className="brand-tile">
            <LogoPrimary tone="mono" className="brand-lg" />
            <figcaption>Monochrome</figcaption>
          </figure>
          <figure className="brand-tile is-violet">
            <span style={{ color: "#fff" }}>
              <LogoPrimary tone="mono" className="brand-lg" />
            </span>
            <figcaption>Monochrome on violet</figcaption>
          </figure>
          <figure className="brand-tile">
            <div className="brand-row">
              <LogoSymbol size={88} />
              <LogoSymbol size={88} tone="mono" />
            </div>
            <figcaption>Symbol</figcaption>
          </figure>
          <figure className="brand-tile is-dark on-dark">
            <div className="brand-row">
              <LogoSymbol size={88} tone="reversed" />
            </div>
            <figcaption>Symbol, reversed</figcaption>
          </figure>
          <figure className="brand-tile">
            <div className="brand-row brand-row-end">
              <AppIcon size={88} />
              <AppIcon size={48} />
              <AppIcon size={32} />
              <AppIcon size={16} />
              <LogoSymbol size={16} />
            </div>
            <figcaption>App icon and favicon at 88, 48, 32 and 16 px; bare symbol at 16 px</figcaption>
          </figure>
        </div>

        <h3 className="brand-h3">SVG files</h3>
        <p className="brand-note">Font-independent (the wordmark is outlined) and ready for the README, slides and social images.</p>
        <ul className="brand-assets">
          {ASSETS.map(([file, label]) => (
            <li key={file} className={file.includes("reversed") || file.includes("app-icon") ? "is-dark" : ""}>
              <img src={`/brand/${file}`} alt={`VeriQX ${label}`} loading="lazy" />
              <a className="link" href={`/brand/${file}`} target="_blank" rel="noreferrer">
                {label}
              </a>
            </li>
          ))}
        </ul>

        <h2 className="brand-h2">Colour</h2>
        {COLOURS.map((g) => (
          <div key={g.group} className="brand-colour-group">
            <h3 className="brand-h3">{g.group}</h3>
            <ul className="brand-colours">
              {g.items.map((c) => (
                <li key={c.token}>
                  <span className="brand-swatch" style={{ background: c.hex }} />
                  <strong>{c.name}</strong>
                  <span className="mono">{c.hex}</span>
                  <span className="mono brand-token">var({c.token})</span>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <h2 className="brand-h2">Typography</h2>
        <div className="brand-type">
          <p className="h-display">Inter Tight</p>
          <p className="h2">Headings at 680, tight tracking</p>
          <p className="lead">Body and interface text in Inter Tight, at a comfortable 1.6 line height.</p>
          <p className="mono">Geist Mono · qor1… · 23D5E2102F37… · pqc_hybrid_verify</p>
        </div>

        <h2 className="brand-h2">Components</h2>
        <div className="brand-row brand-wrap">
          <button className="btn btn-primary">Primary</button>
          <button className="btn">Secondary</button>
          <button className="btn btn-dark">Dark</button>
          <button className="btn btn-ghost">Ghost</button>
          <button className="btn btn-primary" disabled>
            Disabled
          </button>
          <button className="btn btn-primary">
            <span className="spinner" aria-hidden="true" /> Loading
          </button>
        </div>
        <div className="brand-row brand-wrap" style={{ marginTop: "var(--s-4)" }}>
          <Badge tone="ok">Verified</Badge>
          <Badge tone="progress">In progress</Badge>
          <Badge tone="warn">Not checked</Badge>
          <Badge tone="bad">Failed</Badge>
          <Badge tone="info">Not connected</Badge>
        </div>
        <div className="brand-status">
          <p className="brand-note">Component samples, not results.</p>
          <Status tone="ok" label="Passing check">An icon, a label and a green edge.</Status>
          <Status tone="progress" label="In progress">A restrained violet spinner.</Status>
          <Status tone="warn" label="Could not be checked">Unknown is never shown as a pass or a fail.</Status>
          <Status tone="bad" label="Failing check">Always explains what to do next.</Status>
        </div>

        <h2 className="brand-h2">Icons</h2>
        <ul className="brand-icons">
          {ICONS.map((n) => (
            <li key={n}>
              <Icon name={n} size={22} />
              <span className="mono">{n}</span>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
