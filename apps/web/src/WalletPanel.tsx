import { useCallback, useEffect, useState } from "react";

import {
  REQUIRED_CHAIN_ID,
  connectQorex,
  isQorexAvailable,
  readQorexNetwork,
  type ConnectResult,
  type NetworkReading,
} from "./qorex.js";

type WalletState = { kind: "idle" } | { kind: "connecting" } | ConnectResult;

const box: React.CSSProperties = { border: "1px solid #ccc", borderRadius: 6, padding: "0.75rem 1rem", marginTop: "0.75rem" };

function Status({ tone, label, children }: { tone: "ok" | "warn" | "bad" | "info"; label: string; children?: React.ReactNode }): JSX.Element {
  const color = { ok: "#1b5e20", warn: "#8a5a00", bad: "#b00020", info: "#333" }[tone];
  const mark = { ok: "✓", warn: "!", bad: "✕", info: "i" }[tone];
  return (
    <div style={{ ...box, borderColor: color }} role="status">
      <strong style={{ color }}>
        <span aria-hidden="true">[{mark}]</span> {label}
      </strong>
      {children && <div style={{ marginTop: "0.35rem" }}>{children}</div>}
    </div>
  );
}

function Technical({ text }: { text: string }): JSX.Element {
  return (
    <details style={{ marginTop: "0.35rem" }}>
      <summary>Technical detail</summary>
      <code style={{ wordBreak: "break-all" }}>{text}</code>
    </details>
  );
}

function NetworkStatus({ network }: { network: NetworkReading | null }): JSX.Element {
  if (!network) return <Status tone="info" label="Network: checking…" />;
  switch (network.kind) {
    case "testnet":
      return (
        <Status tone="ok" label="Network: QoreChain testnet (qorechain-diana)">
          QoreX reports EVM chain id <code>{network.evmChainId}</code> (9800).
        </Status>
      );
    case "mainnet":
      return (
        <Status tone="bad" label="Wrong network: QoreX is on QoreChain mainnet">
          QoreX reports EVM chain id <code>{network.evmChainId}</code> (9801, qorechain-vladi). VeriQX only works on the
          testnet. In the QoreX extension, click the version number 7 times to open Developer mode, then choose "Switch
          to testnet (diana)". In the QoreX app: Settings, "Use testnet (developers)".
        </Status>
      );
    case "other":
      return (
        <Status tone="bad" label="Wrong network: not QoreChain testnet">
          QoreX reports EVM chain id <code>{network.evmChainId}</code>. Switch QoreX to the testnet (diana).
        </Status>
      );
    case "unavailable":
      return (
        <Status tone="warn" label="Network: could not be checked">
          VeriQX could not read the network selected in QoreX. This is not a pass or a fail.
          <Technical text={network.detail} />
        </Status>
      );
  }
}

export function WalletPanel(): JSX.Element {
  const [wallet, setWallet] = useState<WalletState>({ kind: "idle" });
  const [network, setNetwork] = useState<NetworkReading | null>(null);
  const [installed, setInstalled] = useState<boolean>(() => isQorexAvailable());

  const connected = wallet.kind === "connected";

  const refreshNetwork = useCallback(async () => {
    setNetwork(null);
    setNetwork(await readQorexNetwork());
  }, []);

  // QoreX emits no account or network change events yet, so re-read the network
  // (a read that never prompts) when the user returns to this tab.
  useEffect(() => {
    if (!connected) return;
    const onFocus = (): void => void refreshNetwork();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [connected, refreshNetwork]);

  async function connect(): Promise<void> {
    setInstalled(isQorexAvailable());
    setWallet({ kind: "connecting" });
    const result = await connectQorex();
    setWallet(result);
    if (result.kind === "not-installed") setInstalled(false);
    if (result.kind === "connected") await refreshNetwork();
  }

  function disconnect(): void {
    // QoreX documents no disconnect method: this forgets the account in VeriQX only.
    setWallet({ kind: "idle" });
    setNetwork(null);
  }

  return (
    <section style={{ marginTop: "1.5rem" }} aria-labelledby="wallet-heading">
      <h2 id="wallet-heading">QoreX wallet</h2>
      <p style={{ color: "#555", margin: 0 }}>
        Testnet only. Use a throwaway QoreX testnet wallet. VeriQX never asks for your seed phrase or private key.
      </p>

      {!connected ? (
        <div style={{ marginTop: "0.75rem" }}>
          <button onClick={connect} disabled={wallet.kind === "connecting"}>
            {wallet.kind === "connecting" ? "Waiting for QoreX approval…" : "Connect QoreX"}
          </button>
        </div>
      ) : (
        <div style={{ marginTop: "0.75rem", display: "flex", gap: "0.5rem" }}>
          <button onClick={() => void refreshNetwork()}>Re-check network</button>
          <button onClick={disconnect}>Disconnect</button>
        </div>
      )}

      {wallet.kind === "idle" && !installed && (
        <Status tone="warn" label="QoreX not detected in this page yet">
          If QoreX is installed, click Connect to check again. Otherwise install the QoreX browser extension and reload.
        </Status>
      )}
      {wallet.kind === "not-installed" && (
        <Status tone="bad" label="QoreX wallet not found">
          Install the QoreX extension (Chrome or Firefox) or open this page in the QoreX app, then reload this page.
        </Status>
      )}
      {wallet.kind === "rejected" && (
        <Status tone="warn" label="Connection request was declined in QoreX">
          Nothing was connected. Click Connect QoreX and approve the request to continue.
          <Technical text={wallet.detail} />
        </Status>
      )}
      {wallet.kind === "error" && (
        <Status tone="bad" label="QoreX could not connect">
          The wallet returned an error. Check that QoreX is unlocked and set to the testnet ({REQUIRED_CHAIN_ID}), then try
          again.
          <Technical text={wallet.detail} />
        </Status>
      )}
      {wallet.kind === "connected" && (
        <>
          <Status tone="ok" label="Connected to QoreX">
            Address (from QoreX): <code style={{ wordBreak: "break-all" }}>{wallet.address}</code>
            <br />
            Key type reported by QoreX: <code>{wallet.algo}</code>
          </Status>
          <NetworkStatus network={network} />
        </>
      )}
    </section>
  );
}
