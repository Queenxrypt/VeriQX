import { useId, useRef, useState } from "react";

import { Icon } from "./brand/Icon.js";
import { TEST_AMOUNT_QOR, TEST_MEMO, submitTestTransaction, type SubmitResult } from "./testTx.js";
import { CopyButton, Status, Technical, shorten, type Tone } from "./ui.js";
import { evaluateTx, lookupTx, normalizeTxHash, type Evidence, type Verdict } from "./verify.js";

const REST_URL = import.meta.env.VITE_QORE_REST_URL ?? "/lcd";
// Pattern from the official Hybrid Inspector (build-before-qday workshop-1/03-hybrid-inspector/src/App.tsx).
const EXPLORER_TX = "https://explore.qore.network/tx/";
const POLL_ATTEMPTS = 30;
const POLL_INTERVAL_MS = 2_000;

type Phase =
  | { kind: "idle" }
  | { kind: "awaiting-wallet" }
  | { kind: "submit-failed"; result: Exclude<SubmitResult, { kind: "submitted" }> }
  | { kind: "polling"; hash: string; attempt: number }
  | { kind: "lookup-timeout"; hash: string }
  | { kind: "lookup-failed"; hash: string; detail: string }
  | { kind: "done"; hash: string; verdict: Verdict };

type WalletReport = { code: number; shield: string; height?: number };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------- Evidence (every value below comes from the chain's lookup response) ----------

function formatTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso || "unknown" : `${d.toISOString().replace("T", " ").replace(/\.\d+Z$/, " UTC")}`;
}

