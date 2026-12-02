<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/brand/veriqx-logo-reversed.svg">
    <img src="apps/web/public/brand/veriqx-logo.svg" alt="VeriQX" width="300">
  </picture>
</p>

<h3 align="center">Verify hybrid signatures on QoreChain.</h3>

<p align="center">
  Send a new hybrid-signed transaction through QoreX, or look up an existing one,<br>
  and see what QoreChain actually recorded about its signature.
</p>

<p align="center">
  <a href="https://veriqxapp.xyz"><strong>Live app</strong></a> ·
  <a href="https://github.com/Queenxrypt/VeriQX">Repository</a> ·
  <a href="#getting-started">Getting started</a> ·
  <a href="#how-verification-works">How verification works</a> ·
  <a href="#reproducing-the-verification">Reproduce it</a>
</p>

---

VeriQX is a diagnostics and verification tool for the **QoreChain Diana testnet** (`qorechain-diana`, EVM chain ID 9800). It checks whether a **QoreX** wallet is ready to send post-quantum transactions, then shows whether QoreChain verified a transaction's hybrid **secp256k1 + ML-DSA-87** signature. It supports two workflows:

1. **Send and verify.** Approve a small hybrid-signed test transaction in QoreX. VeriQX reads it back from QoreChain and verifies it.
2. **Look up an existing transaction.** Paste any transaction hash to inspect its on-chain verification evidence. This is read-only: QoreX is never opened and no approval is requested.

It was built for QoreChain's [Build Before Q-Day](https://docs.qorechain.io/build-before-qday/overview/) hackathon, at the Quantum Pass level: an app that sends a hybrid post-quantum transaction and reads it back from the chain. The app is built on the official `create-qorechain-dapp` starter (see [Credits](#credits)).

**Live app:** <https://veriqxapp.xyz>

> [!IMPORTANT]
> VeriQX works on the QoreChain testnet only. Use a throwaway testnet wallet. Testnet QOR has no value, and VeriQX never asks for a seed phrase or private key.

![The VeriQX workspace showing "Hybrid signature verified on QoreChain" for the reference transaction, with its execution code, pqc_hybrid_verify status and signer match](docs/images/veriqx-verified.png)

<p align="center"><sub>The read-only lookup verifying the <a href="#reference-evidence">reference transaction</a> on Diana testnet with a real QoreX wallet connected, showing the chain's verdict and the evidence behind it.</sub></p>

## Contents

