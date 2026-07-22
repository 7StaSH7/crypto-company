# Crypto Company

Open-source self-hosted platform for non-custodial AI-managed crypto portfolios.

> [!WARNING]
> The project is at the specification stage. There are no reviewed deployments yet. Any future mainnet release must be shown as **Unaudited** until an independent audit is completed.

## Core idea

Each user creates one separate Safe smart account — their “company”. The owner keeps unrestricted control over funds. An AI agent may analyze the approved catalog and act only through a temporary, scoped ERC-7579 Smart Session. On-chain policy, not the LLM, defines what the agent can execute.

## Documentation

Read in this order:

1. [`AGENTS.md`](AGENTS.md) — authoritative context and invariants for coding agents.
2. [`docs/PRODUCT_SPEC.md`](docs/PRODUCT_SPEC.md) — product behavior and MVP scope.
3. [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — system boundaries and execution flows.
4. [`docs/THREAT_MODEL.md`](docs/THREAT_MODEL.md) — assets, threats, mitigations, and accepted risk.
5. [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md) — phased implementation and verification plan.

## Agreed stack

- Frontend: TanStack Start on Bun
- Backend and scheduler: Elysia on Bun
- Database: PostgreSQL + Drizzle
- Ethereum client: viem/wagmi
- Contracts: Solidity + Foundry
- Account: Safe + Safe7579 Adapter + Smart Sessions
- Deployment: Docker Compose
- License: AGPL-3.0

## Status

Specification complete; implementation has not started.
