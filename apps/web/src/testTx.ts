// The one transaction VeriQX sends: a tiny self-transfer, signed and broadcast by QoreX.
// QoreX shows it to the user, sets the fee, adds the hybrid secp256k1 + ML-DSA-87
// signature and broadcasts (qorexSignAndBroadcast, @qorechain/qorex-types 0.1.0).
// VeriQX does no signing. Call only from an explicit user click.
import { qorexSignAndBroadcast, isQorexIntegrationError, type QorexSignAndBroadcastResult } from "@qorechain/qorex-types";
import { MsgSend } from "cosmjs-types/cosmos/bank/v1beta1/tx";

import { NATIVE_DENOM, formatQor, isQorAddress } from "./chain.js";
import { REQUIRED_CHAIN_ID } from "./qorex.js";

/** 0.001 QOR to yourself, as in the official Workshop 4 walkthrough. The network fee is extra. */
export const TEST_AMOUNT_UQOR = "1000";
export const TEST_AMOUNT_QOR = formatQor(TEST_AMOUNT_UQOR);
export const TEST_MEMO = "VeriQX hybrid signature test";

export type SubmitResult =
  | { kind: "submitted"; result: QorexSignAndBroadcastResult }
  | { kind: "rejected"; detail: string }
  | { kind: "pqc-key-missing"; detail: string }
  | { kind: "not-installed" }
  | { kind: "error"; detail: string; code: unknown };

function details(e: unknown): { message: string; code: unknown; reason: unknown } {
  if (typeof e !== "object" || e === null) return { message: String(e), code: undefined, reason: undefined };
  const o = e as { message?: unknown; code?: unknown; data?: { reason?: unknown }; reason?: unknown };
  return {
    message: typeof o.message === "string" ? o.message : String(e),
    code: o.code,
    reason: o.reason ?? o.data?.reason,
  };
}

/** Encoded MsgSend from `address` to itself. Protobuf serialization only, no cryptography. */
export function selfSendMessage(address: string): { typeUrl: string; value: Uint8Array } {
  return {
    typeUrl: "/cosmos.bank.v1beta1.MsgSend",
    value: MsgSend.encode({
      fromAddress: address,
      toAddress: address,
      amount: [{ denom: NATIVE_DENOM, amount: TEST_AMOUNT_UQOR }],
    }).finish(),
  };
}

export async function submitTestTransaction(address: string): Promise<SubmitResult> {
  if (!isQorAddress(address)) return { kind: "error", detail: "The wallet address is not a valid qor1... address.", code: undefined };
  try {
    const result = await qorexSignAndBroadcast({
      chainId: REQUIRED_CHAIN_ID,
      messages: [selfSendMessage(address)],
      memo: TEST_MEMO,
    });
    return { kind: "submitted", result };
  } catch (e) {
    if (isQorexIntegrationError(e, "QOREX_NOT_INSTALLED")) return { kind: "not-installed" };
    const d = details(e);
    // Codes from docs.qorechain.io/qorex/dapp-integration: 4001 refused, 4100 unauthorised (reason pqc-key-missing).
    if (d.code === 4001) return { kind: "rejected", detail: d.message };
    if (d.code === 4100 && d.reason === "pqc-key-missing") return { kind: "pqc-key-missing", detail: d.message };
    return { kind: "error", detail: d.message, code: d.code };
  }
}
