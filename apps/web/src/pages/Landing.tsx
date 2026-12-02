import { useEffect, useState } from "react";

import { Icon, type IconName } from "../brand/Icon.js";
import { LogoPrimary, LogoSymbol } from "../brand/Logo.js";

const GITHUB_URL = "https://github.com/Queenxrypt/VeriQX";
const STARTER_URL = "https://www.npmjs.com/package/create-qorechain-dapp";
const DOCS_URL = "https://docs.qorechain.io/build-before-qday/overview/";
const FAUCET_URL = "https://dashboard.qorechain.io/faucet";
const EXPLORER_URL = "https://explore.qore.network";

// A real transaction sent from VeriQX during development and independently read back
// from qorechain-diana: code 0, pqc_hybrid_verify status "verified".
const REFERENCE_TX = "23D5E2102F376DC0D9FA03DCA15F8823E7D8F1C81FD83D85F1691A0F02CDA1AA";

const NAV = [
  { href: "#product", label: "Product" },
  { href: "#how", label: "How it works" },
  { href: "#developers", label: "Developers" },
  { href: "#resources", label: "Resources" },
];

const FEATURES: Array<{ icon: IconName; title: string; copy: string; wide?: boolean }> = [
  { icon: "wallet", title: "Wallet readiness", copy: "Connect QoreX through its own approval flow and see the exact address it shares.", wide: true },
  { icon: "network", title: "Network and balance", copy: "Confirms QoreX is on Diana testnet (chain id 9800) and reads your native QOR balance." },
  { icon: "key", title: "PQ key registration", copy: "Looks up the ML-DSA-87 public key QoreChain has on record for your address." },
  { icon: "send", title: "Hybrid transaction", copy: "A tiny self-transfer you approve in QoreX, signed with secp256k1 and ML-DSA-87." },
  { icon: "shield", title: "On-chain verification", copy: "Reads back the transaction you just sent, or any hash you paste, and reports QoreChain's own pqc_hybrid_verify verdict." },
];

const STEPS = [
  { title: "Connect QoreX", copy: "Approve the connection in QoreX. It shares your public address, public key and key type. Never your private key." },
  { title: "Check wallet readiness", copy: "VeriQX confirms the selected network and reads your QOR balance from QoreChain." },
  {
    title: "Confirm PQ key registration",
    copy: "It looks up your ML-DSA-87 key. If there is none yet, QoreX registers it on your first send, in a separate transaction signed with the classical key only.",
  },
  { title: "Approve a hybrid-signed transaction", copy: "You approve 0.001 QOR to yourself. QoreX signs it with secp256k1 and ML-DSA-87 and broadcasts it." },
  { title: "Read it back from QoreChain", copy: "VeriQX fetches the transaction by its hash from the QoreChain REST API until it is found." },
  { title: "Review the verification result", copy: "You see the chain's verdict and the evidence behind it, or exactly why it could not be confirmed." },
];

const AUDIENCE: Array<{ icon: IconName; title: string; copy: string }> = [
  { icon: "code", title: "QoreChain developers", copy: "Rule out wallet, network and key problems before you debug your own dApp." },
  { icon: "layers", title: "Web3 and DApp builders", copy: "See what a hybrid-signed transaction looks like on chain, field by field." },
  { icon: "key", title: "Post-quantum explorers", copy: "Watch ML-DSA-87 (FIPS 204) work alongside secp256k1 in a real transaction." },
  { icon: "users", title: "Teams testing hybrid flows", copy: "Reproduce a known-good hybrid transaction and compare it with your own." },
];

const RULE = [
  "QoreChain returns the transaction for its hash",
  "It executed successfully (code 0)",
  "A pqc_hybrid_verify event is recorded",
  'Its status is exactly "verified", for your address',
];

