import { useCallback, useEffect, useState } from "react";

import { NATIVE_DENOM, checkBalance, checkPqcKey, type BalanceCheck, type PqcKeyCheck } from "./chain.js";
import { Status, Technical } from "./ui.js";

// Same REST base as the starter's App.tsx: the /lcd proxy to the testnet REST API.
const REST_URL = import.meta.env.VITE_QORE_REST_URL ?? "/lcd";
const FAUCET_URL = "https://dashboard.qorechain.io/faucet";

function BalanceStatus({ check }: { check: BalanceCheck | null }): JSX.Element {
  if (!check) return <Status tone="info" label="Testnet balance: checking…" />;
  if (check.kind === "failed") {
    return (
      <Status tone="warn" label="Testnet balance: could not be checked">
        VeriQX could not read the balance from QoreChain. This is not the same as an empty balance. Try again in a moment.
        <Technical text={check.detail} />
      </Status>
    );
  }
  if (check.uqor === "0") {
    return (
      <Status tone="bad" label="Testnet balance: 0 QOR">
        This wallet has no testnet QOR, so it cannot pay the fee for a test transaction. Get free testnet QOR from the{" "}
        <a href={FAUCET_URL} target="_blank" rel="noreferrer">
          QoreChain faucet
        </a>{" "}
        (sign in; 100 QOR once every 24 hours), then click Re-run checks.
      </Status>
    );
  }
  return (
    <Status tone="ok" label={`Testnet balance: ${check.qor} QOR`}>
      Read from QoreChain testnet: <code>{check.uqor}</code> {NATIVE_DENOM} (1 QOR = 1,000,000 {NATIVE_DENOM}). Testnet QOR
      has no value.
    </Status>
  );
}

function PqcStatus({ check }: { check: PqcKeyCheck | null }): JSX.Element {
  if (!check) return <Status tone="info" label="Post-quantum key: checking…" />;
  switch (check.kind) {
    case "registered":
      return (
        <Status tone="ok" label="Post-quantum key: registered on QoreChain">
          QoreChain has an ML-DSA-87 post-quantum key on record for this address, so the chain can check the
          post-quantum half of its hybrid signatures.
          <Technical
            text={`algorithm ${check.algorithmName}, key type ${check.keyType}, public key ${check.publicKeyBytes} bytes, registered at block ${check.createdAtHeight}, proof of possession ${check.possessionProven === null ? "not reported" : check.possessionProven ? "yes" : "no"}`}
          />
        </Status>
      );
    case "not-registered":
      return (
        <Status tone="warn" label="Post-quantum key: not registered yet">
          QoreChain has no post-quantum key on record for this address. This is normal for a new wallet: QoreX registers
          the key itself on your first send from QoreX. Until it is registered, the chain cannot verify a hybrid
          signature from this account.
        </Status>
      );
    case "failed":
      return (
        <Status tone="warn" label="Post-quantum key: could not be checked">
          VeriQX could not read the key registration from QoreChain. This does not mean the key is missing. Try again in a
          moment.
          <Technical text={check.detail} />
        </Status>
      );
  }
}

/** Read-only checks for the connected address. No signing, no transactions. */
export function ReadinessChecks({
  address,
  onBalance,
}: {
  address: string;
  /** Called with the uqor balance once read, or null while checking or when the check failed. */
  onBalance?: (uqor: string | null) => void;
}): JSX.Element {
  const [balance, setBalance] = useState<BalanceCheck | null>(null);
  const [pqc, setPqc] = useState<PqcKeyCheck | null>(null);
  const [run, setRun] = useState(0);

  const rerun = useCallback(() => setRun((n) => n + 1), []);

  useEffect(() => {
    let current = true; // ignore answers that arrive after the address changed
    setBalance(null);
    setPqc(null);
    onBalance?.(null);
    void checkBalance(REST_URL, address).then((r) => {
      if (!current) return;
      setBalance(r);
      onBalance?.(r.kind === "ok" ? r.uqor : null);
    });
    void checkPqcKey(REST_URL, address).then((r) => current && setPqc(r));
    return () => {
      current = false;
    };
  }, [address, run]); // onBalance is a stable state setter

  const busy = balance === null || pqc === null;

  return (
    <div style={{ marginTop: "1rem" }}>
      <h3 style={{ margin: 0 }}>Readiness checks (QoreChain testnet)</h3>
      <BalanceStatus check={balance} />
      <PqcStatus check={pqc} />
      <div style={{ marginTop: "0.75rem" }}>
        <button onClick={rerun} disabled={busy}>
          {busy ? "Checking…" : "Re-run checks"}
        </button>
      </div>
    </div>
  );
}
