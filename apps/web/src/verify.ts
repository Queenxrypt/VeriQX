// Read a transaction back from QoreChain and decide, from the chain's own answer,
// whether its hybrid signature was verified. Read-only. INTEGRATION_NOTES.md section 5.
//
// Rule: "verified" only when the lookup returned the transaction that was asked for
// (tx_response.txhash equals the requested hash), tx_response.code is 0, and a
// pqc_hybrid_verify event has status exactly "verified" for the expected signer.
// Without an expected signer the result is "verified-signer-not-compared", never "verified".

const TX_HASH = /^[0-9A-F]{64}$/;
const SUCCESS_STATUS = "verified";
const TIMEOUT_MS = 10_000;

/** Cosmos SDK gRPC "NotFound": the body QoreChain returns with HTTP 404 for an unknown or not-yet-indexed tx. */
const GRPC_NOT_FOUND = 5;

/** Upper-case 64-hex hash, or null. Checked before it goes into a URL path. */
export function normalizeTxHash(input: string): string | null {
  const h = input.trim().replace(/^0x/i, "").toUpperCase();
  return TX_HASH.test(h) ? h : null;
}

export interface Evidence {
  hash: string;
  height: string;
  time: string;
  code: number;
  codespace: string;
  rawLog: string;
  messageTypes: string[];
  memo: string;
  /** pqc_hybrid_verify events, attributes flattened. */
  hybridEvents: Array<Record<string, string>>;
  /** PQCHybridSignature extension, if the transaction carries one. */
  pqcExtensionType: string | null;
  pqcSignatureBytes: number;
  classicalSignatureBytes: number;
}

export type Verdict =
  | { kind: "verified"; evidence: Evidence }
  | { kind: "execution-failed"; evidence: Evidence; hint: string | null }
  | { kind: "event-missing"; evidence: Evidence; isKeyRegistration: boolean }
  | { kind: "event-not-success"; evidence: Evidence; statuses: string[] }
  | { kind: "signer-mismatch"; evidence: Evidence; expected: string; found: string[] }
  /** Chain verified a hybrid signature, but there was no wallet address to compare the signer with. */
  | { kind: "verified-signer-not-compared"; evidence: Evidence; signers: string[] }
  /** The lookup answered with a different transaction than the one requested. */
  | { kind: "hash-mismatch"; requested: string; returned: string }
  | { kind: "unreadable"; detail: string };

export type Lookup =
  | { kind: "found"; body: unknown }
  | { kind: "not-found" } // HTTP 404 with body code 5: not in a block (or not indexed) yet
  | { kind: "failed"; detail: string };

/** GET /cosmos/tx/v1beta1/txs/{HASH}. `hash` must come from normalizeTxHash. */
export async function lookupTx(rest: string, hash: string): Promise<Lookup> {
  if (!TX_HASH.test(hash)) return { kind: "failed", detail: "Not a 64-character hex transaction hash." };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${rest}/cosmos/tx/v1beta1/txs/${hash}`, { signal: ctrl.signal, headers: { accept: "application/json" } });
    let body: unknown = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }
    if (res.status === 200) return { kind: "found", body };
    const msg = (body as { message?: unknown } | null)?.message;
    // Only QoreChain's own "tx not found" answer means pending. Any other 404 (for example a
    // missing /lcd route on the host) is a lookup failure, not a pending transaction.
    if (res.status === 404 && (body as { code?: unknown } | null)?.code === GRPC_NOT_FOUND) return { kind: "not-found" };
    if (res.status === 404) {
      return { kind: "failed", detail: `HTTP 404 that is not QoreChain's "tx not found" answer${typeof msg === "string" ? `: ${msg}` : ""}` };
    }
    return { kind: "failed", detail: `HTTP ${res.status}${typeof msg === "string" ? `: ${msg}` : ""}` };
  } catch (e) {
    const aborted = e instanceof Error && e.name === "AbortError";
    return { kind: "failed", detail: aborted ? `No answer from QoreChain within ${TIMEOUT_MS / 1000} s.` : String(e) };
  } finally {
    clearTimeout(timer);
  }
}

