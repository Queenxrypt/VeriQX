# How AI was used to build VeriQX

How I built VeriQX for QoreChain's Build Before Q-Day Developer Fest with AI assistance: the tools and their roles, what I decided and did myself, and how the work was checked.

## 1. Project overview

VeriQX is a diagnostics and verification tool for the QoreChain Diana testnet. It answers a question that is hard to settle by hand: *did QoreChain actually verify this transaction's hybrid post-quantum signature?* Only the chain's record proves it: an execution code and a `pqc_hybrid_verify` event naming the signer and a status.

VeriQX supports two workflows:

1. **Send and verify.** I approve a small hybrid-signed test transaction in QoreX, and VeriQX reads it back from QoreChain and verifies it.
2. **Look up an existing transaction.** Paste any hash to inspect its verification evidence. This is read-only and never opens the wallet.

The workspace also checks the wallet connection, network, QOR balance and post-quantum key registration.

## 2. AI tools and development environment

| Tool | Role in this project |
|---|---|
| **ChatGPT** | My thinking partner outside the codebase: product planning, research discussions, technical reasoning, architecture decisions, developing the prompts I gave Claude Code, reviewing its implementation reports, and strategic guidance. It didn't write application code. |
| **OpenAI ImageGen** | Created the initial visual direction reference image, which guided the redesign. It produced no code or production assets. |
| **Claude Code** with **Claude Opus 5.5** | My primary AI coding environment. It researched the official sources, wrote the code, tests and documentation, and ran the builds, Git and read-only testnet requests. |
| **Claude Haiku 5.5** | Used, alongside Opus 5.5, by Claude Code's helper agents to read official QoreChain documentation and hackathon pages. |

Development ran from 30 November to 2 December 2026.

## 3. How AI contributed

**Research.** Before writing code, Claude Code studied the official `build-before-qday` examples (especially the Hybrid Inspector), the starter and `@qorechain/qorex-types` packages, and the QoreChain docs. It recorded every QoreX method, endpoint and response field it used in `INTEGRATION_NOTES.md`, with sources, and marked anything unconfirmed **UNKNOWN**.

**Architecture and integration.** The safety-critical logic lives in four small, UI-free modules:
- `qorex.ts` connects through QoreX's documented `enable` and `getKey`, and reads the network from its EVM `eth_chainId`.
- `chain.ts` holds the balance and post-quantum key checks.
- `testTx.ts` passes a `MsgSend` to `qorexSignAndBroadcast`. QoreX signs it; VeriQX only encodes the message.
- `verify.ts` handles the transaction lookup and the verdict.

The starter's same-origin `/lcd` route was kept, and a Vercel rewrite was added for production.

**Interface and design.** From my design direction, Claude Code produced a written proposal, a logo exploration sheet, the final "Quad" identity and design tokens, the landing page and workspace, and outlined SVG logo assets.

**Lookup and safeguards.** It built the read-only lookup I specified by reusing the existing verdict functions. In the pre-submission review I requested, it found two weaknesses:
- the verdict skipped the signer check when no wallet address was passed;
- any HTTP 404 was read as "pending", even one caused by a missing route.

The approved fixes:
- signer matching is mandatory, with a distinct "not compared" result;
- a 404 counts as pending only for the chain's own `code: 5`;
- the returned transaction hash must equal the requested one.

**Debugging and documentation.** It diagnosed and fixed several problems:
- pnpm 12 blocking esbuild's install step;
- an import path blocked by the `cosmjs-types` package's own export rules;
- a GitHub push rejected over email privacy;
- a flaky live test that assumed a constantly changing balance was zero.

It also wrote the README.

## 4. My role and contributions

I was the product owner and the builder directing the work.

- **I set the direction.** I defined the product, its target users, the core journey and the scope. I also set the working rules Claude Code had to follow: use only documented QoreX APIs, never mock or simulate verification, and show "verified" only with the real on-chain event.
- **I chose the features.** I approved each stage, specified the read-only lookup, requested the pre-submission review and decided which of its findings to fix.
- **I made the design decisions.** I generated the visual reference with ImageGen and moved away from an early violet-and-lime palette. I chose logo Direction B ("Quad") and the final palette and typography, and asked for refinements such as removing the Brand link from the footer.
- **I made the technical choices.** These include the official `create-qorechain-dapp` 0.14.0 starter with the `fullstack-web` template, pnpm through Corepack, the MIT licence and GitHub's no-reply commit email. I also set hard limits: no blockchain transaction without my explicit approval, and working files kept inside the project.
- **I directed and reviewed the implementation.** I reviewed Claude Code's reports, with ChatGPT's help, asked for corrections and approved every commit and push after checking the staged changes.
- **I tested with my real wallet:**
  - I connected QoreX and confirmed that VeriQX showed Diana testnet, chain ID 9800, my 100 QOR balance and an unregistered key.
  - After reviewing the transaction flow Claude Code explained, I personally approved the test transaction in QoreX.
  - After the redesign, I tested the read-only lookup with the real transaction hash and my wallet connected, and took the screenshot in the README.
