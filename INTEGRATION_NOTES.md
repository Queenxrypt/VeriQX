# VeriQX integration notes

Researched 2026-11-30. Each fact has a source. **UNKNOWN** marks anything official sources do not settle.

Sources (copies of the code are under `reference/`):

- **[EX]** `reference/build-before-qday` (github.com/qorechain/build-before-qday, commit `e8e7b93`, 2026-11-27)
  - **[HI]** `workshop-1/03-hybrid-inspector/src/App.tsx`, `vite.config.ts`, `README.md`
  - **[DM]** `workshop-4/03-qorex-developer-mode/README.md`
- **[QT]** `reference/npm/qt/package` = npm `@qorechain/qorex-types@0.1.0` (`dist/index.d.ts`, `dist/index.js`, `README.md`)
- **[CQD]** `reference/npm/cqd/package` = npm `create-qorechain-dapp@0.14.0` (`README.md`, `dist/index.js`, `templates/fullstack-web/*`)
- **[DOCS]** docs.qorechain.io (v3.2.6): `/build-before-qday/overview/`, `/prerequisites/`, `/workshop-1/`, `/qorex/dapp-integration`, `/build-before-qday/key-binding`
- **[LIVE]** Read-only GET requests to `https://api-testnet.qore.host` made on 2026-11-30. The saved responses are in `reference/live/`.

## 1. Starter

- Scaffolder: `create-qorechain-dapp` 0.14.0 (latest on npm). Workshop 1 docs say it was checked with 0.14.0.
- Templates [CQD README]: `evm-solidity`, `fullstack-web`, `rollup-app`, `foundry`, `hardhat`, `viem-wagmi`, `cosmwasm`.
- Flags [CQD README]: `-t/--template`, `--network testnet|mainnet`, `--package-manager pnpm|npm|yarn`, `-y`, `--no-install`.
- `--network testnet` rewrites `.env`. For example, `QORE_REST_PROXY_TARGET` becomes `https://api-testnet.qore.host` [CQD `dist/index.js:838-853`].
- Workshop 1 uses `npx create-qorechain-dapp@latest qday-demo -t hardhat --network testnet --package-manager pnpm` [DOCS workshop-1].
- **Best fit for VeriQX: `fullstack-web`** (Vite + React + TS + `@qorechain/sdk`, with an `/lcd` proxy). The Hybrid Inspector is built on this template. Its `package.json` description is identical to the template's.
- Submission rule [DOCS overview FAQ]:
  - Put the generated output in its own folder (example: `apps/web`) and keep its structure.
  - Connect QoreX and send the hybrid-signed transaction from it.
  - Name the folder and the command in the README.
  - Jurors check by hand. Moving SDK calls into an existing app does not on its own count as using the starter.

## 2. QoreX native provider (`window.qorex.native`)

Use the native lane. Hybrid signing happens only there; the page never holds the ML-DSA-87 key.

| Need | Confirmed call | Source |
|---|---|---|
| Detect | `getQorexNative()` returns the provider, or `undefined` if `window.qorex.native` is missing or has no `getKey`/`signDirect` functions. `isQorexInstalled()` also exists. | [QT] `index.js:148-157` |
| Capability | `hasCapability(native, "signAndBroadcast")`: is the string in `native.capabilities` | [QT] `index.js:158-161`, README |
| Connect | `await native.enable("qorechain-diana")` asks the user to connect the site and resolves `null` | [QT] `index.d.ts`, [HI] `App.tsx:161` |
| Address | `(await native.getKey("qorechain-diana")).bech32Address` gives a `qor1...` address. `getKey` also returns `algo`, `pubKey`, `address` (20 bytes) and `name` ("QoreX"). | [QT] `QorexKey`, [HI] `App.tsx:162-163` |
| Send | `qorexSignAndBroadcast({ chainId, messages: [{ typeUrl, value }], memo?, gasLimit? })` | [QT] `index.js:164-174`, [HI] `App.tsx:178-182` |
| Result | `{ txHash: string /*hex*/, code: number /*0 = ok*/, height?: number, shield: "shielded"\|"pending"\|"downgraded"\|"classical" }` | [QT] `QorexSignAndBroadcastResult` |
| Accounts | `native.listAccounts()` (requires the `listAccounts` capability) | [QT] |

`signAndBroadcast` request limits [QT, DOCS]:
- `chainId` must equal the network selected in QoreX.
- 1 to 32 messages. Each `value` is protobuf bytes (Uint8Array, number[] or base64).
- Memo of at most 256 UTF-8 bytes.
- `gasLimit` is clamped to 100,000–5,000,000 (default 400,000).
- QoreX shows the message, sets the fee, adds the secp256k1 + ML-DSA-87 signatures and broadcasts.
- QoreX refuses messages that manage the PQ key. A page cannot send those.

