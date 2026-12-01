// QoreX wallet connection, using only what @qorechain/qorex-types 0.1.0 documents
// (see INTEGRATION_NOTES.md section 2). No signing happens in this file.
import {
  QORECHAIN_TESTNET_CHAIN_ID,
  discoverQorexEip1193,
  findQorexEip1193,
  getQorexNative,
  isQorexIntegrationError,
  type QorexEip1193Provider,
} from "@qorechain/qorex-types";

/** The only network VeriQX works with: the QoreChain testnet (native chain id). */
export const REQUIRED_CHAIN_ID = QORECHAIN_TESTNET_CHAIN_ID; // "qorechain-diana"

/** EVM chain ids QoreX reports from eth_chainId (qorex-types QorexEip1193Provider docs). */
const EVM_CHAIN_TESTNET = "0x2648"; // 9800, qorechain-diana
const EVM_CHAIN_MAINNET = "0x2649"; // 9801, qorechain-vladi

export type ConnectResult =
  | { kind: "connected"; address: string; algo: string }
  | { kind: "not-installed" }
  | { kind: "rejected"; detail: string }
  | { kind: "error"; detail: string };

/** What QoreX says is selected in the wallet. "unavailable" is NOT the same as "wrong". */
export type NetworkReading =
  | { kind: "testnet"; evmChainId: string }
  | { kind: "mainnet"; evmChainId: string }
  | { kind: "other"; evmChainId: string }
  | { kind: "unavailable"; detail: string };

/** True when the QoreX native provider is injected in this page. Passive: no prompt. */
export function isQorexAvailable(): boolean {
  return getQorexNative() !== undefined;
}

function describe(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (typeof e === "object" && e !== null && typeof (e as { message?: unknown }).message === "string") {
    return (e as { message: string }).message;
  }
  return String(e);
}

/** EIP-1193 user rejection is code 4001 (docs.qorechain.io/qorex/dapp-integration). */
function isUserRejection(e: unknown): boolean {
  return typeof e === "object" && e !== null && (e as { code?: unknown }).code === 4001;
}

/**
 * Connect through the official approval flow: enable() asks the user to connect
 * the site, then getKey() returns the active account. Only call this from a click.
 */
export async function connectQorex(): Promise<ConnectResult> {
  const native = getQorexNative();
  if (!native) return { kind: "not-installed" };
  try {
    await native.enable(REQUIRED_CHAIN_ID);
    const key = await native.getKey(REQUIRED_CHAIN_ID);
    return { kind: "connected", address: key.bech32Address, algo: key.algo };
  } catch (e) {
    if (isQorexIntegrationError(e, "QOREX_NOT_INSTALLED")) return { kind: "not-installed" };
    if (isUserRejection(e)) return { kind: "rejected", detail: describe(e) };
    return { kind: "error", detail: describe(e) };
  }
}

async function qorexEvmProvider(): Promise<QorexEip1193Provider | undefined> {
  return findQorexEip1193() ?? (await discoverQorexEip1193({ timeoutMs: 500 }));
}

/**
 * Read the network selected in QoreX. The native provider has no chain query, so
 * this uses QoreX's EVM provider eth_chainId, which reports the wallet's selected
 * network and answers while locked (qorex-types docs). Never prompts the user.
 */
export async function readQorexNetwork(): Promise<NetworkReading> {
  let provider: QorexEip1193Provider | undefined;
  try {
    provider = await qorexEvmProvider();
  } catch (e) {
    return { kind: "unavailable", detail: describe(e) };
  }
  if (!provider) {
    return { kind: "unavailable", detail: "QoreX did not announce its EVM provider (EIP-6963), so the network could not be read." };
  }
  try {
    const raw = await provider.request({ method: "eth_chainId" });
    if (typeof raw !== "string") {
      return { kind: "unavailable", detail: `Unexpected eth_chainId answer: ${JSON.stringify(raw)}` };
    }
    const id = raw.toLowerCase();
    if (id === EVM_CHAIN_TESTNET) return { kind: "testnet", evmChainId: raw };
    if (id === EVM_CHAIN_MAINNET) return { kind: "mainnet", evmChainId: raw };
    return { kind: "other", evmChainId: raw };
  } catch (e) {
    return { kind: "unavailable", detail: describe(e) };
  }
}
