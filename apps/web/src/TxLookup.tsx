import { useMemo, useRef, useState } from "react";

import { Icon } from "./brand/Icon.js";
import { VerdictStatus } from "./TestTransaction.js";
import { CopyButton, Status, Technical } from "./ui.js";
import { evaluateTx, lookupTx, normalizeTxHash } from "./verify.js";

// Read-only: looks a hash up on QoreChain REST and evaluates the chain's answer with the same
// evaluateTx rule as the test transaction. Never touches QoreX, never signs or broadcasts.
const REST_URL = import.meta.env.VITE_QORE_REST_URL ?? "/lcd";
const EXPLORER_TX = "https://explore.qore.network/tx/";

type LookupState =
  | { kind: "idle" }
  | { kind: "invalid" }
  | { kind: "loading"; hash: string }
  | { kind: "not-found"; hash: string }
  | { kind: "failed"; hash: string; detail: string }
  | { kind: "found"; hash: string; body: unknown };

export function TxLookup({ address }: { address: string | null }): JSX.Element {
  const [input, setInput] = useState("");
  const [state, setState] = useState<LookupState>({ kind: "idle" });
  const request = useRef(0);

  async function run(hash: string): Promise<void> {
    const id = ++request.current;
    setState({ kind: "loading", hash });
    const l = await lookupTx(REST_URL, hash);
    if (id !== request.current) return; // a newer lookup started; drop this answer
    if (l.kind === "found") setState({ kind: "found", hash, body: l.body });
    else if (l.kind === "not-found") setState({ kind: "not-found", hash });
    else setState({ kind: "failed", hash, detail: l.detail });
  }

  function submit(e: React.FormEvent): void {
    e.preventDefault();
    const hash = normalizeTxHash(input);
    if (!hash) {
      request.current++;
      setState({ kind: "invalid" });
      return;
    }
    void run(hash);
  }

  // Re-evaluated from the stored chain response whenever the connected wallet changes.
  const verdict = useMemo(
    () => (state.kind === "found" ? evaluateTx(state.body, state.hash, address) : null),
    [state, address],
  );
  const hash = "hash" in state ? state.hash : null;

  return (
    <div className="card lookup">
      <div className="lookup-head">
        <div>
          <h3 className="card-title" id="lookup-title">
            <Icon name="search" size={18} /> Verify an existing transaction
          </h3>
          <p className="card-sub">
            Paste a QoreChain transaction hash. VeriQX reads it from QoreChain and applies the same rule as the test above.
          </p>
        </div>
        <span className="lookup-chip">
          <Icon name="lock" size={14} /> Read-only · no wallet approval
        </span>
      </div>

      <form className="field-row lookup-form" onSubmit={submit} noValidate>
        <label className="visually-hidden" htmlFor="lookup-hash">
          Transaction hash
        </label>
        <input
          id="lookup-hash"
          className="input mono"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="64-character hex hash, e.g. 23D5E2…A1AA"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={state.kind === "invalid"}
          aria-describedby={state.kind === "invalid" ? "lookup-error" : undefined}
        />
        <button className="btn btn-dark" type="submit" disabled={state.kind === "loading"}>
          {state.kind === "loading" ? <span className="spinner" aria-hidden="true" /> : <Icon name="shield" size={16} />}
          Verify transaction
        </button>
      </form>

      {!address && (
        <p className="tx-note">
          <Icon name="info" size={16} className="inline-icon" /> No wallet connected. You can still read a transaction, but
          VeriQX only confirms a hybrid signature as yours when the on-chain signer is your connected address.
        </p>
      )}

      <div className="lookup-result" aria-live="polite">
        {state.kind === "idle" && (
          <div className="empty-result">
            <Icon name="search" size={22} />
            <p>
              <strong>Nothing looked up yet.</strong> The execution code, signer, <code>pqc_hybrid_verify</code> status and
              on-chain evidence appear here.
            </p>
          </div>
        )}

        {state.kind === "invalid" && (
          <div id="lookup-error">
            <Status tone="bad" label="Not a valid transaction hash">
              A QoreChain transaction hash is 64 hexadecimal characters (0–9, A–F). Nothing was looked up.
            </Status>
          </div>
        )}

        {hash && state.kind !== "invalid" && (
          <div className="lookup-hash">
            <span className="field-label">Transaction hash · entered by you</span>
            <p className="mono break hash-value">{hash}</p>
            <p className="hash-foot">
              <CopyButton value={hash} />
              <a className="link" href={`${EXPLORER_TX}${encodeURIComponent(hash)}`} target="_blank" rel="noreferrer">
                Open in explore.qore.network <Icon name="external" size={14} className="inline-icon" />
              </a>
              <span className="hash-note">Switch the explorer to Testnet.</span>
            </p>
          </div>
        )}

        {state.kind === "loading" && (
          <Status tone="progress" label="Looking the transaction up on QoreChain…">
            Reading from QoreChain REST. Nothing is signed or sent.
          </Status>
        )}

        {state.kind === "not-found" && (
          <Status tone="warn" label="Not found on QoreChain (yet)">
            QoreChain has no record of this hash. It may still be pending, it may never have been included, or it may belong
            to another network. This is not a verification result.
            <div className="status-actions">
              <button className="btn btn-sm" onClick={() => void run(state.hash)}>
                <Icon name="refresh" size={16} /> Check again
              </button>
            </div>
          </Status>
        )}

        {state.kind === "failed" && (
          <Status tone="warn" label="Could not look the transaction up">
            VeriQX could not get an answer from QoreChain, so verification is unknown (not a pass or a fail).
            <Technical text={state.detail} />
            <div className="status-actions">
              <button className="btn btn-sm" onClick={() => void run(state.hash)}>
                <Icon name="refresh" size={16} /> Check again
              </button>
            </div>
          </Status>
        )}

        {verdict && <VerdictStatus v={verdict} expected={address ?? ""} context="lookup" />}
      </div>
    </div>
  );
}
