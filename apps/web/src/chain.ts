// Read-only QoreChain REST checks. Nothing here signs or broadcasts.
// Endpoints and response fields: INTEGRATION_NOTES.md sections 3 and 4.
// `rest` is the REST base: "/lcd" in the browser (the starter's proxy).

/** 1 QOR = 1,000,000 uqor (docs.qorechain.io). */
export const NATIVE_DENOM = "uqor";
const UQOR_DECIMALS = 6;
const TIMEOUT_MS = 10_000;

/** A qor1... bech32 address (lowercase charset). Checked before it goes into a URL path. */
const QOR_ADDRESS = /^qor1[02-9ac-hj-np-z]{38,58}$/;

export function isQorAddress(address: string): boolean {
  return QOR_ADDRESS.test(address);
}

export type BalanceCheck =
  | { kind: "ok"; uqor: string; qor: string }
  | { kind: "failed"; detail: string };

export type PqcKeyCheck =
  | {
      kind: "registered";
      algorithmName: string;
      keyType: string;
      publicKeyBytes: number;
      createdAtHeight: string;
      possessionProven: boolean | null;
    }
  | { kind: "not-registered" }
  | { kind: "failed"; detail: string };

type Fetched = { ok: true; status: number; body: unknown } | { ok: false; detail: string };

async function getJson(url: string): Promise<Fetched> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { accept: "application/json" } });
    let body: unknown = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }
    return { ok: true, status: res.status, body };
  } catch (e) {
    const aborted = e instanceof Error && e.name === "AbortError";
    return { ok: false, detail: aborted ? `No answer from QoreChain within ${TIMEOUT_MS / 1000} s.` : String(e) };
  } finally {
    clearTimeout(timer);
  }
}

function httpFailure(status: number, body: unknown): string {
  const msg = (body as { message?: unknown } | null)?.message;
  return `HTTP ${status}${typeof msg === "string" ? `: ${msg}` : ""}`;
}

/** Integer uqor string -> QOR string, exact (no floating point). */
export function formatQor(uqor: string): string {
  const v = BigInt(uqor);
  const unit = 10n ** BigInt(UQOR_DECIMALS);
  const whole = (v / unit).toLocaleString("en-US");
  const frac = (v % unit).toString().padStart(UQOR_DECIMALS, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : whole;
}

/** GET /cosmos/bank/v1beta1/balances/{address}/by_denom?denom=uqor -> { balance: { denom, amount } } */
export async function checkBalance(rest: string, address: string): Promise<BalanceCheck> {
  if (!isQorAddress(address)) return { kind: "failed", detail: "The wallet address is not a valid qor1... address." };
  const r = await getJson(`${rest}/cosmos/bank/v1beta1/balances/${address}/by_denom?denom=${NATIVE_DENOM}`);
  if (!r.ok) return { kind: "failed", detail: r.detail };
  if (r.status !== 200) return { kind: "failed", detail: httpFailure(r.status, r.body) };
  const bal = (r.body as { balance?: { denom?: unknown; amount?: unknown } } | null)?.balance;
  if (!bal || bal.denom !== NATIVE_DENOM || typeof bal.amount !== "string" || !/^\d+$/.test(bal.amount)) {
    return { kind: "failed", detail: `Unexpected balance response: ${JSON.stringify(r.body).slice(0, 300)}` };
  }
  return { kind: "ok", uqor: bal.amount, qor: formatQor(bal.amount) };
}

/** GET /qorechain/pqc/v1/account/{address} -> { found: boolean, account: {...} | null } */
export async function checkPqcKey(rest: string, address: string): Promise<PqcKeyCheck> {
  if (!isQorAddress(address)) return { kind: "failed", detail: "The wallet address is not a valid qor1... address." };
  const r = await getJson(`${rest}/qorechain/pqc/v1/account/${address}`);
  if (!r.ok) return { kind: "failed", detail: r.detail };
  if (r.status !== 200) return { kind: "failed", detail: httpFailure(r.status, r.body) };
  const body = r.body as { found?: unknown; account?: Record<string, unknown> | null } | null;
  if (body?.found === false) return { kind: "not-registered" };
  const acc = body?.account;
  if (body?.found !== true || !acc || acc.address !== address || typeof acc.public_key !== "string") {
    return { kind: "failed", detail: `Unexpected PQ key response: ${JSON.stringify(r.body).slice(0, 300)}` };
  }
  let publicKeyBytes = 0;
  try {
    publicKeyBytes = atob(acc.public_key).length;
  } catch {
    publicKeyBytes = 0;
  }
  return {
    kind: "registered",
    algorithmName: String(acc.algorithm_name ?? acc.algorithm_id ?? "unknown"),
    keyType: String(acc.key_type ?? "unknown"),
    publicKeyBytes,
    createdAtHeight: String(acc.created_at_height ?? "unknown"),
    possessionProven: typeof acc.possession_proven === "boolean" ? acc.possession_proven : null,
  };
}
