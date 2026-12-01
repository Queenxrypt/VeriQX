# VeriQX: Project Brief

## 1. Project summary

**VeriQX** is a guided QoreChain setup and transaction troubleshooting tool for builders.

It helps a builder answer three questions:

1. Is my QoreX wallet and QoreChain testnet setup ready?
2. Can I send a hybrid-signed test transaction?
3. Did QoreChain actually verify the hybrid signature, and what should I do if something failed?

VeriQX should turn confusing setup and transaction results into clear checks, explanations, and next steps.

## 2. Target user

Hackathon participants and developers building on QoreChain, especially people who are new to QoreChain's post-quantum transaction flow.

## 3. Problem

A builder can get stuck at several points: connecting the wallet, selecting the right network, obtaining testnet funds, registering a post-quantum key, submitting a transaction, or confirming whether the chain verified the hybrid signature.

Raw transaction errors and blockchain terminology can make it difficult to understand what failed or how to fix it.

## 4. Value proposition

VeriQX guides QoreChain builders through a readiness check and a real hybrid-signed test transaction, then explains the result and gives practical troubleshooting steps.

## 5. Definition of done

A QoreChain builder can connect QoreX, run a setup diagnostic, execute a hybrid-signed test transaction, and receive an understandable report based on the transaction result read back from QoreChain.

A report may only say that hybrid verification succeeded when the app has independently read the relevant on-chain verification event and confirmed its status.

## 6. Core user journey

1. **Connect wallet**: The user connects QoreX and VeriQX displays the connected address and detected network.
2. **Check readiness**: VeriQX checks the network, testnet balance, and post-quantum key registration where the official interfaces make those checks possible.
3. **Run test**: The user explicitly approves a small test transaction in QoreX. VeriQX does not submit transactions without user approval.
4. **Verify on-chain**: VeriQX retrieves the transaction from the official QoreChain testnet API and checks the transaction result and hybrid verification event.
5. **Explain result**: VeriQX displays passed, failed, pending, or unable-to-confirm states, with plain-language explanations and next steps.

Keep the main journey short. Avoid adding account creation or unrelated features.

## 7. MVP scope using MoSCoW

### Must have
- Use the official `create-qorechain-dapp` starter and retain the generated app folder in the repository.
- Connect and disconnect QoreX using the documented integration.
- Display the connected wallet address.
- Detect and clearly display whether the expected QoreChain testnet is selected.
- Check and display testnet balance using a documented method.
- Check post-quantum key registration if an official, reliable method is available.
- Let the user initiate a real hybrid-signed test transaction through QoreX.
- Read the transaction back from QoreChain.
- Confirm hybrid verification only when the actual on-chain `pqc_hybrid_verify` event reports `verified`.
- Explain each result in plain language.
- Handle rejected wallet requests, wrong network, insufficient funds, pending transactions, failed transactions, missing verification events, and lookup errors.
- Include a clear warning that this is a testnet tool and users must use a throwaway testnet wallet.

### Should have
- Allow a user to paste a transaction hash and inspect it.
- Provide a copyable diagnostic summary.
- Link users to relevant official documentation for common fixes.
- Show transaction hash and a link to the relevant explorer page if the official explorer URL pattern is confirmed.

### Could have
- Downloadable diagnostic report.
- Optional AI-assisted rewriting of technical errors, only if it can be added safely and reliably without delaying the core workflow.

### Won't have in this hackathon MVP
- Telegram or Discord bot.
- User accounts, profiles, or cloud-stored wallet history.
- Multi-chain support.
- Automated transaction signing or background transactions.
- Custom cryptographic implementation.
- Smart contract auditing.
- Continuous wallet monitoring.
- AI-generated claims about transaction status.
- Any feature that requires real funds or a mainnet wallet.

## 8. Technical direction

- Framework and app structure: follow the official `create-qorechain-dapp` starter.
- Language: use the starter's existing language and conventions. Prefer TypeScript if the starter supports it.
- Wallet: QoreX, using only documented APIs.
- Network: QoreChain testnet, expected network identifier `qorechain-diana` and EVM chain ID `9800` where applicable. Confirm the correct identifier and how it is exposed from the official docs and starter before relying on it.
- Transaction verification: use the official QoreChain testnet REST API and documented response structure.
- Known transaction lookup endpoint from the hackathon material:
  `https://api-testnet.qore.host/cosmos/tx/v1beta1/txs/{HASH}`
  Confirm the endpoint, response structure, and any required headers against current official documentation or examples before implementing.