function b64Bytes(s: unknown): number {
  if (typeof s !== "string" || !s) return 0;
  try {
    return atob(s).length;
  } catch {
    return 0;
  }
}

type Attr = { key?: unknown; value?: unknown };
type Ev = { type?: unknown; attributes?: Attr[] };

/** Documented pqc codespace refusals (docs.qorechain.io key-binding / post-quantum-signing). */
function pqcHint(codespace: string, code: number): string | null {
  if (codespace !== "pqc") return null;
  if (code === 20) return "The chain requires a hybrid signature, and this transaction carried no post-quantum signature.";
  if (code === 21) return "The ML-DSA-87 (post-quantum) half of the signature did not verify against the account's registered key.";
  if (code >= 230 && code <= 234) return "The chain refused the account's post-quantum key (key-integrity check).";
  return null;
}

/**
 * Decide from a real lookup body. `requestedHash` is the hash that was looked up (from normalizeTxHash).
 * `expectedSigner` is the connected address, or null when no wallet is connected.
 */
export function evaluateTx(body: unknown, requestedHash: string, expectedSigner: string | null): Verdict {
  const b = body as { tx_response?: Record<string, unknown>; tx?: Record<string, any> } | null;
  const r = b?.tx_response;
  const tx = b?.tx;
  if (!r || !tx || typeof r.code !== "number" || typeof r.txhash !== "string") {
    return { kind: "unreadable", detail: `Unexpected lookup response: ${JSON.stringify(body).slice(0, 300)}` };
  }
  const returned = r.txhash.toUpperCase();
  if (!TX_HASH.test(requestedHash) || returned !== requestedHash) {
    return { kind: "hash-mismatch", requested: requestedHash, returned: r.txhash };
  }
  const events = (Array.isArray(r.events) ? r.events : []) as Ev[];
  const hybridEvents = events
    .filter((e) => e.type === "pqc_hybrid_verify")
    .map((e) => Object.fromEntries((e.attributes ?? []).map((a) => [String(a.key), String(a.value)])));
  const body_ = tx.body ?? {};
  const ext = [...(body_.extension_options ?? []), ...(body_.non_critical_extension_options ?? [])] as Array<Record<string, unknown>>;
  const pqcExt = ext.find((x) => String(x["@type"]).includes("PQCHybridSignature"));
  const messageTypes = ((body_.messages ?? []) as Array<Record<string, unknown>>).map((m) => String(m["@type"]));

  const evidence: Evidence = {
    hash: r.txhash,
    height: String(r.height ?? ""),
    time: String(r.timestamp ?? ""),
    code: r.code,
    codespace: String(r.codespace ?? ""),
    rawLog: String(r.raw_log ?? ""),
    messageTypes,
    memo: String(body_.memo ?? ""),
    hybridEvents,
    pqcExtensionType: pqcExt ? String(pqcExt["@type"]) : null,
    pqcSignatureBytes: b64Bytes(pqcExt?.pqc_signature),
    classicalSignatureBytes: b64Bytes(tx.signatures?.[0]),
  };

  if (r.code !== 0) return { kind: "execution-failed", evidence, hint: pqcHint(evidence.codespace, r.code) };
  if (hybridEvents.length === 0) {
    return { kind: "event-missing", evidence, isKeyRegistration: messageTypes.some((t) => t.includes("MsgRegisterPQCKey")) };
  }
  const verifiedFor = hybridEvents.filter((e) => e.status === SUCCESS_STATUS).map((e) => e.address ?? "");
  if (verifiedFor.length === 0) {
    return { kind: "event-not-success", evidence, statuses: hybridEvents.map((e) => e.status ?? "(no status)") };
  }
  if (!expectedSigner) return { kind: "verified-signer-not-compared", evidence, signers: verifiedFor };
  if (!verifiedFor.includes(expectedSigner)) {
    return { kind: "signer-mismatch", evidence, expected: expectedSigner, found: verifiedFor };
  }
  return { kind: "verified", evidence };
}