/** Illustrative miniature of the real workspace. No real or invented wallet data. */
function WorkspacePreview(): JSX.Element {
  const nav: Array<{ icon: IconName; label: string; active?: boolean }> = [
    { icon: "grid", label: "Overview", active: true },
    { icon: "activity", label: "Diagnostics" },
    { icon: "shield", label: "Verification" },
    { icon: "tool", label: "Developer tools" },
  ];
  return (
    <figure className="preview" aria-label="Illustrative preview of the VeriQX workspace">
      <div className="preview-frame">
        <div className="preview-side on-dark">
          <LogoPrimary tone="reversed" className="preview-logo" />
          <ul>
            {nav.map((n) => (
              <li key={n.label} className={n.active ? "is-active" : ""}>
                <Icon name={n.icon} size={14} /> {n.label}
              </li>
            ))}
          </ul>
          <div className="preview-net">
            <span className="net-dot is-live" aria-hidden="true" />
            <span>
              QoreChain
              <br />
              <small>Diana testnet</small>
            </span>
          </div>
        </div>
        <div className="preview-main">
          <div className="preview-head">
            <div>
              <p className="preview-title">Workspace</p>
              <p className="preview-sub">Connect QoreX and run verifications on QoreChain.</p>
            </div>
            <div className="preview-wallet">
              <span className="badge tone-ok">
                <Icon name="check" size={12} /> Connected
              </span>
              <span className="preview-chip mono">qor1…</span>
            </div>
          </div>
          <div className="preview-tiles">
            <div className="preview-tile">
              <span>
                <small>Network</small>Diana testnet
              </span>
            </div>
            <div className="preview-tile">
              <span>
                <small>Balance</small>Read live
              </span>
            </div>
            <div className="preview-tile">
              <span>
                <small>PQ key</small>
                <span className="preview-ok">
                  <Icon name="check" size={12} /> Registered
                </span>
              </span>
            </div>
          </div>
          <div className="preview-card">
            <p className="preview-card-title">Transaction verification</p>
            <ol className="preview-steps">
              <li className="is-done">
                <span>
                  <Icon name="check" size={11} />
                </span>
                Approve
              </li>
              <li className="is-done">
                <span>
                  <Icon name="check" size={11} />
                </span>
                Hash
              </li>
              <li className="is-active">
                <span>3</span>
                Read back
              </li>
              <li>
                <span>4</span>
                Verdict
              </li>
            </ol>
          </div>
        </div>
      </div>
      <figcaption className="preview-caption">Illustrative preview. In the app, every value is read live from QoreX and QoreChain.</figcaption>
    </figure>
  );
}

function KeyTile(): JSX.Element {
  return (
    <div className="key-tile" aria-hidden="true">
      <span className="key-tile-back" />
      <span className="key-tile-mid" />
      <span className="key-tile-front">
        <LogoSymbol tone="reversed" size={92} />
      </span>
    </div>
  );
}

