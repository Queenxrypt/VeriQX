# VeriQX web app (`apps/web`)

This folder is the VeriQX application. **See the [root README](../../README.md)** for what VeriQX does, how verification works, setup and reproduction steps.

## Origin

This folder was generated with the official QoreChain starter, [`create-qorechain-dapp`](https://www.npmjs.com/package/create-qorechain-dapp) 0.14.0, using the `fullstack-web` template:

```sh
npx --yes create-qorechain-dapp@0.14.0 apps/web -t fullstack-web --network testnet --package-manager pnpm --yes --no-install
```

From the starter, VeriQX keeps:
- the Vite + React + TypeScript setup;
- the `/lcd` REST proxy in `vite.config.ts`;
- the `@qorechain/sdk` balance and tokenomics tools, now in `src/StarterTools.tsx` under *Developer tools*.

The starter is QoreChain's work; VeriQX builds on it.

## Commands

Run these from this folder. `corepack pnpm` uses the pinned pnpm 12.23.0.

```sh
corepack pnpm install
corepack pnpm dev         # http://localhost:5173
corepack pnpm typecheck   # tsc --noEmit
corepack pnpm build       # tsc --noEmit && vite build -> dist/
corepack pnpm preview     # serve dist/ locally, with the /lcd proxy
```

Configuration is optional. Every value defaults to QoreChain Diana testnet, and `.env.example` lists the variables. In production, `vercel.json` rewrites `/lcd/*` to `https://api-testnet.qore.host/*`.