- [The problem](#the-problem)
- [What VeriQX does](#what-veriqx-does)
- [Features](#features)
- [How verification works](#how-verification-works)
- [Architecture](#architecture)
- [Technology](#technology)
- [Getting started](#getting-started)
- [Reproducing the verification](#reproducing-the-verification)
- [Scope and limitations](#scope-and-limitations)
- [Project structure](#project-structure)
- [Credits](#credits)
- [License](#license)

## The problem

On QoreChain, a transaction can carry two signatures: a classical secp256k1 signature and a post-quantum ML-DSA-87 signature. The chain checks both. But the signals a developer sees along the way don't prove that this happened:

- A wallet that **connects** says nothing about the post-quantum key.
- A wallet that **broadcasts** reports its own view, not the chain's.
- A **registered** post-quantum key only means the chain has the key on record.
- The first send from a new account is usually a **key registration**, which is signed with the classical key only.

The proof is in the chain's own transaction record: an execution code and a `pqc_hybrid_verify` event that names the signer and gives a status. Reading that record by hand means fetching raw JSON, finding the right event among many and checking several fields. And when something goes wrong, it means telling a wrong network apart from an empty balance, a missing key or a transaction that simply isn't indexed yet.

VeriQX does those checks for you, step by step, and shows the evidence behind every result.

## What VeriQX does

The two workflows side by side. Both apply exactly the same verification rule to QoreChain's answer.

| | **1. Send and verify** | **2. Look up an existing transaction** |
|---|---|---|
| **What you do** | Approve a small self-transfer in QoreX | Paste a transaction hash |
| **Wallet involvement** | QoreX signs and broadcasts after your approval | None. QoreX is never opened and no approval is requested. |
| **Transaction sent** | Yes: 0.001 QOR to your own address, plus the network fee | No. Read-only. |
| **Signer compared with** | Your connected address | Your connected address, if a wallet is connected |
| **Result** | QoreChain's verdict for the transaction QoreX just sent | QoreChain's verdict for the transaction you pasted |

Before you send anything, the **wallet diagnostics** check your connection, network, balance and post-quantum key. The diagnostics only read data; they never sign or send.

## Features

**Wallet readiness**
- **Connect and disconnect QoreX** through its own approval flow (`enable` and `getKey` on the native provider). Disconnect clears VeriQX's state; QoreX has no disconnect method for sites.
- **Network detection.** VeriQX reads the network selected in QoreX through its EVM provider (`eth_chainId`): `0x2648` (9800) is Diana testnet and `0x2649` (9801) is mainnet. If the network is wrong or can't be read, VeriQX says so and disables sending. The network is read again when you return to the tab.
- **Native QOR balance** from QoreChain, shown in QOR and in its base unit `uqor` (1 QOR = 1,000,000 uqor). A zero balance disables sending and links to the faucet. VeriQX doesn't assume any other minimum.
- **Post-quantum key registration** from QoreChain's PQC module: whether a key is on record, plus its algorithm, key type, size and registration block.

**Transactions**
- **User-approved hybrid test transaction.** A `MsgSend` of 1,000 uqor (0.001 QOR) to your own address, memo `VeriQX hybrid signature test`. QoreX sets the fee, signs and broadcasts.
- **Read-only lookup of any transaction hash.** The hash is checked to be 64 hexadecimal characters before any request is made.
- **On-chain readback.** The send workflow polls QoreChain up to 30 times, every 2 seconds. The lookup checks once and offers **Check again**.
- **Strict verdict with mandatory signer matching.** See [How verification works](#how-verification-works).
- **Evidence for every result:**
  - the transaction hash, with a copy button and an explorer link
  - the execution code, plus the codespace if it failed
  - the `pqc_hybrid_verify` status and algorithm
  - the signer and whether it matches your address
  - the block and time
  - the post-quantum and classical signature sizes
  - the message types and the memo
  - the raw JSON
- **Diagnostics in plain language.** Every state has its own explanation and next step: wallet not found, connection declined, wrong network, empty balance, key not registered, check unavailable, pending, failed, event missing, wrong signer and lookup failure. "Unknown" is never shown as "failed".

**Developer tools** (from the starter, kept working)
- **Balance lookup** for any `qor1…` address, listing every denomination (`client.rest.getAllBalances` from `@qorechain/sdk`).
- **Tokenomics overview**: the raw `qor_getTokenomicsOverview` response from the QoreChain EVM JSON-RPC.

The app has three pages, using hash routes: the landing page (`#/`), the workspace (`#/app`) and a brand reference page (`#/brand`).

## How verification works

### The sequence

```mermaid
sequenceDiagram
    actor You
    participant V as VeriQX
    participant Q as QoreX
    participant C as QoreChain REST API

    You->>V: Click "Send test transaction"
    V->>Q: qorexSignAndBroadcast(MsgSend, memo)
    Q->>You: Approval prompt
    You->>Q: Approve
    Note over Q: First send only: QoreX first registers your<br/>ML-DSA-87 key in a separate, classical-only transaction
    Q-->>V: Transaction hash of the hybrid-signed MsgSend
    loop Up to 30 times, every 2 seconds
        V->>C: GET /cosmos/tx/v1beta1/txs/{HASH}
        C-->>V: 404 with code 5 (not indexed yet) or 200 (found)
    end
    V->>V: evaluateTx(response, requested hash, your address)
    V-->>You: Verdict and evidence
```

1. You click **Send test transaction**. Nothing is sent without that click and your approval in QoreX.
2. QoreX signs the transaction and broadcasts it. VeriQX never handles keys or signatures.
3. VeriQX receives the transaction hash from QoreX and checks that it's 64 hexadecimal characters.
4. VeriQX fetches the transaction from QoreChain's REST API. A 404 whose body carries QoreChain's "tx not found" code (`code: 5`) means "not indexed yet" and is polled again. Any other error is reported as a lookup failure, never as "pending".
5. VeriQX applies the verdict rule below and shows the result with its evidence.

The existing-transaction lookup starts at step 4 with the hash you paste.

### The verdict rule

The rule is implemented in [`apps/web/src/verify.ts`](apps/web/src/verify.ts) (`evaluateTx`). The checks run in this order, and the first one that fails decides the result:

| # | Check | If it fails, VeriQX shows |
|---|---|---|
| 1 | The response is a readable transaction (`tx` and `tx_response`, with a numeric `code`) | *Could not read the chain's answer*: unknown, not a pass or a fail |
| 2 | `tx_response.txhash` equals the requested hash | *QoreChain returned a different transaction* |
| 3 | `tx_response.code` is exactly `0` | *Transaction failed on chain*, with an explanation for the documented `pqc` codespace codes 20, 21 and 230–234 |
| 4 | A `pqc_hybrid_verify` event is present | *Hybrid verification not found*. A key registration transaction is recognised and explained as such. |
| 5 | The event's `status` is exactly `verified` | *Hybrid verification did not succeed*, with the status shown as recorded |
| 6 | There is a connected wallet to compare against | *Verified on chain, not yet checked against your wallet* |
| 7 | The verified event's `address` equals your connected address | *Verified for a different address, not your wallet* |

Only when all seven checks pass does VeriQX show **Hybrid signature verified on QoreChain**.

> [!NOTE]
> The verdict is based only on `pqc_hybrid_verify`, the event QoreChain's documentation uses to confirm a hybrid signature. QoreX's own `shield` value and broadcast code are displayed as QoreX's report, never as the chain's verdict.

### The cryptography

VeriQX implements no cryptography. QoreX holds the keys and signs, and QoreChain verifies. VeriQX reads the result.

| Component | What it is | Where it shows up |
|---|---|---|
| **secp256k1** | The classical signature | `tx.signatures[0]` (64 bytes) |
| **ML-DSA-87** | The post-quantum signature, NIST FIPS 204 | A `/qorechain.pqc.v1.PQCHybridSignature` transaction extension (4,627 bytes) |
| **`dilithium5`** | QoreChain's identifier for the post-quantum algorithm (algorithm ID 1) | The `algorithm_id` of `pqc_hybrid_verify` and the `algorithm_name` of the registered key |

### First-time key registration

A new account has no post-quantum key on QoreChain. On the first send, QoreX submits a **separate** transaction beforehand, `MsgRegisterPQCKeyV2`, signed with the classical key only. QoreChain records it with `pqc_key_registered` and `pqc_hybrid_classical_only` events. QoreX then sends your transaction hybrid-signed.

> [!IMPORTANT]
> The registration transaction has no `pqc_hybrid_verify` event, so it does not demonstrate hybrid signature verification. If you look it up, VeriQX identifies it as a key registration and says that it carries no hybrid verification evidence.

## Architecture

VeriQX is a static single-page app with no backend of its own. Everything it shows comes from QoreX or from QoreChain.

```mermaid
flowchart LR
    subgraph Browser
        direction TB
        UI["VeriQX web app<br/>React + Vite"]
        VER["Verification logic<br/>verify.ts · chain.ts"]
        QX["QoreX wallet<br/>extension or app"]
        UI --- VER
    end

    UI -->|"enable · getKey · eth_chainId"| QX
    UI -->|"qorexSignAndBroadcast<br/>(only after your click)"| QX
    QX -->|"hybrid-signed transaction"| CHAIN[("QoreChain<br/>Diana testnet")]

    VER -->|"GET /lcd/…"| LCD["Same-origin route: /lcd<br/>Vite proxy in development<br/>vercel.json rewrite in production"]
    LCD --> REST["QoreChain REST API<br/>api-testnet.qore.host"]
    REST --- CHAIN

    UI -.->|"developer tools only"| EVM["EVM JSON-RPC<br/>evm-testnet.qore.host"]
    EVM --- CHAIN
```

- **QoreX** is the only component that signs. VeriQX calls it for exactly three things: connecting, reading the selected network and sending the single test transaction you approve.
- **REST reads** go to the same-origin `/lcd` path. In development the Vite server forwards `/lcd/*` to `QORE_REST_PROXY_TARGET`; in production `apps/web/vercel.json` rewrites it to `https://api-testnet.qore.host`. VeriQX puts only a validated hash or a validated `qor1…` address into these paths. The starter's balance tool passes what you type to `@qorechain/sdk`, which URL-encodes it.
- **Verification logic** is plain TypeScript with no UI: `chain.ts` holds the balance and key checks and `verify.ts` the lookup and verdict. Both screens use it.

| Purpose | Endpoint |
|---|---|
| Balance | `GET /cosmos/bank/v1beta1/balances/{address}/by_denom?denom=uqor` |
| Post-quantum key | `GET /qorechain/pqc/v1/account/{address}` |
| Transaction | `GET /cosmos/tx/v1beta1/txs/{HASH}` |
| Starter balance tool | `GET /cosmos/bank/v1beta1/balances/{address}` (via `@qorechain/sdk`) |
| Starter tokenomics tool | `qor_getTokenomicsOverview` on the EVM JSON-RPC (via `@qorechain/sdk`) |

## Technology

| | Package | Used for |
|---|---|---|
| Starter | [`create-qorechain-dapp`](https://www.npmjs.com/package/create-qorechain-dapp) 0.14.0, `fullstack-web` template | The project scaffold in `apps/web` |
| Wallet | [`@qorechain/qorex-types`](https://www.npmjs.com/package/@qorechain/qorex-types) 0.1.0 | QoreX provider discovery, `qorexSignAndBroadcast`, error helpers |
| Chain SDK | [`@qorechain/sdk`](https://www.npmjs.com/package/@qorechain/sdk) 0.14.0 | The starter's developer tools |
| Encoding | `cosmjs-types` 0.11.0 | Protobuf encoding of the `MsgSend` message (serialisation only) |
| UI | React 18, TypeScript 5, Vite 5 | The single-page app |
| Fonts | Inter Tight and Geist Mono (via Fontsource, self-hosted) | Interface text; addresses and hashes |
| Tooling | pnpm 12.23.0 | Package management (pinned in `package.json`) |
| Hosting | Vercel (`apps/web/vercel.json`) | Static hosting and the `/lcd` rewrite |

## Getting started

### Prerequisites

- **Node.js 20 or later**, which the starter requires. VeriQX was developed with Node.js 24.
- **Corepack**, to run the pinned pnpm version. It is bundled with Node.js 20 to 24. If `corepack` isn't available, install it with `npm install -g corepack`.
- For sending transactions: the **QoreX** wallet set to Diana testnet. See [Reproducing the verification](#reproducing-the-verification).

### Install and run

```sh
git clone https://github.com/Queenxrypt/VeriQX.git
cd VeriQX/apps/web
corepack pnpm install
corepack pnpm dev
```

Open <http://localhost:5173>. The landing page is at `#/` and the workspace at `#/app`.

`corepack pnpm` runs the pnpm version pinned in `package.json` (`pnpm@12.23.0`) without installing pnpm globally. If pnpm 12.23.0 is already on your `PATH`, plain `pnpm` works too.

### Scripts

Run these from `apps/web`.

| Command | Runs | Purpose |
|---|---|---|
| `corepack pnpm dev` | `vite` | Development server on port 5173, with the `/lcd` proxy |
| `corepack pnpm typecheck` | `tsc --noEmit` | TypeScript checks |
| `corepack pnpm build` | `tsc --noEmit && vite build` | Type-check, then build to `dist/` |
| `corepack pnpm preview` | `vite preview` | Serve the production build locally, with the `/lcd` proxy |

### Configuration

No configuration is needed: every value defaults to Diana testnet. To override one, copy the example file and edit it:

```sh
cp .env.example .env    # PowerShell: Copy-Item .env.example .env
```

| Variable | Default | Read by | Purpose |
|---|---|---|---|
| `VITE_QORE_REST_URL` | `/lcd` | The browser app | Base URL for every REST read. Keep `/lcd` unless you point it at a REST endpoint that allows your origin. |
| `QORE_REST_PROXY_TARGET` | `https://api-testnet.qore.host` | `vite.config.ts` (dev and preview server only) | Where the local `/lcd` proxy forwards requests. Not exposed to the browser. |
| `VITE_QORE_EVM_RPC_URL` | `https://evm-testnet.qore.host` | The developer tools | EVM JSON-RPC for `qor_*` methods |

These are public endpoints, not secrets. `.env` is git-ignored, and no secrets belong in it.

### Deploying

`apps/web/vercel.json` rewrites `/lcd/:path*` to `https://api-testnet.qore.host/:path*`, so the production build reads QoreChain through the same path as the development server. On Vercel:

- Set the project's **Root Directory** to `apps/web`. The output directory is `dist`.
- Leave the Install Command and Build Command overrides off, so the commands in `vercel.json` are used. No environment variables are needed.

The install command, `npx --yes corepack@0.35.0 pnpm install --frozen-lockfile`, runs a fixed Corepack release instead of relying on the Corepack bundled with the build image. Corepack then runs the pnpm version pinned in `package.json` (`pnpm@12.23.0`), which can read the lockfile that pnpm 12 writes; older pnpm versions can't. The build command, `npm run build`, runs the same `tsc --noEmit && vite build` script from the installed dependencies.

## Reproducing the verification

### 1. Set up QoreX on Diana testnet

1. Install QoreX for [Chrome](https://chromewebstore.google.com/detail/qorex/cflpnggbnnifibblifgbeobogdpfjpcg) or [Firefox](https://addons.mozilla.org/firefox/addon/qorex/), or use the QoreX app.
2. Create a **new, throwaway** wallet for testing.
3. Switch it to the testnet. In the extension, click the version number at the bottom of the home screen seven times to open **Developer mode**, then choose **Switch to testnet (diana)**. In the QoreX app, Developer mode is in Settings. ([QoreX Developer mode guide](https://github.com/qorechain/build-before-qday/tree/main/workshop-4/03-qorex-developer-mode))
4. Get free testnet QOR from the [QoreChain faucet](https://dashboard.qorechain.io/faucet). It requires signing in and gives 100 QOR once every 24 hours.

### 2. Check readiness

1. Start VeriQX (see [Getting started](#getting-started)) and click **Open workspace**.
2. Click **Connect QoreX** and approve the request in QoreX.
3. In **Wallet diagnostics**, confirm:
   - your address is shown;
   - the network is *QoreChain testnet (qorechain-diana)*;
   - your balance is above zero.

   For a new wallet, the post-quantum key check shows *not registered yet*. That's expected: QoreX registers the key on the first send.

### 3. Send and verify a test transaction

1. In **Transaction verification**, review the details: 0.001 QOR to your own address, plus the network fee that QoreX sets.
2. Click **Send test transaction** and approve in QoreX.
3. VeriQX shows the hash QoreX returned, then reads the transaction back from QoreChain.
4. A successful run ends with **Hybrid signature verified on QoreChain**, the evidence table and a link to the explorer. On the explorer, switch to Testnet.

If this was your account's first send, QoreX registered your key in a separate transaction beforehand. VeriQX verifies the hybrid-signed transaction, whose hash QoreX returns.

### 4. Look up an existing transaction

Paste a hash into **Verify an existing transaction** and click **Verify transaction**. This never opens QoreX. The reference transaction below makes a good test, because the result depends on which wallet is connected:

| Connected wallet | Result |
|---|---|
| None | *Verified on chain, not yet checked against your wallet* |
| Any other address | *Verified for a different address, not your wallet* |
| `qor1dth89756htj0gcrv3qm0zjd7vyq0qs5zq40wrt` | *Hybrid signature verified on QoreChain* |

### Reference evidence

This transaction was sent from VeriQX during development and read back from Diana testnet. It's a fixed historical record. Running the app sends a new transaction of your own; it doesn't regenerate this one.

| | |
|---|---|
| **Transaction hash** | `23D5E2102F376DC0D9FA03DCA15F8823E7D8F1C81FD83D85F1691A0F02CDA1AA` |
| **Testnet address** (signer, sender and recipient) | `qor1dth89756htj0gcrv3qm0zjd7vyq0qs5zq40wrt` |
| **Block** | 11,071,997 (2026-12-01 06:14:42 UTC) |
| **Execution** | `code: 0` |
| **Message** | `/cosmos.bank.v1beta1.MsgSend`, 1,000 uqor to self, memo `VeriQX hybrid signature test` |
| **Verification event** | `pqc_hybrid_verify`: `status: verified`, `algorithm_id: dilithium5` |
| **Signatures** | ML-DSA-87: 4,627 bytes · secp256k1: 64 bytes |
| **Key registration** (classical-only, separate) | `600EB4CD3305E72A710ECEFEE5058AFA4103B98731159CC04D5187CCFE596B34`, block 11,071,994 |

To check it independently, without VeriQX:

```sh
curl -s https://api-testnet.qore.host/cosmos/tx/v1beta1/txs/23D5E2102F376DC0D9FA03DCA15F8823E7D8F1C81FD83D85F1691A0F02CDA1AA
```

Or open it on [explore.qore.network](https://explore.qore.network/tx/23D5E2102F376DC0D9FA03DCA15F8823E7D8F1C81FD83D85F1691A0F02CDA1AA) and switch to Testnet.

## Scope and limitations

**VeriQX does**
- Read the address, public key and network that QoreX shares with the site.
- Read your balance and post-quantum key registration from QoreChain.
- Send one kind of transaction, a 0.001 QOR self-transfer, and only after your approval in QoreX.
- Look up any transaction hash, read-only, and apply the verdict rule to it.

**VeriQX does not**
- Sign, hold keys or implement any cryptography. QoreX signs and broadcasts; VeriQX checks the on-chain evidence.
- Replace QoreX or any part of it.
- Ask for, read or store a seed phrase, private key or recovery code. It has no backend and stores nothing in the browser.
- Monitor wallets or transactions in the background.
- Scan for vulnerabilities, audit contracts or provide a security audit of any kind.
- Support mainnet or other chains. A wallet on QoreChain mainnet is detected and sending is disabled.

**Known limitations**
- **Account switches aren't detected.** QoreX doesn't yet notify sites when the account changes, so after switching accounts in QoreX, disconnect and connect again. The workspace says so next to your address.
- **Network detection** depends on QoreX's EVM provider answering `eth_chainId`. If it can't be read, the network is shown as *not checked* and sending stays disabled.
- **Failure statuses.** QoreChain doesn't document the non-success values of the `pqc_hybrid_verify` status, so any value other than `verified` is shown exactly as recorded.
- **Not found within 60 seconds.** The send workflow polls for 60 seconds. If QoreChain still has no record, VeriQX says so and offers **Check again** instead of guessing.
- **"Not found" has several causes.** A pasted hash that QoreChain doesn't know may still be pending, may never have been included or may belong to another network. VeriQX can't tell these apart.

## Project structure

```text
VeriQX/
├── apps/web/                    # create-qorechain-dapp (fullstack-web) output, developed into VeriQX
│   ├── public/
│   │   ├── favicon.svg
│   │   └── brand/               # Logo, symbol and app icon (SVG)
│   ├── src/
│   │   ├── qorex.ts             # QoreX connection and network reading (no signing)
│   │   ├── chain.ts             # Balance and post-quantum key checks (REST, read-only)
│   │   ├── testTx.ts            # The single test transaction, via qorexSignAndBroadcast
│   │   ├── verify.ts            # Transaction lookup and the verdict rule
│   │   ├── wallet.tsx           # Wallet state hook and status messages
│   │   ├── readiness.tsx        # Readiness checks hook and status messages
│   │   ├── TestTransaction.tsx  # Send → read back → verdict, with evidence
│   │   ├── TxLookup.tsx         # Read-only lookup of an existing hash
│   │   ├── StarterTools.tsx     # The starter's developer tools
│   │   ├── ui.tsx               # Shared status, badge and copy components
│   │   ├── App.tsx, main.tsx    # Hash router and entry point
│   │   ├── pages/               # Landing, Workspace, Brand
│   │   ├── brand/               # Logo and icon components
│   │   └── styles/              # Design tokens and page styles
│   ├── .env.example
│   ├── package.json             # Scripts and dependencies (pnpm 12.23.0)
│   ├── pnpm-lock.yaml
│   ├── pnpm-workspace.yaml
│   ├── vercel.json              # Production /lcd rewrite
│   └── vite.config.ts           # Development /lcd proxy
├── docs/images/                 # README screenshot
├── AI_USAGE.md                  # How AI was used to build VeriQX
├── INTEGRATION_NOTES.md         # Sourced notes on the QoreX and QoreChain APIs used
├── PROJECT_BRIEF.md             # Product scope and acceptance criteria
├── AGENTS.md, CLAUDE.md, FIRST_IMPLEMENTATION_PROMPT.md   # Development guidelines
└── LICENSE
```

The safety-critical logic is in four small, UI-free modules: `qorex.ts`, `chain.ts`, `testTx.ts` and `verify.ts`. [`INTEGRATION_NOTES.md`](INTEGRATION_NOTES.md) records the official source behind each QoreX method, endpoint and response field they use.

## Credits

VeriQX is built on official QoreChain tooling. These projects belong to QoreChain and their authors; VeriQX uses them but did not create them.

- **Starter.** [`create-qorechain-dapp`](https://www.npmjs.com/package/create-qorechain-dapp) 0.14.0, `fullstack-web` template, by QoreChain (source in [qorechain/qorechain-sdk](https://github.com/qorechain/qorechain-sdk)). The generated app is in `apps/web`. It was created with:

  ```sh
  npx --yes create-qorechain-dapp@0.14.0 apps/web -t fullstack-web --network testnet --package-manager pnpm --yes --no-install
  ```

  The starter's Vite + React + TypeScript setup, its `/lcd` proxy and its `@qorechain/sdk` balance and tokenomics tools are kept. The tools now appear under *Developer tools*.
- **QoreX integration.** [`@qorechain/qorex-types`](https://www.npmjs.com/package/@qorechain/qorex-types) and the [QoreX dApp integration docs](https://docs.qorechain.io/qorex/dapp-integration).
- **Reference example.** The [Hybrid Inspector](https://github.com/qorechain/build-before-qday/tree/main/workshop-1/03-hybrid-inspector) from the official [build-before-qday](https://github.com/qorechain/build-before-qday) workshops, consulted for the transaction lookup, the evidence fields and the explorer link pattern.
- **Documentation.**
  - [Build Before Q-Day overview](https://docs.qorechain.io/build-before-qday/overview/)
  - [Prerequisites](https://docs.qorechain.io/build-before-qday/prerequisites/)
  - [Workshop 1](https://docs.qorechain.io/build-before-qday/workshop-1/)
  - [Key binding](https://docs.qorechain.io/build-before-qday/key-binding)
- **Fonts.** [Inter Tight](https://fontsource.org/fonts/inter-tight) and [Geist Mono](https://fontsource.org/fonts/geist-mono), both under the SIL Open Font License 1.1, via Fontsource.

VeriQX is an independent hackathon project and is not affiliated with QoreChain.

## License

[MIT](LICENSE) © 2026 Queenxrypt
