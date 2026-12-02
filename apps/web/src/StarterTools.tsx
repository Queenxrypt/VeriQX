// The original create-qorechain-dapp (fullstack-web) starter tools, kept working:
// a balance lookup for any address and the tokenomics overview, both via @qorechain/sdk.
// Logic unchanged from the generated App.tsx; only moved and restyled.
import { useMemo, useState } from "react";

import { createClient, type QoreChainClient } from "@qorechain/sdk";

import { Icon } from "./brand/Icon.js";
import { Status, Technical } from "./ui.js";

// Endpoints come from Vite env vars (VITE_-prefixed). VeriQX is testnet-only, so the defaults are
// QoreChain Diana testnet: REST through the /lcd route (dev proxy, vercel.json rewrite) and the
// public testnet EVM JSON-RPC, which allows browser requests (CORS). Override in `.env`.
const REST_URL = import.meta.env.VITE_QORE_REST_URL ?? "/lcd";
const EVM_RPC_URL = import.meta.env.VITE_QORE_EVM_RPC_URL ?? "https://evm-testnet.qore.host";

interface Balance {
  denom: string;
  amount: string;
}

export function StarterTools(): JSX.Element {
  // One client for the app's lifetime.
  const client: QoreChainClient = useMemo(
    () =>
      createClient({
        network: "testnet",
        endpoints: { rest: REST_URL, evmRpc: EVM_RPC_URL },
      }),
    [],
  );

  const [address, setAddress] = useState("");
  const [balances, setBalances] = useState<Balance[] | null>(null);
  const [tokenomics, setTokenomics] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function loadBalance(): Promise<void> {
    setError(null);
    setBalances(null);
    if (!address.trim()) {
      setError("Enter an address first.");
      return;
    }
    setLoading(true);
    try {
      const res = await client.rest.getAllBalances(address.trim());
      setBalances(res.balances as Balance[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  async function loadTokenomics(): Promise<void> {
    setError(null);
    setTokenomics(null);
    setLoading(true);
    try {
      const overview = await client.qor.getTokenomicsOverview();
      setTokenomics(JSON.stringify(overview, null, 2));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="dev-tools">
      <div className="dev-grid">
        <div className="card">
          <h3 className="card-title card-title-sm">
            <Icon name="search" size={18} /> Balance lookup for any address
          </h3>
          <p className="card-sub">Every denomination held by a qor1… address, read with the starter's @qorechain/sdk client.</p>
          <form
            className="field-row"
            onSubmit={(e) => {
              e.preventDefault();
              void loadBalance();
            }}
          >
            <label className="visually-hidden" htmlFor="starter-address">
              QoreChain address
            </label>
            <input
              id="starter-address"
              className="input mono"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="qor1…"
              autoComplete="off"
              spellCheck={false}
            />
            <button className="btn btn-sm" type="submit" disabled={loading}>
              Look up
            </button>
          </form>
          {balances && (
            <ul className="balance-list">
              {balances.length === 0 && <li className="balance-empty">No balances for this address.</li>}
              {balances.map((b) => (
                <li key={b.denom}>
                  <span className="mono break">{b.denom}</span>
                  <span className="mono">{b.amount}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <h3 className="card-title card-title-sm">
            <Icon name="layers" size={18} /> Network tokenomics
          </h3>
          <p className="card-sub">The raw response of qor_getTokenomicsOverview from the QoreChain EVM JSON-RPC.</p>
          <div>
            <button className="btn btn-sm" onClick={() => void loadTokenomics()} disabled={loading}>
              Read tokenomics overview
            </button>
          </div>
          {tokenomics && <Technical label="Response (JSON)" text={tokenomics} />}
        </div>
      </div>

      <p className="dev-meta">
        From the official <span className="mono">create-qorechain-dapp</span> (fullstack-web) starter · network{" "}
        <span className="mono">{client.network.chainId ?? "n/a"}</span> · REST <span className="mono">{REST_URL}</span>
      </p>

      {error && (
        <div role="alert">
          <Status tone="bad" label="Developer tool error">
            <code className="break">{error}</code>
          </Status>
        </div>
      )}
    </div>
  );
}