Test transaction used by [HI] `App.tsx:24-28,180`:
- A `MsgSend` with typeUrl `/cosmos.bank.v1beta1.MsgSend`, sending `uqor`.
- Its value is hand-encoded protobuf: field 1 = from, field 2 = to, field 3 = Coin{denom, amount}.
- The default is 1 QOR sent to self. Workshop 4 sends 0.001 QOR to self.
- This is ordinary serialization, not cryptography.

Errors:
- From `qorex-types`, with a stable `code`: `QorexIntegrationError` with `QOREX_NOT_INSTALLED` or `QOREX_NOT_SUPPORTED_YET` [QT].
- From QoreX, rethrown unchanged [QT]. Codes per [DOCS dapp-integration]:
  - `4001`: user refused
  - `4100`: unauthorised (reason `pqc-key-missing`)
  - `4200`: unsupported
  - `4902`: unknown chain
  - `-32602`: bad params
- For a non-QoreChain chain id, [QT] gives the message `"QoreX: unsupported chain <id>"`.
- **UNKNOWN:** whether QoreX 0.4.5 always sets `code` 4001 on the native lane. [QT] says refusals there are "plain messages". Classify by `code` first and keep the raw message for developers.

Network detection:
- The native lane has no "get active chain" method [QT].
- Documented option: the QoreX EVM provider `eth_chainId` returns `"0x2648"` (9800, testnet) or `"0x2649"` (9801, mainnet). It reports the network selected in the wallet and answers while the wallet is locked [QT `QorexEip1193Provider`]. Get the provider with `discoverQorexEip1193()` or `findQorexEip1193()`, which look for rdns `network.qore.qorex` [QT].
- Backstop: `signAndBroadcast` rejects when `chainId` ≠ the active network [QT, DOCS].
- A dApp cannot switch the network. The user switches QoreX to diana in Developer mode by clicking the version number 7 times, then "Switch to testnet (diana)" [DM, DOCS].

Disconnect and events:
- The native provider has no `disconnect` method and no account-change event [QT: "Not provided: ... a keystore-change event"].
- The EVM provider emits no `accountsChanged` or `chainChanged` events yet [QT].
- So "Disconnect" in VeriQX can only clear app state. To detect changes, re-read `getKey`/`eth_chainId` on focus or before each action. The guestbook uses `pollAccountsOnFocus` [EX `02-qday-guestbook/web/src/wagmi.ts`].

## 3. Balance

- `GET /cosmos/bank/v1beta1/balances/{addr}` returns `{ balances: [{denom, amount}] }`. Pick `denom === "uqor"`, where 1 QOR = 1,000,000 uqor [HI `App.tsx:146-147`, DOCS].
- `GET /cosmos/bank/v1beta1/balances/{addr}/by_denom?denom=uqor` returns `{ balance: {denom, amount} }` [LIVE].
- The starter's SDK route is `client.rest.getAllBalances(addr)` [CQD `fullstack-web/src/App.tsx:42`].
- **UNKNOWN:** the minimum balance needed for one test send. Fees are set by QoreX; the docs give a floor of 0.1 uqor per unit of gas. The SDK scripts use a fee of 100,000 uqor at 800,000 gas. A 400k-gas default is about 0.04 QOR. Avoid a hard pass/fail threshold, or label any threshold as an estimate.

## 4. PQ key registration

- `GET /qorechain/pqc/v1/account/{addr}` [HI `App.tsx:149-150`, DOCS key-binding, LIVE]:
  - Registered: `{ found: true, account: { address, public_key /*2592 B*/, algorithm_id: 1, algorithm_name: "dilithium5", ecdsa_pubkey, key_type: "hybrid", created_at_height, migration_public_key, migration_algorithm_id, classical_key_source, possession_proven } }`
  - Not registered: `{ "found": false, "account": null }`, still HTTP 200 [LIVE, `reference/live/pqc_unregistered.json`].
  - An invalid address returns HTTP 400 `{code:3, message:"invalid bech32 address..."}` [LIVE].
- QoreX registers the key automatically on the first send [HI, DOCS]. So "not registered" is a warning for a new account, not a blocker.
- Without a key, transactions fail with `account has no PQC key and classical fallback is disabled` [DOCS].

## 5. Transaction lookup and verification

`GET https://api-testnet.qore.host/cosmos/tx/v1beta1/txs/{HASH}` [DOCS, HI, LIVE].

Live sample: tx `261B90C5…7549`, saved in `reference/live/tx_sample.json`.
- Top-level keys: `tx`, `tx_response`.
- `tx_response.code`: `0` means execution succeeded. On failure, use `codespace` and `raw_log`.
- `tx_response.height`, `txhash` and `timestamp` are present.
- `tx_response.events[]` carries `{type, attributes:[{key, value, index}]}`. Attribute values are plain strings, not base64.
- The verdict event:
  `{"type":"pqc_hybrid_verify","attributes":[{"key":"address","value":"qor1…"},{"key":"algorithm_id","value":"dilithium5"},{"key":"status","value":"verified"}]}`
