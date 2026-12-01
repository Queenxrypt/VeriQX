import { useRef, useState } from "react";

import { TEST_AMOUNT_QOR, TEST_MEMO, submitTestTransaction, type SubmitResult } from "./testTx.js";
import { Status, Technical } from "./ui.js";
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

function EvidenceDetails({ e }: { e: Evidence }): JSX.Element {
  const lines = [
    `transaction ${e.hash}`,
    `block ${e.height}, ${e.time}`,
    `execution code ${e.code}${e.codespace ? ` (codespace ${e.codespace})` : ""}`,
    `messages: ${e.messageTypes.join(", ") || "(none)"}`,
    `memo: ${e.memo || "(none)"}`,
    `pqc_hybrid_verify events: ${e.hybridEvents.length ? e.hybridEvents.map((x) => JSON.stringify(x)).join("; ") : "none"}`,
    `post-quantum signature: ${e.pqcExtensionType ? `${e.pqcSignatureBytes} bytes in ${e.pqcExtensionType}` : "no PQCHybridSignature extension"}`,
    `classical signature: ${e.classicalSignatureBytes} bytes`,
  ];
  if (e.rawLog) lines.push(`raw log: ${e.rawLog}`);
  return <Technical text={lines.join("\n")} />;
}

function VerdictStatus({ v }: { v: Verdict }): JSX.Element {
  switch (v.kind) {
    case "verified":
      return (
        <Status tone="ok" label="Hybrid signature verified on QoreChain">
          VeriQX read the transaction back from QoreChain: it executed successfully (code 0) and the chain's{" "}
          <code>pqc_hybrid_verify</code> event reports <code>verified</code> for your address. Both the classical and the
          post-quantum (ML-DSA-87) signature were checked by the chain in block {v.evidence.height}.
          <EvidenceDetails e={v.evidence} />
        </Status>
      );
    case "execution-failed":
      return (
        <Status tone="bad" label={`Transaction failed on chain (code ${v.evidence.code})`}>
          The transaction is in a block but did not execute successfully, so there is no verified hybrid signature.{" "}
          {v.hint ?? "See the technical detail for the chain's error message."}
          <EvidenceDetails e={v.evidence} />
        </Status>
      );
    case "event-missing":
      return v.isKeyRegistration ? (
        <Status tone="warn" label="This was the post-quantum key registration, not the hybrid test">
          The transaction succeeded, but it is the one-time registration of your ML-DSA-87 key, which the chain accepts
          with a classical signature only. It has no <code>pqc_hybrid_verify</code> event, so it does not prove a hybrid
          signature. Click "Send test transaction" again: with the key now registered, that send should be hybrid-signed.
          <EvidenceDetails e={v.evidence} />
        </Status>
      ) : (
        <Status tone="bad" label="Hybrid verification not found">
          The transaction succeeded, but QoreChain recorded no <code>pqc_hybrid_verify</code> event for it, so VeriQX cannot
          confirm that the hybrid signature was verified.
          <EvidenceDetails e={v.evidence} />
        </Status>
      );
    case "event-not-success":
      return (
        <Status tone="bad" label="Hybrid verification did not succeed">
          QoreChain recorded a <code>pqc_hybrid_verify</code> event, but its status is{" "}
          <code>{v.statuses.join(", ")}</code>, not <code>verified</code>.
          <EvidenceDetails e={v.evidence} />
        </Status>
      );
    case "signer-mismatch":
      return (
        <Status tone="bad" label="Verified, but not for your address">
          The chain verified a hybrid signature for {v.found.join(", ")}, not for the connected address {v.expected}.
          <EvidenceDetails e={v.evidence} />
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
        setPhase({ kind: "done", hash, verdict: evaluateTx(l.body, address) });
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
    <div style={{ marginTop: "1.5rem" }}>
      <h3 style={{ margin: 0 }}>Hybrid-signed test transaction</h3>
      <p style={{ margin: "0.5rem 0" }}>
        This sends <b>{TEST_AMOUNT_QOR} QOR to your own address</b> on the testnet, with the memo "{TEST_MEMO}". QoreX shows
        the request, sets the network fee and signs it with both your classical and post-quantum keys. Nothing is sent
        unless you approve it in QoreX. VeriQX then reads the transaction back from QoreChain and checks the chain's own
        verdict.
      </p>

      {!networkOk && <Status tone="bad" label="Switch QoreX to the testnet first">The test is only available on qorechain-diana.</Status>}
      {noFunds && <Status tone="bad" label="No testnet QOR">Get testnet QOR from the faucet first (see the balance check above).</Status>}

      <button onClick={() => void send()} disabled={busy || blocked} style={{ marginTop: "0.75rem" }}>
        {phase.kind === "awaiting-wallet" ? "Waiting for your approval in QoreX…" : "Send test transaction (opens QoreX)"}
      </button>

      {phase.kind === "submit-failed" && <SubmitFailed r={phase.result} />}

      {hash && (
        <Status tone="info" label="Transaction hash (from QoreX)">
          <code style={{ wordBreak: "break-all" }}>{hash}</code>
          <br />
          <a href={`${EXPLORER_TX}${hash}`} target="_blank" rel="noreferrer">
            Open in explore.qore.network
          </a>{" "}
          (switch the explorer to Testnet).
          {wallet && (
            <Technical
              text={`QoreX's own report (not the chain's verdict): code ${wallet.code}, shield ${wallet.shield}${wallet.height ? `, block ${wallet.height}` : ""}`}
            />
          )}
        </Status>
      )}

      {phase.kind === "polling" && (
        <Status tone="info" label="Submitted, waiting for QoreChain…">
          Looking the transaction up on QoreChain (attempt {phase.attempt} of {POLL_ATTEMPTS}). A pending transaction is not
          a failure.
        </Status>
      )}
      {phase.kind === "lookup-timeout" && (
        <Status tone="warn" label="Not found on QoreChain yet">
          After {(POLL_ATTEMPTS * POLL_INTERVAL_MS) / 1000} seconds QoreChain still has no record of this transaction. It may
          still be pending, or it may not have been included. This is not a verification result.
          {wallet && wallet.code !== 0 && <> QoreX reported code {wallet.code}, which suggests the network refused it.</>}
          <div style={{ marginTop: "0.5rem" }}>
            <button onClick={() => void recheck(phase.hash)}>Check again</button>
          </div>
        </Status>
      )}
      {phase.kind === "lookup-failed" && (
        <Status tone="warn" label="Could not look the transaction up">
          VeriQX could not reach QoreChain to read the result, so verification is unknown (not a pass or a fail).
          <Technical text={phase.detail} />
          <div style={{ marginTop: "0.5rem" }}>
            <button onClick={() => void recheck(phase.hash)}>Check again</button>
          </div>
        </Status>
      )}
      {phase.kind === "done" && <VerdictStatus v={phase.verdict} />}
    </div>
  );
}
