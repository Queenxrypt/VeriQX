import { useEffect, useRef, useState } from "react";

import { Icon, type IconName } from "../brand/Icon.js";
import { LogoPrimary } from "../brand/Logo.js";
import { BalanceStatus, FAUCET_URL, PqcStatus, balanceSummary, knownBalanceUqor, pqcSummary, useReadiness } from "../readiness.js";
import { StarterTools } from "../StarterTools.js";
import { TestTransaction } from "../TestTransaction.js";
import { TxLookup } from "../TxLookup.js";
import { Badge, CopyButton, Status, shorten, type Tone } from "../ui.js";
import { NetworkStatus, WalletNotices, networkSummary, useWallet, type WalletApi } from "../wallet.js";

const GITHUB_URL = "https://github.com/Queenxrypt/VeriQX";

const SECTIONS: ReadonlyArray<{ id: SectionId; label: string; short: string; icon: IconName }> = [
  { id: "overview", label: "Overview", short: "Overview", icon: "grid" },
  { id: "diagnostics", label: "Wallet diagnostics", short: "Diagnostics", icon: "activity" },
  { id: "verification", label: "Transaction verification", short: "Verification", icon: "shield" },
  { id: "tools", label: "Developer tools", short: "Tools", icon: "tool" },
];

type SectionId = "overview" | "diagnostics" | "verification" | "tools";

/** Scroll to a workspace section without touching the URL hash (the hash is the router). */
function goTo(id: SectionId): void {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  document.getElementById(`${id}-title`)?.focus({ preventScroll: true });
}

