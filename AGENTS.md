# AGENTS.md — Authoritative Project Context

This file is the entry point for every coding or review agent working on Crypto Company. Read it before changing code. Then read the linked specifications.

## 1. Mission

Build an open-source, self-hostable, non-custodial platform where a user creates a personal on-chain “company” and delegates limited portfolio-management powers to an AI agent.

The AI is an analyst and proposer. Deterministic code creates transactions. On-chain policy is the final authority.

## 2. Source-of-truth order

When documents disagree, use this order:

1. `AGENTS.md` — immutable product and safety invariants.
2. `docs/THREAT_MODEL.md` — security boundaries.
3. `docs/PRODUCT_SPEC.md` — user-visible behavior.
4. `docs/ARCHITECTURE.md` — current technical design.
5. `docs/IMPLEMENTATION_PLAN.md` — sequencing, not product authority.
6. Code and tests.

If code contradicts an invariant, fix the code or stop and request a product decision. Do not silently weaken an invariant.

## 3. Non-negotiable invariants

### Ownership and custody

- Every company is a separate Safe smart account.
- MVP allows one company per owner wallet.
- The connected EOA remains the Safe owner and has unrestricted withdrawal/control rights.
- The platform, backend, LLM provider, bundler, catalog maintainer, and agent never become custodians.
- The agent must never transfer user assets to an arbitrary external recipient.
- Loss of PostgreSQL or the backend must not prevent owner access to funds through standard Safe tooling.

### Agent authority

- Confirm and YOLO use the same analysis, planning, validation, quote, and simulation pipeline.
- Confirm requires an owner signature for the exact batch.
- YOLO uses a unique per-Safe session key with an expiry; 30 days is the initial default.
- Switching YOLO to Confirm revokes the active session on-chain. A database flag is insufficient.
- The agent cannot install modules, replace policy, change allowlists/limits, add owners, upgrade contracts, or enable another session.
- Policy changes require the Safe owner.
- The agent cannot directly borrow, create debt, use perps, or create account-level leverage.
- An approved vault may have clearly disclosed internal leverage.

### LLM boundary

- LLM output is never trusted as transaction data.
- The LLM may output only a validated structured proposal: target allocations, ranked catalog IDs, confidence, thesis, evidence IDs, and exit reasons.
- The LLM must never supply contract addresses, calldata, approvals, router targets, slippage, `minAmountOut`, Merkle proofs, or signatures.
- Collectors, catalog, deterministic planner, quote engine, and chain clients construct all executable data.
- Invalid or unavailable LLM output means no normal trade; DCA cash stays in USDC and the worker retries later.
- Emergency monitoring must continue without an LLM.

### Execution and policy

- First production chain is Ethereum mainnet. Development uses local/mainnet fork and Sepolia.
- Safe is extended through Safe7579 Adapter and Smart Sessions; do not build a custom smart account or session-key framework unless the approved spike proves the standard path cannot enforce required invariants.
- The per-Safe allowlist is committed on-chain as a Merkle root. Updating an external catalog never expands an existing user's authority.
- Contracts and adapters are immutable. New releases deploy new addresses and require owner-approved migration.
- The owner remains unrestricted; agent restrictions apply to the Smart Session.
- All normal execution requires at least two independent quotes. Emergency exit may use one allowlisted, simulated route.
- Every batch must pass RPC/ERC-4337 simulation before Confirm presentation or YOLO submission.
- Normal execution fails closed on stale oracle, quote/oracle deviation, failed simulation, expired key, insufficient gas, invalid proof, or breached user limit.

### Funds and gas

- Official investment deposit flow accepts USDC.
- ETH is funded separately for the Safe's own ERC-4337 gas.
- There is no mandatory platform paymaster and users do not subsidize one another.
- UI recommends a dynamic ETH reserve for approximately three maximum batch operations.
- The system does not automatically sell USDC or investments for gas without a future explicit owner permission.
- Uninvested DCA capital is a separate Cash/DCA buffer, outside Reserve/Yield/Venture target percentages.

### Portfolio model

- Reserve: long-term assets; initial set is cbBTC, WETH, PAXG. Default internal weights are 50/30/20.
- Yield: approved ERC-4626 vaults with any catalog-approved underlying.
- Venture: liquid post-listing ERC-20 tokens only. No presales, launchpads, NFTs, vesting deals, or illiquid private positions.
- Show both strategy-layer allocation and underlying economic exposure.
- Reserve sells only for rebalancing, owner liquidity, or emergency.
- Yield and Venture may rotate inside layer ranges only when deterministic checks show a net improvement and all hold/turnover/cost limits pass.
- No system-wide concentration ceiling. Defaults are editable by the owner, including up to 100%.

## 4. Product defaults, not hard limits

- Conservative: Reserve 60%, Yield 35%, Venture 5%.
- Balanced: Reserve 50%, Yield 35%, Venture 15%.
- Aggressive: Reserve 40%, Yield 30%, Venture 30%.
- Reserve internal split: cbBTC 50%, WETH 30%, PAXG 20%.
- Yield single-position default: 40% of the Yield layer.
- Venture single-position default: 25% of the Venture layer.
- Venture minimum hold default: 7 days.
- Venture monthly turnover default: 100% of the layer.
- Maximum execution-cost ratio default: 0.5%.
- Dynamic slippage ceiling defaults: 0.5% for Reserve/Yield and 1% for Venture.
- Confirm proposal validity: 10 minutes.