export function EvidenceGrid({ e, expected }: { e: Evidence; expected?: string }): JSX.Element {
  const signers = e.hybridEvents.map((x) => x.address).filter((a): a is string => !!a);
  const signerMatches = !!expected && signers.includes(expected);
  const rows: Array<{ k: string; v: React.ReactNode; tone?: Tone }> = [
    { k: "Transaction", v: <span className="mono break">{e.hash}</span> },
    {
      k: "Execution",
      tone: e.code === 0 ? "ok" : "bad",
      v: (
        <span className="mono">
          code {e.code}
          {e.codespace ? ` · codespace ${e.codespace}` : ""}
          {e.code === 0 ? " · success" : " · failed"}
        </span>
      ),
    },
    {
      k: "pqc_hybrid_verify",
      tone: e.hybridEvents.some((x) => x.status === "verified" && (!expected || x.address === expected)) ? "ok" : "bad",
      v: e.hybridEvents.length ? (
        <span className="ev-events">
          {e.hybridEvents.map((x, i) => (
            <span key={i} className="mono">
              status <b>{x.status ?? "(none)"}</b> · {x.algorithm_id ?? "?"}
            </span>
          ))}
        </span>
      ) : (
        <span className="mono">no event recorded</span>
      ),
    },
    {
      k: "Signer",
      tone: expected ? (signerMatches ? "ok" : "bad") : undefined,
      v: signers.length ? (
        <span className="ev-events">
          {signers.map((s) => (
            <span key={s} className="mono break">
              {s}
            </span>
          ))}
          {expected && <span className="ev-note">{signerMatches ? "matches your connected address" : "does not match your connected address"}</span>}
        </span>
      ) : (
        <span className="mono">not reported (no pqc_hybrid_verify event)</span>
      ),
    },
    { k: "Block", v: <span className="mono">{e.height ? Number(e.height).toLocaleString("en-US") : "unknown"}</span> },
    { k: "Time", v: <span className="mono">{formatTime(e.time)}</span> },
    {
      k: "PQ signature",
      v: (
        <span className="mono">
          {e.pqcExtensionType ? `${e.pqcSignatureBytes.toLocaleString("en-US")} bytes · ${e.pqcExtensionType.split(".").pop()}` : "none"}
        </span>
      ),
    },
    { k: "Classical signature", v: <span className="mono">{e.classicalSignatureBytes} bytes</span> },
    { k: "Messages", v: <span className="mono break">{e.messageTypes.join(", ") || "(none)"}</span> },
    { k: "Memo", v: <span className="mono break">{e.memo || "(none)"}</span> },
  ];
  return (
    <dl className="evidence">
      {rows.map((r) => (
        <div key={r.k} className={`evidence-row${r.tone ? ` row-${r.tone}` : ""}`}>
          <dt>
            {r.tone === "ok" && <Icon name="check" size={14} className="ev-icon ev-ok" />}
            {r.tone === "bad" && <Icon name="x" size={14} className="ev-icon ev-bad" />}
            {r.k}
          </dt>
          <dd>{r.v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function RawEvidence({ e }: { e: Evidence }): JSX.Element {
  return <Technical label="Raw evidence (JSON)" text={JSON.stringify(e, null, 2)} />;
}

function VerifiedPanel({ v, expected }: { v: Extract<Verdict, { kind: "verified" }>; expected: string }): JSX.Element {
  const titleId = useId();
  return (
    <section className="verified" role="status" aria-labelledby={titleId}>
      <div className="verified-head">
        <span className="verified-seal" aria-hidden="true">
          <Icon name="shield" size={24} />
        </span>
        <div>
          <h4 id={titleId} className="verified-title">
            Hybrid signature verified on QoreChain
          </h4>
          <p className="verified-sub">
            Read back from QoreChain · block {Number(v.evidence.height).toLocaleString("en-US")}
          </p>
        </div>
      </div>
      <p className="verified-copy">
        The transaction executed (code 0), QoreChain recorded a <code>pqc_hybrid_verify</code> event with status{" "}
        <code>verified</code>, and the signer is your connected address. The chain checked both the classical (secp256k1)
        and the post-quantum (ML-DSA-87) signature.
      </p>
      <EvidenceGrid e={v.evidence} expected={expected} />
      <RawEvidence e={v.evidence} />
    </section>
  );
}

/** "send": the result of the test transaction just sent. "lookup": a hash the user entered (read-only). */
export type VerdictContext = "send" | "lookup";

export function VerdictStatus({ v, expected, context = "send" }: { v: Verdict; expected: string; context?: VerdictContext }): JSX.Element {
  switch (v.kind) {
    case "verified":
      return <VerifiedPanel v={v} expected={expected} />;
    case "execution-failed":
      return (
        <Status tone="bad" label={`Transaction failed on chain (code ${v.evidence.code})`}>
          The transaction is in a block but did not execute successfully, so there is no verified hybrid signature.{" "}
          {v.hint ?? "See the raw evidence for the chain's error message."}
          <EvidenceGrid e={v.evidence} expected={expected} />
          <RawEvidence e={v.evidence} />
        </Status>
      );
    case "event-missing":
      if (context === "lookup") {
        return (
          <Status tone="warn" label="No hybrid verification evidence in this transaction">
            {v.isKeyRegistration ? (
              <>
                This is a post-quantum key registration. QoreChain accepts it with a classical signature only, so it has
                no <code>pqc_hybrid_verify</code> event and does not prove a hybrid signature.
              </>
            ) : (
              <>
                The transaction executed (code 0), but QoreChain recorded no <code>pqc_hybrid_verify</code> event for it,
                so it does not provide hybrid verification evidence.
              </>
            )}
            <EvidenceGrid e={v.evidence} expected={expected} />
            <RawEvidence e={v.evidence} />
          </Status>
        );
      }
      return v.isKeyRegistration ? (
        <Status tone="warn" label="This was the post-quantum key registration, not the hybrid test">
          The transaction succeeded, but it is the one-time registration of your ML-DSA-87 key, which the chain accepts
          with a classical signature only. It has no <code>pqc_hybrid_verify</code> event, so it does not prove a hybrid
          signature. Click "Send test transaction" again: with the key now registered, that send should be hybrid-signed.
          <EvidenceGrid e={v.evidence} expected={expected} />
          <RawEvidence e={v.evidence} />
        </Status>
      ) : (
        <Status tone="bad" label="Hybrid verification not found">
          The transaction succeeded, but QoreChain recorded no <code>pqc_hybrid_verify</code> event for it, so VeriQX cannot
          confirm that the hybrid signature was verified.
          <EvidenceGrid e={v.evidence} expected={expected} />
          <RawEvidence e={v.evidence} />
        </Status>
      );
    case "event-not-success":
      return (
        <Status tone="bad" label="Hybrid verification did not succeed">
          QoreChain recorded a <code>pqc_hybrid_verify</code> event, but its status is <code>{v.statuses.join(", ")}</code>,
          not <code>verified</code>.
          <EvidenceGrid e={v.evidence} expected={expected} />
          <RawEvidence e={v.evidence} />
        </Status>
      );
    case "signer-mismatch":
      if (context === "lookup") {
        return (
          <Status tone="warn" label="Verified for a different address, not your wallet">
            QoreChain verified this hybrid signature for <code className="break">{v.found.join(", ")}</code>. Your connected
            wallet is <code className="break">{v.expected}</code>, so this transaction is not verification evidence for your
            wallet.
            <EvidenceGrid e={v.evidence} expected={expected} />
            <RawEvidence e={v.evidence} />
          </Status>
        );
      }
      return (
        <Status tone="bad" label="Verified, but not for your address">
          The chain verified a hybrid signature for {v.found.join(", ")}, not for the connected address {v.expected}.
          <EvidenceGrid e={v.evidence} expected={expected} />
          <RawEvidence e={v.evidence} />
        </Status>
      );
    case "verified-signer-not-compared":
      return (
        <Status tone="info" label="Verified on chain, not yet checked against your wallet">
          QoreChain recorded <code>pqc_hybrid_verify</code> with status <code>verified</code> for{" "}
          <code className="break">{v.signers.map((a) => a || "(no address)").join(", ")}</code>. Connect QoreX to check
          whether that is your wallet.
          <EvidenceGrid e={v.evidence} />
          <RawEvidence e={v.evidence} />
        </Status>
      );
    case "hash-mismatch":
      return (
        <Status tone="bad" label="QoreChain returned a different transaction">
          VeriQX asked for <code className="break">{v.requested}</code> but the answer was for{" "}
          <code className="break">{v.returned}</code>, so the result is not accepted.
        </Status>
      );
    case "unreadable":
      return (
        <Status tone="warn" label="Could not read the chain's answer">
          QoreChain returned something VeriQX could not interpret, so the result is unknown (not a pass or a fail).
          <Technical text={v.detail} />
        </Status>
      );
  }
}

function SubmitFailed({ r }: { r: Exclude<SubmitResult, { kind: "submitted" }> }): JSX.Element {
  switch (r.kind) {
    case "rejected":
      return (
        <Status tone="warn" label="Transaction declined in QoreX">
          Nothing was sent. Click the button again and approve in QoreX when you are ready.
          <Technical text={r.detail} />
        </Status>
      );
    case "pqc-key-missing":
      return (
        <Status tone="bad" label="QoreX refused: no post-quantum key">
          QoreX reported that this account has no registered post-quantum key, so it would not sign. Nothing was sent.
          <Technical text={r.detail} />
        </Status>
      );
    case "not-installed":
      return <Status tone="bad" label="QoreX wallet not found">Reload the page with QoreX installed and try again.</Status>;
    case "error":
      return (
        <Status tone="bad" label="QoreX did not send the transaction">
          QoreX returned an error, so no transaction hash was produced. Common causes: the wallet is locked, it is not on
          the testnet, or the balance cannot cover the fee.
          <Technical text={`${r.code !== undefined ? `code ${String(r.code)}: ` : ""}${r.detail}`} />
        </Status>
      );
  }
}

// ---------- Progress stepper, derived only from the current phase ----------

type StepState = "todo" | "active" | "done" | "fail" | "warn";

function stepStates(phase: Phase): [StepState, StepState, StepState, StepState] {
  switch (phase.kind) {
    case "idle":
      return ["todo", "todo", "todo", "todo"];
    case "awaiting-wallet":
      return ["active", "todo", "todo", "todo"];
    case "submit-failed":
      return ["fail", "todo", "todo", "todo"];
    case "polling":
      return ["done", "done", "active", "todo"];
    case "lookup-timeout":
    case "lookup-failed":
      return ["done", "done", "warn", "todo"];
    case "done":
      return ["done", "done", phase.verdict.kind === "unreadable" ? "warn" : "done", phase.verdict.kind === "verified" ? "done" : "fail"];
  }
}

const STEPS = [
  { label: "Approve in QoreX", hint: "QoreX signs and broadcasts" },
  { label: "Hash returned", hint: "From QoreX" },
  { label: "Read back", hint: "From QoreChain REST" },
  { label: "Verdict", hint: "pqc_hybrid_verify" },
];
const STEP_TEXT: Record<StepState, string> = { todo: "not started", active: "in progress", done: "done", fail: "did not pass", warn: "unknown" };

function StepMark({ s, n }: { s: StepState; n: number }): JSX.Element {
  if (s === "active") return <span className="spinner" aria-hidden="true" />;
  if (s === "done") return <Icon name="check" size={14} />;
  if (s === "fail") return <Icon name="x" size={14} />;
  if (s === "warn") return <Icon name="alert" size={14} />;
  return <span>{n}</span>;
}

function Stepper({ phase }: { phase: Phase }): JSX.Element {
  const states = stepStates(phase);
  return (
    <ol className="stepper" aria-label="Verification progress">
      {STEPS.map((step, i) => (
        <li key={step.label} className={`step step-${states[i]}`}>
          <span className="step-index" aria-hidden="true">
            <StepMark s={states[i]} n={i + 1} />
          </span>
          <span className="step-text">
            <span className="step-label">{step.label}</span>
            <span className="step-hint">{step.hint}</span>
            <span className="visually-hidden">: {STEP_TEXT[states[i]]}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function TestTransaction({
  address,
  networkOk,
  balanceUqor,
}: {
  address: string;
  networkOk: boolean;
  balanceUqor: string | null;
}): JSX.Element {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [wallet, setWallet] = useState<WalletReport | null>(null);
  const running = useRef(false);

  async function verify(hash: string): Promise<void> {
    let lastError: string | null = null;
    for (let attempt = 1; attempt <= POLL_ATTEMPTS; attempt++) {
      setPhase({ kind: "polling", hash, attempt });
      const l = await lookupTx(REST_URL, hash);
      if (l.kind === "found") {
        setPhase({ kind: "done", hash, verdict: evaluateTx(l.body, hash, address) });
        return;
      }
      lastError = l.kind === "failed" ? l.detail : null;
      if (attempt < POLL_ATTEMPTS) await wait(POLL_INTERVAL_MS);
    }
    setPhase(lastError ? { kind: "lookup-failed", hash, detail: lastError } : { kind: "lookup-timeout", hash });
  }

  async function send(): Promise<void> {
    if (running.current) return;
    running.current = true;
    setWallet(null);
    setPhase({ kind: "awaiting-wallet" });
    try {
      const r = await submitTestTransaction(address);
      if (r.kind !== "submitted") {
        setPhase({ kind: "submit-failed", result: r });
        return;
      }
      setWallet({ code: r.result.code, shield: String(r.result.shield), height: r.result.height });
      const hash = normalizeTxHash(r.result.txHash);
      if (!hash) {
        setPhase({ kind: "lookup-failed", hash: r.result.txHash, detail: "QoreX returned a transaction hash that is not 64 hex characters." });
        return;
      }
      await verify(hash);
    } finally {
      running.current = false;
    }
  }

  async function recheck(hash: string): Promise<void> {
    if (running.current) return;
    running.current = true;
    try {
      await verify(hash);
    } finally {
      running.current = false;
    }
  }

  const busy = phase.kind === "awaiting-wallet" || phase.kind === "polling";
  const noFunds = balanceUqor === "0";
  const blocked = !networkOk || noFunds;
  const hash = "hash" in phase ? phase.hash : null;

  return (
    <div className="tx">
      <div className="card tx-card">
        <div className="tx-card-head">
          <div>
            <h3 className="card-title">Hybrid-signed test transaction</h3>
            <p className="card-sub">
              A tiny self-transfer. QoreX signs and broadcasts it; VeriQX reads it back from QoreChain and checks the chain's
              own verdict. Nothing is sent unless you approve it in QoreX.
            </p>
          </div>
        </div>

        <dl className="spec">
          <div>
            <dt>Amount</dt>
            <dd>{TEST_AMOUNT_QOR} QOR, plus the network fee</dd>
          </div>
          <div>
            <dt>Recipient</dt>
            <dd>
              Your own address <span className="mono spec-mono">{shorten(address, 8, 6)}</span>
            </dd>
          </div>
          <div>
            <dt>Network</dt>
            <dd>QoreChain Diana testnet</dd>
          </div>
          <div>
            <dt>Signing</dt>
            <dd>In QoreX · secp256k1 + ML-DSA-87</dd>
          </div>
          <div>
            <dt>Memo</dt>
            <dd className="mono spec-mono">{TEST_MEMO}</dd>
          </div>
        </dl>

        <p className="tx-note">
          <Icon name="info" size={16} className="inline-icon" /> If your post-quantum key isn't registered yet, QoreX first
          registers it in a separate, classical-only transaction, then sends this one hybrid-signed. Only the hybrid-signed
          transaction can show <code>pqc_hybrid_verify</code>.
        </p>

        {!networkOk && <Status tone="bad" label="Switch QoreX to the testnet first">The test is only available on QoreChain Diana testnet.</Status>}
        {noFunds && <Status tone="bad" label="No testnet QOR">Get testnet QOR from the faucet first (see Wallet diagnostics).</Status>}

        <div className="tx-action">
          <button className="btn btn-primary btn-lg" onClick={() => void send()} disabled={busy || blocked}>
            {phase.kind === "awaiting-wallet" ? (
              <>
                <span className="spinner" aria-hidden="true" /> Waiting for your approval in QoreX…
              </>
            ) : (
              <>
                <Icon name="send" size={18} /> Send test transaction
              </>
            )}
          </button>
          <span className="tx-action-note">Opens QoreX for your approval</span>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title card-title-sm">Verification progress</h3>
        <Stepper phase={phase} />
      </div>

      {phase.kind === "submit-failed" && <SubmitFailed r={phase.result} />}

      {hash && (
        <div className="card hash-card">
          <div className="hash-card-head">
            <span className="field-label">Transaction hash · returned by QoreX</span>
            <CopyButton value={hash} />
          </div>
          <p className="mono break hash-value">{hash}</p>
          <p className="hash-foot">
            <a className="link" href={`${EXPLORER_TX}${encodeURIComponent(hash)}`} target="_blank" rel="noreferrer">
              Open in explore.qore.network <Icon name="external" size={14} className="inline-icon" />
            </a>
            <span className="hash-note">Switch the explorer to Testnet.</span>
          </p>
          {wallet && (
            <Technical
              label="QoreX's own report"
              text={`Not the chain's verdict: code ${wallet.code}, shield ${wallet.shield}${wallet.height ? `, block ${wallet.height}` : ""}`}
            />
          )}
        </div>
      )}

      {phase.kind === "polling" && (
        <Status tone="progress" label="Submitted, waiting for QoreChain…">
          Looking the transaction up on QoreChain (attempt {phase.attempt} of {POLL_ATTEMPTS}). A pending transaction is not
          a failure.
        </Status>
      )}
      {phase.kind === "lookup-timeout" && (
        <Status tone="warn" label="Not found on QoreChain yet">
          After {(POLL_ATTEMPTS * POLL_INTERVAL_MS) / 1000} seconds QoreChain still has no record of this transaction. It may
          still be pending, or it may not have been included. This is not a verification result.
          {wallet && wallet.code !== 0 && <> QoreX reported code {wallet.code}, which suggests the network refused it.</>}
          <div className="status-actions">
            <button className="btn btn-sm" onClick={() => void recheck(phase.hash)}>
              <Icon name="refresh" size={16} /> Check again
            </button>
          </div>
        </Status>
      )}
      {phase.kind === "lookup-failed" && (
        <Status tone="warn" label="Could not look the transaction up">
          VeriQX could not reach QoreChain to read the result, so verification is unknown (not a pass or a fail).
          <Technical text={phase.detail} />
          <div className="status-actions">
            <button className="btn btn-sm" onClick={() => void recheck(phase.hash)}>
              <Icon name="refresh" size={16} /> Check again
            </button>
          </div>
        </Status>
      )}
      {phase.kind === "done" && <VerdictStatus v={phase.verdict} expected={address} />}

      {phase.kind === "idle" && (
        <div className="empty-result">
          <Icon name="activity" size={22} />
          <p>
            <strong>No result yet.</strong> After you send, the transaction hash, the chain's readback and the
            verification evidence appear here.
          </p>
        </div>
      )}
    </div>
  );
}