function useActiveSection(): SectionId {
  const [active, setActive] = useState<SectionId>("overview");
  useEffect(() => {
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter((x): x is HTMLElement => !!x);
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id as SectionId);
      },
      { rootMargin: "-25% 0px -60% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return active;
}

function ConnectButton({ w, size = "" }: { w: WalletApi; size?: string }): JSX.Element {
  const connecting = w.wallet.kind === "connecting";
  return (
    <button className={`btn btn-primary ${size}`} onClick={() => void w.connect()} disabled={connecting}>
      {connecting ? (
        <>
          <span className="spinner" aria-hidden="true" /> Waiting for QoreX…
        </>
      ) : (
        <>
          <Icon name="wallet" size={18} /> Connect QoreX
        </>
      )}
    </button>
  );
}

function Tile({
  icon,
  label,
  value,
  badge,
  foot,
}: {
  icon: IconName;
  label: string;
  value: React.ReactNode;
  badge: { tone: Tone | "loading"; text: string };
  foot?: React.ReactNode;
}): JSX.Element {
  return (
    <article className="tile">
      <header className="tile-head">
        <span className="tile-icon" aria-hidden="true">
          <Icon name={icon} size={18} />
        </span>
        <span className="tile-label">{label}</span>
        <Badge tone={badge.tone}>{badge.text}</Badge>
      </header>
      <div className="tile-value">{value}</div>
      {foot && <div className="tile-foot">{foot}</div>}
    </article>
  );
}

function SectionHead({ id, title, intro, action }: { id: SectionId; title: string; intro?: string; action?: React.ReactNode }): JSX.Element {
  return (
    <header className="ws-section-head">
      <div>
        <h2 id={`${id}-title`} tabIndex={-1} className="ws-section-title">
          {title}
        </h2>
        {intro && <p className="ws-section-intro">{intro}</p>}
      </div>
      {action && <div className="ws-section-action">{action}</div>}
    </header>
  );
}

function NotConnected({ w, what }: { w: WalletApi; what: string }): JSX.Element {
  return (
    <div className="empty">
      <span className="empty-icon" aria-hidden="true">
        <Icon name="lock" size={20} />
      </span>
      <p>Connect QoreX to {what}.</p>
      <ConnectButton w={w} size="btn-sm" />
    </div>
  );
}

function Check({ n, title, what, children }: { n: string; title: string; what: string; children: React.ReactNode }): JSX.Element {
  return (
    <li className="check">
      <div className="check-meta">
        <span className="check-n mono">{n}</span>
        <div>
          <h3 className="check-title">{title}</h3>
          <p className="check-what">{what}</p>
        </div>
      </div>
      <div className="check-result">{children}</div>
    </li>
  );
}

export function Workspace(): JSX.Element {
  useEffect(() => {
    document.title = "VeriQX · Workspace";
  }, []);

  const w = useWallet();
  const r = useReadiness(w.address);
  const active = useActiveSection();
  const mainRef = useRef<HTMLElement>(null);

  const connected = w.wallet.kind === "connected";
  const idle = { tone: "info" as const, text: "Not connected" };
  const dash = <span className="tile-empty" aria-label="No value yet">—</span>;
  const net = networkSummary(w.network, connected);
  const bal = connected ? balanceSummary(r.balance) : idle;
  const pqc = connected ? pqcSummary(r.pqc) : idle;
  const onTestnet = w.network?.kind === "testnet";

  return (
    <div className="ws">
      <a href="#ws-main" className="skip-link" onClick={(e) => (e.preventDefault(), mainRef.current?.focus())}>
        Skip to content
      </a>

      {/* Sidebar (desktop) */}
      <aside className="ws-side on-dark" aria-label="Workspace">
        <a href="#/" className="ws-side-brand" aria-label="VeriQX home">
          <LogoPrimary tone="reversed" />
        </a>
        <nav aria-label="Workspace sections" className="ws-side-nav">
          <ul>
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  className={`ws-side-link${active === s.id ? " is-active" : ""}`}
                  aria-current={active === s.id ? "true" : undefined}
                  onClick={() => goTo(s.id)}
                >
                  <Icon name={s.icon} size={18} /> {s.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ws-side-foot">
          <div className="net-card">
            <span className={`net-dot${onTestnet ? " is-live" : ""}`} aria-hidden="true" />
            <div>
              <p className="net-name">QoreChain</p>
              <p className="net-sub">Diana testnet · {onTestnet ? "detected in QoreX" : connected ? "not detected" : "expected network"}</p>
            </div>
          </div>
          <a className="ws-side-small" href="#/">
            <Icon name="arrow" size={14} className="flip" /> Back to site
          </a>
          <a className="ws-side-small" href={GITHUB_URL} target="_blank" rel="noreferrer">
            <Icon name="github" size={14} /> Source on GitHub
          </a>
        </div>
      </aside>

      <div className="ws-content">
        {/* Header: wallet state, always visible */}
        <header className="ws-header">
          <a href="#/" className="ws-header-brand" aria-label="VeriQX home">
            <LogoPrimary />
          </a>
          <div className="ws-header-title">
            <Badge tone={net.tone}>{connected ? net.text : "QoreChain Diana testnet"}</Badge>
          </div>
          <div className="ws-header-wallet">
            {connected && w.address ? (
              <>
                <span className="addr-chip" title={w.address}>
                  <span className="net-dot is-live" aria-hidden="true" />
                  <span className="mono">{shorten(w.address, 7, 4)}</span>
                </span>
                <button className="btn btn-sm" onClick={w.disconnect}>
                  Disconnect
                </button>
              </>
            ) : (
              <ConnectButton w={w} size="btn-sm" />
            )}
          </div>
        </header>

        {/* Section tabs (mobile and tablet) */}
        <nav className="ws-tabs" aria-label="Workspace sections">
          <ul>
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  className={`ws-tab${active === s.id ? " is-active" : ""}`}
                  aria-current={active === s.id ? "true" : undefined}
                  onClick={() => goTo(s.id)}
                >
                  {s.short}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <main id="ws-main" ref={mainRef} tabIndex={-1} className="ws-main">
          <div className="ws-intro">
            <h1 className="ws-title">Workspace</h1>
            <p className="ws-sub">Connect QoreX, check readiness and verify a hybrid-signed transaction on QoreChain Diana testnet.</p>
          </div>

          {/* Overview */}
          <section id="overview" className="ws-section" aria-labelledby="overview-title">
            <SectionHead id="overview" title="Overview" />

            {!connected && (
              <div className="connect-card">
                <span className="connect-icon" aria-hidden="true">
                  <Icon name="wallet" size={22} />
                </span>
                <div className="connect-body">
                  <h3 className="connect-title">Connect your QoreX wallet</h3>
                  <p className="connect-copy">
                    VeriQX reads your address and selected network from QoreX, then checks your balance and post-quantum key
                    on QoreChain. QoreX shares your public address and public key, never your private key. Use a throwaway testnet
                    wallet.
                  </p>
                  <WalletNotices wallet={w.wallet} installed={w.installed} />
                </div>
                <div className="connect-actions">
                  <ConnectButton w={w} />
                </div>
              </div>
            )}

            <div className="tiles">
              <Tile
                icon="wallet"
                label="Wallet"
                value={connected && w.address ? <span className="mono tile-mono">{shorten(w.address, 9, 5)}</span> : dash}
                badge={connected ? { tone: "ok", text: "Connected" } : w.wallet.kind === "connecting" ? { tone: "loading", text: "Connecting" } : idle}
                foot={
                  connected && w.address ? (
                    <CopyButton value={w.address} label="Copy address" />
                  ) : (
                    "QoreX native provider"
                  )
                }
              />
              <Tile
                icon="network"
                label="Network"
                value={onTestnet ? "Diana testnet" : connected ? (w.network ? net.text : "Checking…") : dash}
                badge={connected ? net : idle}
                foot={w.network && w.network.kind !== "unavailable" ? <span className="mono">EVM chain id {w.network.evmChainId}</span> : <span>Expects chain id 9800</span>}
              />
              <Tile
                icon="coin"
                label="QOR balance"
                value={
                  connected && r.balance?.kind === "ok" ? (
                    <>
                      {r.balance.qor}
                      <span className="tile-unit"> QOR</span>
                    </>
                  ) : connected && !r.balance ? (
                    "Checking…"
                  ) : connected ? (
                    "Not checked"
                  ) : (
                    dash
                  )
                }
                badge={bal}
                foot={connected && r.balance?.kind === "ok" ? <span className="mono">{r.balance.uqor} uqor</span> : "Testnet QOR has no value"}
              />
              <Tile
                icon="key"
                label="PQ key"
                value={
                  connected && r.pqc ? (
                    r.pqc.kind === "registered" ? "Registered" : r.pqc.kind === "not-registered" ? "Not registered" : "Not checked"
                  ) : connected ? (
                    "Checking…"
                  ) : (
                    dash
                  )
                }
                badge={pqc}
                foot={r.pqc?.kind === "registered" ? <span className="mono">{r.pqc.algorithmName} · {r.pqc.publicKeyBytes} bytes</span> : "ML-DSA-87 (FIPS 204)"}
              />
            </div>
          </section>

          {/* Diagnostics */}
          <section id="diagnostics" className="ws-section" aria-labelledby="diagnostics-title">
            <SectionHead
              id="diagnostics"
              title="Wallet diagnostics"
              intro="Each check reads from QoreX or QoreChain directly. A check that could not run is shown as not checked, never as a pass or a fail."
              action={
                connected ? (
                  <div className="ws-actions">
                    <button className="btn btn-sm" onClick={r.rerun} disabled={r.busy}>
                      {r.busy ? <span className="spinner" aria-hidden="true" /> : <Icon name="refresh" size={16} />}
                      {r.busy ? "Checking…" : "Re-run checks"}
                    </button>
                    <button className="btn btn-sm btn-ghost" onClick={() => void w.refreshNetwork()}>
                      <Icon name="network" size={16} /> Re-check network
                    </button>
                  </div>
                ) : undefined
              }
            />
            {!connected ? (
              <NotConnected w={w} what="run the readiness checks" />
            ) : (
              <ol className="checks">
                <Check n="01" title="Wallet connection" what="The address QoreX shares with this site.">
                  {w.wallet.kind === "connected" && (
                    <Status tone="ok" label="Connected to QoreX">
                      Address: <code className="break">{w.wallet.address}</code> <CopyButton value={w.wallet.address} />
                      <br />
                      Key type reported by QoreX: <code>{w.wallet.algo}</code>
                      <span className="check-hint">
                        Switched accounts in QoreX? Disconnect and connect again. QoreX does not tell sites when the
                        account changes, so VeriQX keeps using the address shown here.
                      </span>
                    </Status>
                  )}
                </Check>
                <Check n="02" title="Network" what="The network selected in QoreX. VeriQX needs Diana testnet (EVM chain id 9800).">
                  <NetworkStatus network={w.network} />
                </Check>
                <Check n="03" title="Testnet balance" what="Your native uqor balance, read from QoreChain. Used to pay the test fee.">
                  <BalanceStatus check={r.balance} />
                </Check>
                <Check n="04" title="Post-quantum key" what="Whether QoreChain has an ML-DSA-87 public key on record for your address.">
                  <PqcStatus check={r.pqc} />
                </Check>
              </ol>
            )}
          </section>

          {/* Verification */}
          <section id="verification" className="ws-section" aria-labelledby="verification-title">
            <SectionHead
              id="verification"
              title="Transaction verification"
              intro={'"Verified" is shown only when QoreChain returns the transaction with code 0 and a pqc_hybrid_verify event whose status is exactly "verified" for your address.'}
            />
            {!connected || !w.address ? (
              <NotConnected w={w} what="send and verify a test transaction" />
            ) : (
              <TestTransaction address={w.address} networkOk={onTestnet} balanceUqor={knownBalanceUqor(r.balance)} />
            )}
            <TxLookup address={connected && w.address ? w.address : null} />
          </section>

          {/* Developer tools (the original starter tools) */}
          <section id="tools" className="ws-section" aria-labelledby="tools-title">
            <SectionHead id="tools" title="Developer tools" intro="Read-only helpers from the QoreChain starter this app is built on." />
            <StarterTools />
          </section>

          <footer className="ws-foot">
            <span>VeriQX · QoreChain Diana testnet only · MIT</span>
            <a className="link" href={FAUCET_URL} target="_blank" rel="noreferrer">
              Testnet faucet
            </a>
            <a className="link" href="#/">
              About VeriQX
            </a>
          </footer>
        </main>
      </div>
    </div>
  );
}