All defaults above are owner-editable. Security validations at trust boundaries are not optional.

## 5. Catalog rules

- Official first release targets 50+ entries; this does not mean 50 custom integrations.
- Execution types stay generic: liquid ERC-20 swaps and ERC-4626 vault interactions.
- Candidate import is automated; official inclusion requires human review through a pull request.
- Catalog entries include exact chain/address/type/underlying/oracle/risk metadata and signed security advisories.
- Risk is presented as Low/Medium/High plus explainable component scores.
- All presets may see all risk tiers. The owner chooses projects and limits.
- Only assets with an accepted reliable oracle are executable in MVP. Chainlink is the default authority; do not silently substitute spot quotes as an oracle.

## 6. Analysis and data rules

- Deterministic collectors scan the entire catalog.
- The LLM analyzes a shortlist of approximately 5–10 current/changed/top-candidate projects, not all 50+ daily.
- Data sources are allowlisted collectors: RPC/on-chain state, Chainlink, DefiLlama, official governance feeds, audits, releases, and signed security advisories.
- Do not give the investment LLM an unrestricted browser.
- Store normalized evidence, prompt/schema hashes, provider/model metadata, parameters, raw structured output, validation result, simulation, and execution result in PostgreSQL.
- Full decision journal is private. Only a proposal hash and actual transactions are public on-chain.

## 7. Emergency behavior

- New deposits into a critically flagged position stop immediately.
- In YOLO, a deterministic critical signal may trigger an allowlisted, simulated exit to USDC.
- In Confirm, the same condition creates an urgent owner proposal.
- Critical signals come only from deterministic on-chain checks or signed security advisories from catalog keys trusted by the installation. LLM/news text alone cannot trigger an emergency sale.
- Emergency exits may bypass hold and turnover limits, but never recipient, allowlist, oracle, slippage, simulation, or session constraints.

## 8. Self-hosting and providers

- The whole project is AGPL-3.0 and must run via Docker Compose without the project's hosted backend.
- Configurable dependencies: Ethereum RPC, ERC-4337 bundler, quote-provider API keys, LLM endpoint/model, trusted catalog keys.
- CLIProxyAPI may be an optional local Compose profile. It owns its OAuth credentials; core services see only an OpenAI-compatible endpoint. Never copy OAuth tokens into the application database or logs.
- Local models and standard API-key/OpenAI-compatible endpoints remain first-class.

## 9. MVP user interface

Only five top-level areas:

1. Onboarding.
2. Dashboard.
3. Agent and decision journal.
4. Catalog.
5. Settings, withdrawal, pause, and close.

Do not add social features, agent marketplace, DAO, multi-company, employee roles, native mobile apps, leverage trading, or arbitrary external agents to MVP.

## 10. Engineering stack and shape

- Bun workspaces.
- `apps/web`: TanStack Start.
- `apps/server`: Elysia API plus scheduler/worker in one deployable service until measured load requires separation.
- `packages/domain`: shared schemas and pure deterministic logic.
- `packages/catalog`: catalog schema, validation, Merkle construction, and signed advisories.
- `packages/chain`: viem clients, Safe/ERC-4337 integration, quotes, simulation.
- `contracts`: Solidity/Foundry contracts and tests.
- PostgreSQL + Drizzle migrations.
- Docker Compose: web, server, postgres; optional CLIProxyAPI profile. Do not include an Ethereum node or bundler by default.

## 11. Required engineering practice

- Money/security logic starts with a failing test and leaves a runnable check.
- Contract work requires unit, fuzz, invariant, and mainnet-fork tests where applicable.
- Validate every external response at ingress. Never spread provider-specific JSON beyond its adapter.
- Use integers/BigInt for token amounts and basis points for ratios. Never use JS floating point for money.
- Store chain IDs and addresses explicitly; normalize/checksum only for display and compare canonical bytes.
- Deny by default.
- Do not commit, push, deploy, or publish contract addresses without explicit user approval.
- Before claiming completion, run the relevant full verification commands against the final working tree.

## 12. Known design spike — do not guess

Before implementing money-moving contracts, prove on Sepolia/local fork whether Safe7579 Smart Sessions action policies can inspect and enforce the complete batched execution needed by aggregator swaps and ERC-4626 operations, including accounting across actions.

The spike must choose one minimal safe path:

1. direct Smart Sessions action policies over each batch action; or
2. one narrowly scoped executor/adapter module whose calldata and postconditions are checked by `InvestmentPolicy`.

Do not use unrestricted `delegatecall`, arbitrary router calldata, unlimited token approvals, or a sudo session to make the demo work. Record the result as an ADR and update `docs/ARCHITECTURE.md` before production contract implementation.

## 13. Mainnet policy

The user chose not to technically block unaudited mainnet or YOLO. Therefore:

- show a persistent `Unaudited` state;
- require a separate signed risk acknowledgement before enabling YOLO on mainnet;
- publish source and verification status;
- never describe the system as audited or safe without evidence.

The official readiness gate is defined in `docs/PRODUCT_SPEC.md` and `docs/IMPLEMENTATION_PLAN.md`.
