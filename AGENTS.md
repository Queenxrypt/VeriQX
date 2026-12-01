# AGENTS.md

## Project mission

Build VeriQX, a focused QoreChain setup and hybrid-transaction troubleshooting tool. Read `PROJECT_BRIEF.md` before making changes. The brief defines the product scope and acceptance criteria.

The primary user outcome is: connect QoreX, check readiness, run a real hybrid-signed test transaction, read it back from QoreChain, and explain the actual result.

## Non-negotiable rules

1. Use the official `create-qorechain-dapp` starter required by the hackathon. Do not replace it with a generic starter. Keep the generated app folder in the repository.
2. Inspect official QoreChain documentation, the official starter, and the official hybrid-inspector workshop example before writing QoreX integration code.
3. Never invent QoreX method names, event shapes, transaction payloads, network identifiers, REST response fields, or explorer URL patterns. Find evidence in official source code or documentation. If something cannot be confirmed, report the gap and ask before proceeding.
4. Do not implement cryptography. QoreX must handle the documented hybrid signing flow. Do not write custom secp256k1, ML-DSA-87, or hybrid signature code.
5. Do not mock, hardcode, or simulate transaction success or hybrid verification in production UI.
6. Show "verified" only after retrieving the real transaction and confirming the documented `pqc_hybrid_verify` event has the documented success status, expected to be `verified`. Confirm the actual response shape before coding.
7. Never ask for, read, store, or transmit a seed phrase or private key. Never use a mainnet wallet or real funds. Use a throwaway QoreChain testnet wallet only.
8. Never commit `.env`, secrets, tokens, private keys, or credentials. Provide `.env.example` if configuration is needed.
9. Do not add features outside the MVP without asking. Follow the MoSCoW scope in `PROJECT_BRIEF.md`.
10. Do not claim a feature works until it has been run and tested. State clearly what was tested, what failed, and what remains unverified.

## Source-of-truth order

When investigating integration behavior, use this order:

1. Official QoreChain hackathon documentation.
2. Official QoreChain `build-before-qday` repository and its workshop examples.
3. Official QoreX documentation or SDK source referenced by those materials.
4. Other sources only when official sources do not answer the question, and clearly label them as unverified.

Useful starting references:

- Hackathon overview: https://docs.qorechain.io/build-before-qday/overview/
- Prerequisites: https://docs.qorechain.io/build-before-qday/prerequisites/
- Workshop 1: https://docs.qorechain.io/build-before-qday/workshop-1/
- Official examples: https://github.com/qorechain/build-before-qday
- Hybrid inspector example: https://github.com/qorechain/build-before-qday/tree/main/workshop-1/03-hybrid-inspector
- Testnet transaction lookup endpoint noted in the project brief:
  `https://api-testnet.qore.host/cosmos/tx/v1beta1/txs/{HASH}`

Confirm that links, endpoint, and code are current before relying on them.

## Required working method

### Before coding
- Read `PROJECT_BRIEF.md`.
- Inspect the repository and identify the package manager, framework, app directory, scripts, and existing conventions.
- Read the official starter instructions and relevant workshop code.
- Write a short integration note listing the exact documented QoreX methods, parameters, return values, network detection method, transaction submission flow, and transaction lookup response fields, with file or documentation references.
- Identify any unknowns before implementing. Do not fill gaps with guesses.

### Build incrementally
- Work in small, reviewable steps.
- Implement and test the riskiest integration first: QoreX connection, hybrid transaction submission, and on-chain verification.
- Do not build the full visual interface before the end-to-end transaction flow is proven.
- After each meaningful change, run the relevant tests, type checks, and build command available in the starter.
- Inspect your own diff for accidental changes, dead code, insecure handling, and scope creep.
- Keep the main branch/build in a working state.
- Use clear, focused commits or tell the user when a Git save point is advisable.

### Error handling
Represent these states distinctly:
- wallet not installed or unavailable
- user rejected wallet connection
- wallet disconnected
- wrong network
- insufficient testnet balance
- PQ key registration confirmed
- PQ key registration not confirmed
- PQ key registration check unavailable
- transaction submission rejected
- transaction submitted and pending
- transaction execution failed
- transaction succeeded but hybrid verification event is missing
- hybrid verification event found with a non-success status
- hybrid verification confirmed
- transaction lookup failed or timed out

Never collapse "unknown", "not checked", and "failed" into the same state.

### UI and accessibility
- Keep the interface mobile-first and focused on the core journey.
- Use clear labels and plain English.
- Include loading, empty, success, and error states.
- Do not rely on color alone to communicate status.
- Do not expose raw stack traces to end users. Keep useful technical detail available in a developer-friendly expandable area if appropriate.
- Do not add decorative screens that delay access to the main action.

### Security and privacy
- Wallet connection must use the official wallet approval flow.
- The user must approve every transaction in QoreX.
- Do not auto-submit transactions on page load.
- Do not request seed phrases or private keys.
- Do not log sensitive wallet data or credentials.
- Keep any server-side secrets on the server.
- Validate and sanitize transaction hashes before using them in API paths.
- Avoid arbitrary URL fetching based on user input.

## Product behavior requirements

- The connected wallet address must come from the actual wallet provider response.
- Network status must come from the actual provider response or documented chain metadata.
- Balance must come from a documented chain query and show its denomination.
- PQ key registration may only be reported as passed or failed if an official reliable check exists. Otherwise show that it could not be checked.
- The transaction hash must come from the actual transaction submission response.
- Transaction status and hybrid verification must come from the actual chain lookup response.
- A failed or missing verification event must never be presented as success.
- Troubleshooting guidance should be deterministic and tied to the observed failure state. Do not use an LLM to invent diagnoses.

## Completion report

At the end of each task, report:
1. What changed.
2. Files created or modified.
3. Commands run and their results.
4. What was verified in a real QoreChain testnet flow.
5. What remains unverified or blocked.
6. The next smallest recommended task.

Do not say "done" if the relevant acceptance criteria have not been tested.
