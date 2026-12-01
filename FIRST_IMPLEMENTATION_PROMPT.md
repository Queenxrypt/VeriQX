# First Claude Code implementation prompt

Read `AGENTS.md` and `PROJECT_BRIEF.md` fully before doing anything.

We are building VeriQX for the QoreChain Build Before Q-Day hackathon. The most important requirement is a real end-to-end QoreX hybrid-signed test transaction whose result is read back from QoreChain. Do not start by designing the full UI.

## Your task for this first session

### Phase 1: Inspect and report
1. Inspect the current working directory and repository. Do not overwrite or delete existing work.
2. Identify the framework, package manager, app directory, scripts, and current Git status.
3. Read the official QoreChain hackathon setup instructions and inspect the official `create-qorechain-dapp` starter requirements.
4. Inspect the official `build-before-qday` repository, especially the `workshop-1/03-hybrid-inspector` example.
5. Find the documented QoreX integration for:
   - detecting whether QoreX is available
   - connecting the wallet
   - reading the connected address
   - reading the active network or chain
   - requesting a hybrid-signed test transaction
   - receiving the transaction hash or submission result
6. Find the official way to query testnet balance and, if available, check PQ key registration.
7. Confirm the current transaction lookup endpoint and inspect the actual response shape for transaction code, events, the `PQCHybridSignature` extension if relevant, and the `pqc_hybrid_verify` event/status.
8. Confirm whether the REST API can be called from the browser. If CORS is an issue, identify the smallest safe proxy or deployment rewrite. Do not add an untrusted third-party proxy.

Do not assume any API name, parameter, response field, or event structure. Verify each item from official source code or official docs. Include the exact source file paths or documentation URLs in your findings.

### Phase 2: Produce an integration plan
Before making integration changes, write a concise `INTEGRATION_NOTES.md` containing:
- confirmed QoreX API names and exact call shapes
- how the app obtains the wallet address and network
- the exact documented test transaction flow
- how to query the submitted transaction
- the exact response fields/event structure used to determine hybrid verification
- balance and PQ registration check methods, or a clear note that either is unavailable
- CORS findings and the proposed safe approach
- unresolved questions and risks

If official sources do not establish a detail, mark it as UNKNOWN. Do not guess.

### Phase 3: Initialize or adapt the official starter
If this repository is not already initialized:
- Follow the official `create-qorechain-dapp` instructions exactly.
- Keep the generated app folder in the repository.
- Do not replace the starter with another framework or template.
- Install dependencies using the package manager specified by the starter.
- Run the starter unchanged and confirm it starts.

If the official starter is already present:
- Inspect it and preserve its structure.
- Do not regenerate or overwrite it.
- Make only the minimum changes needed for the first integration proof.

### Phase 4: Implement the smallest real proof
Only after the integration notes are written and the API behavior is confirmed:
1. Add a minimal QoreX connection action.
2. Display the real connected wallet address.
3. Display the actual detected network and clearly flag when it is not the required testnet.
4. Add a user-triggered test transaction using the official documented QoreX hybrid-signing flow. The user must approve it in QoreX.
5. Capture and display the real transaction hash.
6. Query the transaction from the official QoreChain testnet endpoint.
7. Parse the actual transaction execution result and hybrid verification event.
8. Display one of these honest states: pending, failed, verification confirmed, verification not found, verification failed, or unable to confirm.
9. Show "verification confirmed" only when the actual on-chain event and success status have been found.

Do not implement the full VeriQX dashboard yet. A simple, functional proof screen is enough for this session.

## Safety constraints
- Use a throwaway testnet wallet only.
- Never ask for or handle a seed phrase or private key.
- Never use mainnet or real funds.
- Never implement cryptography yourself.
- Never fabricate a transaction hash, API response, event, or success state.
- Do not hardcode a successful verification response for demo purposes.
- Do not commit secrets.
- Do not silently skip a failed or unavailable check.

## Testing and final report
Run the starter's available lint, type-check, test, and build commands where practical. Test the UI states that can be tested without a real wallet. Clearly distinguish simulated UI-state tests from a real on-chain test.

At the end, report:
1. What you inspected and the official sources used.
2. Whether the official starter is running.
3. What QoreX methods and transaction flow were confirmed.
4. What you implemented.
5. Commands run and results.
6. Whether a real testnet hybrid transaction was submitted and read back. If not, explain exactly what blocked it.
7. Any unresolved API or CORS questions.
8. The next smallest task.

If you discover that the official starter, docs, or workshop example contradicts an assumption in the project brief, stop and explain the discrepancy before changing direction. Accuracy and a working proof come before speed or visual polish.
