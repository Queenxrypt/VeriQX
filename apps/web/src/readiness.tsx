// Read-only readiness checks (balance, PQ key) and their status displays.
// Logic unchanged from the original ReadinessChecks; it now lives in a hook so the
// overview tiles and the diagnostics share the same results. No signing, no transactions.
import { useCallback, useEffect, useState } from "react";

import { NATIVE_DENOM, checkBalance, checkPqcKey, type BalanceCheck, type PqcKeyCheck } from "./chain.js";
import { Status, Technical, type Tone } from "./ui.js";

// Same REST base as the starter: the /lcd proxy to the testnet REST API.
const REST_URL = import.meta.env.VITE_QORE_REST_URL ?? "/lcd";
export const FAUCET_URL = "https://dashboard.qorechain.io/faucet";

export interface ReadinessApi {
  balance: BalanceCheck | null;
  pqc: PqcKeyCheck | null;
  busy: boolean;
  rerun: () => void;
}

/** Runs both checks for `address` (and again on rerun). Idle when address is null. */
export function useReadiness(address: string | null): ReadinessApi {
  const [balance, setBalance] = useState<BalanceCheck | null>(null);
  const [pqc, setPqc] = useState<PqcKeyCheck | null>(null);
  const [run, setRun] = useState(0);

  const rerun = useCallback(() => setRun((n) => n + 1), []);

  useEffect(() => {
    let current = true; // ignore answers that arrive after the address changed
    setBalance(null);
    setPqc(null);
    if (!address) return;
    void checkBalance(REST_URL, address).then((r) => current && setBalance(r));
    void checkPqcKey(REST_URL, address).then((r) => current && setPqc(r));
    return () => {
      current = false;
    };
  }, [address, run]);

  return { balance, pqc, busy: address !== null && (balance === null || pqc === null), rerun };
}

/** The uqor balance when known, else null (checking or failed). */
export function knownBalanceUqor(balance: BalanceCheck | null): string | null {
  return balance?.kind === "ok" ? balance.uqor : null;
}

export function balanceSummary(check: BalanceCheck | null): { tone: Tone | "loading"; text: string } {
  if (!check) return { tone: "loading", text: "Checking" };
  if (check.kind === "failed") return { tone: "warn", text: "Not checked" };
  if (check.uqor === "0") return { tone: "bad", text: "Empty" };
  return { tone: "ok", text: "Funded" };
}

export function pqcSummary(check: PqcKeyCheck | null): { tone: Tone | "loading"; text: string } {
  if (!check) return { tone: "loading", text: "Checking" };
  if (check.kind === "registered") return { tone: "ok", text: "Registered" };
  if (check.kind === "not-registered") return { tone: "warn", text: "Not registered" };
  return { tone: "warn", text: "Not checked" };
}

export function BalanceStatus({ check }: { check: BalanceCheck | null }): JSX.Element {
  if (!check) return <Status tone="progress" label="Testnet balance: checking…" />;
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
        <a href={FAUCET_URL} target="_blank" rel="noreferrer" className="link">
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

export function PqcStatus({ check }: { check: PqcKeyCheck | null }): JSX.Element {
  if (!check) return <Status tone="progress" label="Post-quantum key: checking…" />;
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
          QoreChain has no post-quantum key on record for this address. This is normal for a new wallet. On your first
          send, QoreX registers the key in a separate transaction signed with the classical key only, then sends your
          transaction hybrid-signed. The registration itself is not proof of hybrid verification.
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