- **I validated the evidence.** I checked the on-chain result and asked for it to be independently re-verified against the public API before anything else changed.

Claude Code wrote the application code (apart from what the starter generated), styles, assets, tests and documentation. I didn't hand-write those components; I decided what they should do and whether they were right.

## 5. Human verification and technical accountability

Reference transaction:

`23D5E2102F376DC0D9FA03DCA15F8823E7D8F1C81FD83D85F1691A0F02CDA1AA`

| | |
|---|---|
| Network | QoreChain Diana testnet |
| Block | 11,071,997 (1 December 2026, 06:14:42 UTC) |
| Execution | `code: 0` |
| Signer | `qor1dth89756htj0gcrv3qm0zjd7vyq0qs5zq40wrt` (my throwaway testnet wallet) |
| Verification event | `pqc_hybrid_verify`: `status: verified`, `algorithm_id: dilithium5` |
| Signatures | ML-DSA-87: 4,627 bytes (`PQCHybridSignature` extension); secp256k1: 64 bytes |

- **I submitted it,** by approving it in QoreX. No AI approved, signed or submitted it, and none had access to my wallet.
- **QoreX did all of the cryptographic signing.** Because the account was new, QoreX first registered my ML-DSA-87 key in a **separate, classical-only transaction** (block 11,071,994), then sent this transaction hybrid-signed. The registration has no `pqc_hybrid_verify` event and is not evidence of hybrid verification.
- **VeriQX read it back** from QoreChain's public REST API. The `pqc_hybrid_verify` event reported `status: verified`, and the signer matched my connected wallet. The signature evidence comes from the actual chain response, not from the wallet or the app.

I didn't ask any AI to fabricate, simulate or hard-code verification evidence; the project rules forbade it. Neither I nor the AI implemented any cryptography: QoreX signs, QoreChain verifies, and VeriQX reads and explains the result.

## 6. Development and review process

- **Type checks and builds** pass on the committed code.
- **Live testnet checks:** read-only scripts ran the real verification code against Diana testnet using:
  - the reference transaction, with the correct signer and a wrong one;
  - a key registration transaction;
  - an unknown hash and an unreachable endpoint.

  A 31-check suite covers the 404, signer and hash-integrity safeguards.
- **Automated browser tests** in headless Chrome covered navigation, layouts from 360 to 1440 px, the no-wallet states, the lookup, and the production build behind a local stand-in for Vercel's routing. Where they needed a connected wallet, they used a **test-only stand-in** that supplies an address and refuses every signing request. It never produced real evidence, and an early README screenshot taken with it was replaced by my genuine one.
- **Manual testing** with my real QoreX wallet (section 4).
- **Review of the verification logic:** a dedicated audit checked that nothing but the full rule can produce "verified". The send flow differs by one approved line from the version I tested with a real transaction.
- **Git review before every commit:** the full diff, a scan for secrets and debug code, and checks that `.env`, build output, dependencies and local research files stay excluded.

The test scripts live in a local `reference/` folder that is deliberately excluded from Git.

## 7. Development principles and limitations

AI accelerated research, implementation, design iteration, testing and documentation. ChatGPT helped me think and plan, ImageGen gave the design a starting point, and Claude Code did the hands-on engineering. Product direction, feature approval, the real wallet approval and final validation stayed with me.

The working rules kept the AI tied to evidence: it could use only what official sources documented, and had to say when it couldn't confirm something. Several of its own overstatements were caught and corrected in review.

VeriQX is built on official QoreChain tooling that I didn't create:
- the `create-qorechain-dapp` 0.14.0 starter, whose generated app is in `apps/web`;
- `@qorechain/sdk` and `@qorechain/qorex-types`;
- the Build Before Q-Day documentation and workshop examples, especially the Hybrid Inspector.

The [README](README.md#credits) credits each of them.
