// QoreX wallet state (connect, disconnect, network) and its status displays.
// Logic unchanged from the original WalletPanel; it now lives in a hook so the
// overview tiles, diagnostics and verification can share one source of truth.
import { useCallback, useEffect, useState } from "react";

import {
  REQUIRED_CHAIN_ID,
  connectQorex,
  isQorexAvailable,
  readQorexNetwork,
  type ConnectResult,
  type NetworkReading,
} from "./qorex.js";
import { Status, Technical, type Tone } from "./ui.js";

export type WalletState = { kind: "idle" } | { kind: "connecting" } | ConnectResult;

export interface WalletApi {
  wallet: WalletState;
  network: NetworkReading | null;
  installed: boolean;
  /** The connected address from QoreX getKey(), or null. */
  address: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  refreshNetwork: () => Promise<void>;
}

export function useWallet(): WalletApi {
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

  return {
    wallet,
    network,
    installed,
    address: wallet.kind === "connected" ? wallet.address : null,
    connect,
    disconnect,
    refreshNetwork,
  };
}

/** One-word network summary for pills and tiles. */
export function networkSummary(network: NetworkReading | null, connected: boolean): { tone: Tone | "loading"; text: string } {
  if (!connected) return { tone: "info", text: "Not connected" };
  if (!network) return { tone: "loading", text: "Checking" };
  switch (network.kind) {
    case "testnet":
      return { tone: "ok", text: "qorechain-diana" };
    case "mainnet":
      return { tone: "bad", text: "Mainnet: wrong network" };
    case "other":
      return { tone: "bad", text: "Wrong network" };
    case "unavailable":
      return { tone: "warn", text: "Not checked" };
  }
}

export function NetworkStatus({ network }: { network: NetworkReading | null }): JSX.Element {
  if (!network) return <Status tone="progress" label="Network: checking…" />;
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

/** Connection problems and hints, shown while not connected. */
export function WalletNotices({ wallet, installed }: { wallet: WalletState; installed: boolean }): JSX.Element | null {
  if (wallet.kind === "idle" && !installed) {
    return (
      <Status tone="warn" label="QoreX not detected in this page yet">
        If QoreX is installed, click Connect to check again. Otherwise install the QoreX browser extension and reload.
      </Status>
    );
  }
  if (wallet.kind === "not-installed") {
    return (
      <Status tone="bad" label="QoreX wallet not found">
        Install the QoreX extension (Chrome or Firefox) or open this page in the QoreX app, then reload this page.
      </Status>
    );
  }
  if (wallet.kind === "rejected") {
    return (
      <Status tone="warn" label="Connection request was declined in QoreX">
        Nothing was connected. Click Connect QoreX and approve the request to continue.
        <Technical text={wallet.detail} />
      </Status>
    );
  }
  if (wallet.kind === "error") {
    return (
      <Status tone="bad" label="QoreX could not connect">
        The wallet returned an error. Check that QoreX is unlocked and set to the testnet ({REQUIRED_CHAIN_ID}), then try
        again.
        <Technical text={wallet.detail} />
      </Status>
    );
  }
  return null;
}