export function Landing(): JSX.Element {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.title = "VeriQX · Verify hybrid signatures on QoreChain";
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <div className="lp">
      <a href="#lp-main" className="skip-link">
        Skip to content
      </a>

      <header className={`lp-nav${menuOpen ? " is-open" : ""}`}>
        <div className="lp-nav-inner">
          <a href="#/" className="lp-nav-brand" aria-label="VeriQX home">
            <LogoPrimary />
          </a>
          <nav aria-label="Main" className="lp-nav-links">
            {NAV.map((n) => (
              <a key={n.href} href={n.href}>
                {n.label}
              </a>
            ))}
          </nav>
          <div className="lp-nav-cta">
            <a className="btn btn-primary btn-sm lp-nav-open" href="#/app">
              Open workspace <Icon name="arrow" size={16} className="btn-arrow" />
            </a>
            <button
              type="button"
              className="lp-menu-btn"
              aria-expanded={menuOpen}
              aria-controls="lp-menu"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              onClick={() => setMenuOpen((o) => !o)}
            >
              <Icon name={menuOpen ? "x" : "menu"} size={22} />
            </button>
          </div>
        </div>
        <div id="lp-menu" className="lp-menu" hidden={!menuOpen}>
          {NAV.map((n) => (
            <a key={n.href} href={n.href} onClick={() => setMenuOpen(false)}>
              {n.label}
            </a>
          ))}
          <a className="btn btn-primary" href="#/app" onClick={() => setMenuOpen(false)}>
            Open workspace <Icon name="arrow" size={16} />
          </a>
        </div>
      </header>

      <main id="lp-main">
        {/* Hero */}
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <span className="pill">
              <LogoSymbol size={16} />
              Built for QoreChain · Diana testnet
            </span>
            <h1 id="hero-title" className="h-display hero-title">
              Verify hybrid signatures on <span className="hero-accent">QoreChain.</span>
            </h1>
            <p className="lead hero-lead">
              A developer workspace for QoreChain. Connect QoreX, run readiness checks and send a hybrid-signed test
              transaction, then see what QoreChain actually recorded.
            </p>
            <div className="hero-actions">
              <a className="btn btn-primary btn-lg" href="#/app">
                Open workspace <Icon name="arrow" size={18} className="btn-arrow" />
              </a>
              <a className="btn btn-lg" href="#how">
                How it works
              </a>
            </div>
            <ul className="hero-points">
              <li>
                <Icon name="layers" size={20} />
                <span>
                  <strong>Hybrid signing</strong>secp256k1 + ML‑DSA‑87
                </span>
              </li>
              <li>
                <Icon name="shield" size={20} />
                <span>
                  <strong>On-chain evidence</strong>Read from QoreChain
                </span>
              </li>
              <li>
                <Icon name="lock" size={20} />
                <span>
                  <strong>No secrets</strong>Never asks for keys
                </span>
              </li>
            </ul>
          </div>
          <div className="hero-visual">
            <span className="hero-shape" aria-hidden="true" />
            <WorkspacePreview />
          </div>
        </section>

        {/* Product */}
        <section id="product" className="lp-section" aria-labelledby="product-title">
          <div className="section-head">
            <span className="kicker">Product</span>
            <h2 id="product-title" className="h2">
              What VeriQX does
            </h2>
            <p className="lead">Five checks in the order you need them, each read from QoreX or QoreChain directly.</p>
          </div>
          <ul className="bento">
            {FEATURES.map((f) => (
              <li key={f.title} className={`bento-card${f.wide ? " is-wide" : ""}`}>
                <span className="feature-icon" aria-hidden="true">
                  <Icon name={f.icon} size={20} />
                </span>
                <h3 className="h3">{f.title}</h3>
                <p>{f.copy}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* How it works */}
        <section id="how" className="lp-band" aria-labelledby="how-title">
          <div className="lp-band-inner how">
            <div className="how-intro">
              <span className="kicker">How it works</span>
              <h2 id="how-title" className="h2">
                From first connection to a verified result
              </h2>
              <p className="lead">
                On first use, QoreX registers your post-quantum key in a separate, classical-only transaction. After that,
                your transactions are signed with both secp256k1 and ML-DSA-87, and QoreChain records whether it verified
                them.
              </p>
              <KeyTile />
            </div>
            <ol className="timeline">
              {STEPS.map((s, i) => (
                <li key={s.title} className="timeline-step">
                  <span className="timeline-n">{i + 1}</span>
                  <div>
                    <h3 className="timeline-title">{s.title}</h3>
                    <p>{s.copy}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Developers */}
        <section id="developers" className="lp-section" aria-labelledby="dev-title">
          <div className="section-head">
            <span className="kicker">Developers</span>
            <h2 id="dev-title" className="h2">
              Who it's for
            </h2>
            <p className="lead">Built for people building on QoreChain, and anyone who wants to see post-quantum signatures in practice.</p>
          </div>
          <ul className="audience">
            {AUDIENCE.map((a) => (
              <li key={a.title} className="audience-card">
                <span className="feature-icon" aria-hidden="true">
                  <Icon name={a.icon} size={20} />
                </span>
                <h3 className="h3">{a.title}</h3>
                <p>{a.copy}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Hybrid verification */}
        <section id="verification" className="lp-dark on-dark" aria-labelledby="verify-title">
          <div className="lp-band-inner verify">
            <div className="verify-intro">
              <span className="kicker">Hybrid verification</span>
              <h2 id="verify-title" className="h2">
                Proof comes from the chain, not the wallet
              </h2>
              <p className="lead">
                A connected wallet, a broadcast transaction or a registered key does not prove a hybrid signature was
                verified. QoreChain's transaction record does. VeriQX reads it and reports it as it is.
              </p>
            </div>

            <div className="verify-stages">
              <article className="stage">
                <span className="stage-tag">First use only</span>
                <h3 className="stage-title">Key registration</h3>
                <p>
                  QoreX registers your ML-DSA-87 public key with <code>MsgRegisterPQCKeyV2</code>, signed with the classical
                  key only. The chain records <code>pqc_key_registered</code>.
                </p>
                <p className="stage-note">
                  <Icon name="info" size={15} className="inline-icon" /> Not proof of hybrid verification.
                </p>
              </article>
              <span className="stage-arrow" aria-hidden="true">
                <Icon name="arrow" size={20} />
              </span>
              <article className="stage stage-hybrid">
                <span className="stage-tag">Every send after that</span>
                <h3 className="stage-title">Hybrid-signed transaction</h3>
                <p>
                  Signed with secp256k1 and ML-DSA-87. QoreChain checks both and records a <code>pqc_hybrid_verify</code>{" "}
                  event with its status.
                </p>
                <p className="stage-note stage-note-ok">
                  <Icon name="check" size={15} className="inline-icon" /> This is what VeriQX verifies.
                </p>
              </article>
            </div>

            <div className="verify-rule">
              <div>
                <h3 className="h3">VeriQX shows "verified" only when all four hold</h3>
                <ol className="rule-list">
                  {RULE.map((r) => (
                    <li key={r}>
                      <Icon name="check" size={16} /> {r}
                    </li>
                  ))}
                </ol>
                <p className="rule-foot">Anything else is reported as itself: pending, failed, event missing, wrong signer or not checked.</p>
              </div>
              <pre className="code" aria-label="The verification rule as code">
                <code>
                  <span className="c-mute">{"// GET /cosmos/tx/v1beta1/txs/{HASH}"}</span>
                  {"\nverified =\n  tx_response.txhash === HASH &&\n  tx_response.code === 0 &&\n  events.some((e) =>\n    e.type === "}
                  <span className="c-str">"pqc_hybrid_verify"</span>
                  {" &&\n    e.status === "}
                  <span className="c-str">"verified"</span>
                  {" &&\n    e.address === "}
                  <span className="c-var">yourAddress</span>
                  {")"}
                </code>
              </pre>
            </div>

            <p className="reference">
              <Icon name="shield" size={16} className="inline-icon" /> Reference run: a test transaction sent from VeriQX
              during development and read back from Diana testnet at block 11,071,997 shows{" "}
              <code>pqc_hybrid_verify</code> <code>verified</code>.{" "}
              <a className="link" href={`${EXPLORER_URL}/tx/${REFERENCE_TX}`} target="_blank" rel="noreferrer">
                Check it on explore.qore.network
              </a>
            </p>
          </div>
        </section>

        {/* Scope and transparency */}
        <section id="scope" className="lp-section" aria-labelledby="scope-title">
          <div className="section-head">
            <span className="kicker">Scope and transparency</span>
            <h2 id="scope-title" className="h2">
              What VeriQX checks, and what it doesn't claim
            </h2>
            <p className="lead">
              Two workflows: send a new hybrid-signed test transaction through QoreX and verify it on QoreChain, or look up an
              existing transaction by its hash and inspect its hybrid verification evidence. Both use the same rule.
            </p>
          </div>
          <div className="scope">
            <div className="scope-col">
              <h3 className="scope-title">
                <span className="scope-mark is-ok" aria-hidden="true">
                  <Icon name="check" size={14} />
                </span>
                It checks
              </h3>
              <ul>
                <li>The address and network QoreX reports to this site</li>
                <li>Your native QOR balance on Diana testnet</li>
                <li>Whether QoreChain has your ML-DSA-87 public key on record</li>
                <li>A new test transaction you approve in QoreX, read back with its pqc_hybrid_verify result and signer</li>
                <li>Any existing transaction hash you paste, read-only, with the same verification rule</li>
              </ul>
            </div>
            <div className="scope-col">
              <h3 className="scope-title">
                <span className="scope-mark" aria-hidden="true">
                  <Icon name="x" size={14} />
                </span>
                It does not
              </h3>
              <ul>
                <li>Ask for, read or store a seed phrase, private key or recovery code</li>
                <li>Sign anything itself. QoreX signs, and you approve every transaction</li>
                <li>Support mainnet or other chains. It is QoreChain Diana testnet only</li>
                <li>Open QoreX or ask for approval when you look up an existing transaction</li>
                <li>Audit contracts, or monitor wallets or transactions in the background</li>
              </ul>
            </div>
          </div>
          <div className="cta-row">
            <p>Use a throwaway testnet wallet. Testnet QOR has no value.</p>
            <a className="btn btn-primary btn-lg" href="#/app">
              Open workspace <Icon name="arrow" size={18} className="btn-arrow" />
            </a>
          </div>
        </section>
      </main>

      <footer id="resources" className="lp-foot" aria-labelledby="resources-title">
        <div className="lp-foot-inner">
          <div className="lp-foot-brand">
            <LogoPrimary className="lp-foot-logo" />
            <p>Diagnostics and hybrid transaction verification for QoreChain developers.</p>
          </div>
          <h2 id="resources-title" className="visually-hidden">
            Resources
          </h2>
          <div className="lp-foot-cols">
            <div>
              <p className="lp-foot-head">Product</p>
              <a href="#/app">Workspace</a>
              <a href="#how">How it works</a>
              <a href="#verification">Hybrid verification</a>
            </div>
            <div>
              <p className="lp-foot-head">Developers</p>
              <a href={GITHUB_URL} target="_blank" rel="noreferrer">
                GitHub repository
              </a>
              <a href={STARTER_URL} target="_blank" rel="noreferrer">
                create-qorechain-dapp
              </a>
              <a href={DOCS_URL} target="_blank" rel="noreferrer">
                QoreChain docs
              </a>
            </div>
            <div>
              <p className="lp-foot-head">QoreChain testnet</p>
              <a href={FAUCET_URL} target="_blank" rel="noreferrer">
                Testnet faucet
              </a>
              <a href={EXPLORER_URL} target="_blank" rel="noreferrer">
                Explorer
              </a>
            </div>
          </div>
        </div>
        <p className="lp-foot-legal">VeriQX · MIT licence · QoreChain Diana testnet only · Not affiliated with QoreChain</p>
      </footer>
    </div>
  );
}