- A separate `pqc_verify` event is present too (`status: "algorithm_active"`, `hybrid_mode: "required"`). Do not use it as the verdict.
- `tx.body.extension_options[0]`: `{"@type":"/qorechain.pqc.v1.PQCHybridSignature","algorithm_id":1,"pqc_signature":"<base64, 4627 bytes>","pqc_public_key":null}`. [HI] also checks `non_critical_extension_options`.
- `tx.signatures[0]`: a 64-byte classical signature.
- `auth_info.signer_infos[0].public_key["@type"]`: for example `/cosmos.evm.crypto.v1.ethsecp256k1.PubKey`.

Lookup responses [LIVE]:
- Well-formed unknown hash: HTTP 404 `{code:5, message:"tx not found: …"}`. Right after broadcast this means "not indexed yet", so treat it as pending and poll. [HI] polls 15 × 2 s.
- Malformed hash: HTTP 500. Validate `^[0-9A-F]{64}$` client-side before calling, as [HI] does at `App.tsx:197-198`.
- A lowercase hash also works (HTTP 200).

**VeriQX verdict rule** (stricter than [HI] `App.tsx:213-214`, same evidence):
- Verified only when the HTTP status is 200, `tx_response.code === 0`, a `pqc_hybrid_verify` event exists, and its `status === "verified"`.
- Show `address` as evidence and match it to the connected wallet.
- Report the `PQCHybridSignature` extension and its 4,627-byte size as supporting evidence, not as the verdict.

Open questions on the verdict:
- **UNKNOWN:** which non-success `status` values exist. None are documented. Show any non-`verified` value verbatim as "hybrid verification not confirmed (status: X)".
- **UNKNOWN:** whether a failed hybrid check ever reaches a block. A failed check is probably rejected before the block (CheckTx/ante), in which case QoreX's broadcast fails and no tx exists. This is unverified.

Explorer:
- [HI] `App.tsx:8-9` links `https://explore.qore.network/tx/{HASH}` (the user must switch to Testnet) and `https://dashboard.qorechain.io/explorer/tx/{HASH}`.
- The docs name only the explorer host. The URL pattern comes from official example code, not from a documented spec.

## 6. CORS and deployment

- Docs [DOCS prerequisites], [HI] and [CQD] all say the public REST endpoint sends **no** CORS headers, so the browser must use the `/lcd` proxy.
- **Discrepancy [LIVE 2026-11-30]:** both GET and OPTIONS now return `Access-Control-Allow-Origin: *`.
- Plan: follow the template anyway. The browser calls `/lcd/...` and Vite dev/preview forwards it to `QORE_REST_PROXY_TARGET`. Do not depend on CORS staying open.
- Production needs the same forward. The template says "serve the app behind a proxy that forwards `/lcd`". Use a host rewrite such as Vercel/Netlify `/lcd/:path* → https://api-testnet.qore.host/:path*`.
- The rewrite has a fixed target, so the user cannot choose where it fetches from. The only paths built from user input are a hex-validated tx hash and a bech32 address taken from the wallet. No third-party proxy.

## 7. Unresolved questions and risks

1. **pnpm is not installed** here (Node 24.20, npm 12.0.2 are). The docs and examples use pnpm. Choose: enable pnpm via corepack, or scaffold with `--package-manager npm`.
2. **Starter template choice:** `fullstack-web` (recommended) versus `hardhat` (the one Workshop 1 uses live). Both are official.
3. **Docs and types disagree:**
   - [DOCS dapp-integration] lists `getOfflineSigner*`, `signArbitrary` and `verifyArbitrary`.
   - [QT 0.1.0] says `getOfflineSigner*` is not provided and `signArbitrary` is refused.
   - VeriQX needs none of them, so it avoids them.
4. **Coin-type caveat:** live testnet senders use `ethsecp256k1` (coin-60) keys. [QT] says `signDirect` refuses coin-60 accounts, but `signAndBroadcast` evidently works for them (live txs). This is not tested with our own wallet.
5. **`shield` vs on-chain verdict:** QoreX's `shield` value is the wallet's own claim. VeriQX will display it but decide only from the chain lookup.
6. **Faucet:** dashboard.qorechain.io/faucet needs sign-in and gives 100 QOR per 24 h. A user step.
7. **Not yet exercised with a real wallet:** connect, rejection codes, wrong-network behaviour of `enable`/`getKey` when QoreX is on mainnet, the real signAndBroadcast prompt and result.