- The transaction should be signed through QoreX's documented hybrid-signing flow. Do not implement secp256k1, ML-DSA-87, or hybrid signature logic in the app.
- If browser CORS blocks direct API calls, use a small server-side proxy or deployment rewrite. Do not work around CORS by using an untrusted public proxy.
- Do not assume a QoreX method name or payload shape. Inspect the official starter, docs, and workshop example first.

## 9. Acceptance criteria

The MVP is acceptable only when all applicable criteria below are demonstrated:

### Wallet and setup
- [ ] User can connect QoreX.
- [ ] App shows the actual connected address.
- [ ] App detects and reports the actual selected network.
- [ ] Wrong-network state is clear and gives a useful next step.
- [ ] Balance is fetched from a documented source and displayed with its denomination.
- [ ] PQ key registration is checked only through a confirmed official method. If no reliable method is found, show "not checked" rather than guessing.

### Transaction and verification
- [ ] User explicitly approves the test transaction in QoreX.
- [ ] App displays the returned transaction hash.
- [ ] App retrieves the transaction from the official testnet API.
- [ ] App checks the transaction execution result.
- [ ] App checks the actual `pqc_hybrid_verify` event and its status.
- [ ] "Verified" is shown only when the event is present and the status is exactly the documented success value.
- [ ] Missing event, failed transaction, pending result, and lookup failure are distinct states.

### Product quality
- [ ] The primary workflow works on desktop and mobile-sized screens.
- [ ] Loading, empty, success, and error states are designed.
- [ ] No secrets, seed phrases, or private keys are requested or stored.
- [ ] No API keys or secrets are committed to Git.
- [ ] README explains setup, use, limitations, and how to reproduce the test.
- [ ] A public deployed build and demo can be produced before the deadline.

## 10. Risks and mitigations

| Risk | Mitigation |
|---|---|
| QoreX API differs from assumptions | Inspect the official starter, docs, and workshop code before implementation. |
| Hybrid transaction flow takes longer than expected | Prove the smallest end-to-end transaction first, before building the full UI. |
| REST endpoint is blocked by browser CORS | Use a minimal trusted server-side proxy or deployment rewrite after confirming the endpoint. |
| PQ key registration check is unclear | Do not fake it. Mark it unavailable or not checked and document the limitation. |
| Transaction confirmation is delayed | Add polling with a sensible timeout and a manual retry option. |
| Scope grows beyond the deadline | Freeze features after the core workflow works. Prioritize README, deployment, testing, and demo. |
| AI coding assistant invents APIs | Require evidence from official docs or repository code for every QoreX call. |

## 11. Build sequence

1. Inspect the official hackathon starter, QoreX documentation, and official hybrid-inspector workshop.
2. Initialize the project from the official starter and run it unchanged.
3. Prove QoreX connection and inspect the connected account/network.
4. Prove one real hybrid-signed test transaction.
5. Read the transaction back and confirm the real on-chain verification event.
6. Add deterministic diagnostic checks and plain-language explanations.
7. Add transaction-hash lookup if time permits.
8. Build and polish the compact interface.
9. Deploy early, test on mobile and in a fresh browser session.
10. Complete README, screenshots, demo video, and hackathon submission.

## 12. Hackathon submission constraints

- Build within the event rules and use the official starter as required.
- Keep the generated app folder in the repository.
- Provide a public GitHub repository with a clear README.
- Include a featured image and a demo video of up to three minutes.
- Include the QoreChain testnet address or addresses used for the demonstration.
- Add an MIT or Apache-2.0 licence, as required by the event.
- Never publish seed phrases, private keys, access tokens, or API secrets.
- Use only a throwaway testnet wallet. Never use a main wallet or real funds.
- Verify the exact deadline and submission requirements on the official event page before submitting. The currently noted deadline is December 2, 2026 at 23:59 UTC, which is December 3 at 12:59 AM in Nigeria.

## 13. Product principles

- Be accurate before being clever.
- Explain technical results in plain language.
- Never simulate a successful blockchain result.
- Never claim a check passed if it was skipped or could not be completed.
- Make the next action obvious when something fails.
- Keep the core experience focused and finishable by a solo builder.
