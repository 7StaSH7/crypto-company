# Crypto Company MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: use `subagent-driven-development` (recommended) or `executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a self-hosted testnet MVP where one owner creates a Safe company, configures a constrained portfolio policy, and executes the same validated investment plan through Confirm or a scoped YOLO session.

**Architecture:** A Bun monorepo contains TanStack Start web, one Elysia server/scheduler, pure shared domain/catalog packages, viem/Safe integration, PostgreSQL/Drizzle, and a Foundry contract project. Safe7579 Smart Sessions provide delegated validation; custom contracts are limited to the minimum policy/execution path proven by an initial spike.

**Tech Stack:** Bun, TypeScript, TanStack Start, Elysia, Drizzle, PostgreSQL, viem/wagmi, Safe, ERC-4337, ERC-7579 Smart Sessions, Solidity, Foundry, Docker Compose.

---

## Delivery rules

- Do not start later phases before the Safe/session/execution spike selects a safe contract shape.
- TDD for money, permissions, parsing, and state transitions.
- Every phase ends with runnable verification and updated documentation.
- Do not commit, push, deploy, or publish addresses without explicit user approval.
- No mainnet deployment command belongs in an automated test or default script.

## Planned repository map

```text
apps/
  web/
  server/
packages/
  domain/
  catalog/
  chain/
contracts/
  src/
  test/
  script/
docs/
  adr/
  PRODUCT_SPEC.md
  ARCHITECTURE.md
  THREAT_MODEL.md
  IMPLEMENTATION_PLAN.md
catalog/
  schema/
  official/
  candidates/
docker-compose.yml
Dockerfile.web
Dockerfile.server
package.json
bun.lock
foundry.toml
```

## Phase 0 — Repository and executable skeleton

### Task 0.1: Initialize version control and Bun workspace

**Files:**

- Create: `.gitignore`
- Create: `package.json`
- Create: `tsconfig.base.json`
- Create: `bunfig.toml`
- Create: `LICENSE`

- [ ] Run `git init` from the repository root.
- [ ] Add Bun workspace globs for `apps/*` and `packages/*`.
- [ ] Enable strict TypeScript, `noUncheckedIndexedAccess`, and bundler module resolution.
- [ ] Add root scripts: `typecheck`, `test`, `lint`, `format:check`, `contracts:test`, `verify`.
- [ ] Add AGPL-3.0 license text.
- [ ] Run `bun install` and commit the generated `bun.lock` only after user approval.

**Verification:**

```bash
bun install --frozen-lockfile
bun run typecheck
```

Expected: dependencies install from the lockfile and typecheck exits 0, even while packages contain only minimal entry points.

### Task 0.2: Create minimal packages and apps

**Files:**

- Create: `apps/web/package.json`
- Create: `apps/server/package.json`
- Create: `packages/domain/package.json`
- Create: `packages/catalog/package.json`
- Create: `packages/chain/package.json`
- Create: one minimal `src/index.ts` per package/app

- [ ] Bootstrap TanStack Start in `apps/web` without demo routes/components.
- [ ] Create one Elysia `/health/live` endpoint in `apps/server`.
- [ ] Export one placeholder-free public module from each package.
- [ ] Configure workspace imports without a separate build step during development.
- [ ] Add one Bun test that calls the Elysia health handler in-process.

**Verification:**

```bash
bun run typecheck
bun test
bun --cwd apps/web run build
```

Expected: all commands exit 0 and the server test asserts HTTP 200 with a fixed health schema.

### Task 0.3: Add PostgreSQL/Drizzle and Docker Compose

**Files:**

- Create: `apps/server/src/db/schema.ts`
- Create: `apps/server/drizzle.config.ts`
- Create: `docker-compose.yml`
- Create: `Dockerfile.web`
- Create: `Dockerfile.server`
- Create: `.env.example`

- [ ] Add PostgreSQL and Drizzle dependencies.
- [ ] Define only initial `users`, `web_sessions`, and `companies` tables.
- [ ] Generate the first SQL migration.
- [ ] Add `web`, `server`, and `postgres` services.
- [ ] Add an optional `subscriptions` Compose profile for an external CLIProxyAPI image/config without importing OAuth tokens into core services.
- [ ] Add health checks and persistent PostgreSQL volume.
- [ ] Document required RPC/bundler/provider variables with empty values, never fake secrets.

**Verification:**

```bash
docker compose config
docker compose up -d postgres
docker compose run --rm server bun run db:migrate
docker compose down
```

Expected: Compose validates, PostgreSQL becomes healthy, and migration exits 0.

## Phase 1 — Mandatory Safe/ERC-7579 spikes

### Task 1.1: Prove user-funded Safe ERC-4337 operation

**Files:**

- Create: `packages/chain/src/safe/spike-user-funded.ts`
- Create: `packages/chain/test/safe-user-funded.test.ts`
- Create: `docs/adr/0001-safe-entrypoint-and-gas.md`

- [ ] Pin exact Safe, Safe7579 Adapter, Smart Sessions, EntryPoint, viem/permissionless, and bundler-compatible versions.
- [ ] On Sepolia, derive/create one owner-controlled Safe using test-only keys supplied via environment.
- [ ] Fund the Safe with Sepolia ETH; use no paymaster.
- [ ] Submit one owner-signed no-value UserOperation and record receipt/gas accounting.
- [ ] Add a test that validates the prepared operation contains no paymaster data.
- [ ] Record exact addresses/versions and evidence in ADR 0001.

**Verification:**

```bash
bun test packages/chain/test/safe-user-funded.test.ts
bun run packages/chain/src/safe/spike-user-funded.ts
```

Expected: local test passes; the opt-in Sepolia command returns a real UserOperation receipt and demonstrates gas charged to that account's prefund/balance.

### Task 1.2: Prove scoped session expiry/revoke

**Files:**

- Create: `packages/chain/src/safe/spike-session.ts`
- Create: `packages/chain/test/smart-session.test.ts`
- Create: `docs/adr/0002-smart-session-permissions.md`

- [ ] Install/enable a non-sudo Smart Session for one harmless test target/selector.
- [ ] Execute the allowed call with the session key.
- [ ] Prove a different target and module-management selector revert.
- [ ] Prove expiry rejects execution.
- [ ] Revoke on-chain and prove the previously valid key rejects.
- [ ] Record permission encoding and attestation/registry requirements.

**Verification:**

```bash
bun test packages/chain/test/smart-session.test.ts
```

Expected: allowed case passes; forbidden target, forbidden selector, expired session, and revoked session all fail for the expected validation reason.

### Task 1.3: Choose direct policies or narrow executor

**Files:**

- Create: `contracts/src/spike/SpikeInvestmentPolicy.sol`
- Create: `contracts/test/SpikeInvestmentPolicy.t.sol`
- Create: `docs/adr/0003-investment-execution-shape.md`
- Modify: `docs/ARCHITECTURE.md`

- [ ] Write a Foundry test plan for an atomic two-action swap/deposit batch.
- [ ] Attempt direct Smart Sessions action-policy validation of every action, amount, recipient, proof, and aggregate spend.
- [ ] If cross-action/postcondition enforcement cannot be proven, implement the smallest narrow executor prototype.
- [ ] Test external-recipient, arbitrary-target, unlimited-approval, unknown-proof, excessive-spend, and partial-execution attacks.
- [ ] Select the path with the smaller verified authority/audit surface, not the shorter demo.
- [ ] Record rejected path and evidence in ADR 0003.
- [ ] Update Architecture to remove the unselected candidate.

**Verification:**

```bash
forge test --match-path contracts/test/SpikeInvestmentPolicy.t.sol -vvv
```

Expected: the selected allowed batch succeeds atomically and every listed attack reverts.

**Gate:** Do not start Phase 2 until ADRs 0001–0003 are reviewed and approved.

## Phase 2 — Pure domain and catalog

### Task 2.1: Implement fixed-point portfolio policy types

**Files:**

- Create: `packages/domain/src/policy.ts`
- Create: `packages/domain/src/money.ts`
- Create: `packages/domain/test/policy.test.ts`

- [ ] Define basis-point and scaled-USD helpers using `bigint`.
- [ ] Define Cash/Reserve/Yield/Venture targets, economic exposure limits, DCA, concentration, hold, turnover, slippage, and cost policy.
- [ ] Validate target sums/ranges and reject floating-point inputs.
- [ ] Encode the three defaults and Reserve 50/30/20 default.
- [ ] Test boundary values including editable 100% concentration.

**Verification:**

```bash
bun test packages/domain/test/policy.test.ts
```

Expected: defaults validate; malformed totals, negative values, overflow-like input, and fractional-number input reject.

### Task 2.2: Implement position/exposure and execution eligibility

**Files:**

- Create: `packages/domain/src/portfolio.ts`
- Create: `packages/domain/src/eligibility.ts`
- Create: `packages/domain/test/eligibility.test.ts`

- [ ] Calculate strategy-layer and economic-underlying exposure separately.
- [ ] Implement DCA due/max-tranche checks.
- [ ] Implement Reserve sale reason restriction.
- [ ] Implement Yield/Venture hold, turnover, concentration, and execution-cost checks.
- [ ] Implement emergency bypass only for hold/turnover.
- [ ] Test a Yield WETH vault contributes to Yield and ETH exposure.

**Verification:**

```bash
bun test packages/domain/test/eligibility.test.ts
```

Expected: every owner policy rule has at least one allow and one reject case.

### Task 2.3: Define catalog schema and Merkle vectors

**Files:**

- Create: `catalog/schema/catalog.schema.json`
- Create: `packages/catalog/src/schema.ts`
- Create: `packages/catalog/src/merkle.ts`
- Create: `packages/catalog/test/merkle.test.ts`
- Create: `contracts/src/libraries/CatalogLeaf.sol`
- Create: `contracts/test/CatalogLeaf.t.sol`
- Create: `docs/adr/0004-catalog-leaf-encoding.md`

- [ ] Define versioned Reserve token, Venture token, ERC-4626 vault, oracle, and execution metadata.
- [ ] Define canonical leaf encoding including chain/type/address/underlying/oracle/limits/metadata hash.
- [ ] Generate fixed JSON test vectors in TypeScript.
- [ ] Verify Solidity computes identical leaf/root/proofs.
- [ ] Reject duplicate IDs/addresses, zero addresses, chain mismatch, and unknown types.

**Verification:**

```bash
bun test packages/catalog/test/merkle.test.ts
forge test --match-path contracts/test/CatalogLeaf.t.sol
```

Expected: TypeScript and Solidity hashes match every shared vector exactly.

### Task 2.4: Build candidate importer and human-review artifact

**Files:**

- Create: `packages/catalog/src/import-candidates.ts`
- Create: `packages/catalog/src/validate-onchain.ts`
- Create: `catalog/candidates/.gitkeep`
- Create: `catalog/official/ethereum.json`
- Create: `packages/catalog/test/import.test.ts`

- [ ] Import candidate metadata into `catalog/candidates`, never directly into official catalog.
- [ ] Validate bytecode, ERC-20/ERC-4626 behavior, underlying, oracle metadata, and duplicates at an explicit block.
- [ ] Produce a review report with failures and source hashes.
- [ ] Seed official catalog only through manually reviewed entries.
- [ ] Do not claim 50+ official entries until every entry passes CI and human review.

**Verification:**

```bash
bun run catalog:validate
bun test packages/catalog/test/import.test.ts
```

Expected: malformed fixtures reject and official catalog validates deterministically.

## Phase 3 — Production contracts

### Task 3.1: Implement InvestmentPolicy configuration

**Files:**

- Create: exact production paths selected by ADR 0003 under `contracts/src/`
- Create: corresponding tests under `contracts/test/`

- [ ] Implement per-Safe config/root/version, DCA state, expiry binding, and owner-only configuration path.
- [ ] Deny unknown selectors/actions by default.
- [ ] Prevent session from changing config/root/modules/sessions.
- [ ] Emit versioned configuration and proposal-hash events.
- [ ] Test owner freedom separately from session restrictions.

### Task 3.2: Implement typed swap and ERC-4626 execution

- [ ] Support only exact-input swaps through reviewed provider execution shapes selected by ADR.
- [ ] Enforce Safe recipient, exact spend, min output, oracle freshness/deviation, and approval postconditions.
- [ ] Support ERC-4626 deposit/redeem with exact vault/asset proof and minimum shares/assets.
- [ ] Reject direct debt/leverage selectors.
- [ ] Add malicious router/token/vault fixtures.

### Task 3.3: Add fuzz and invariants

Required invariants:

- [ ] Agent never reduces Safe assets without allowed output returning to Safe.
- [ ] Agent never leaves unauthorized/unbounded allowance.
- [ ] Agent never changes ownership/module/policy/session/root.
- [ ] DCA cannot execute early or over tranche.
- [ ] Invalid/expired/revoked proof/session never executes.
- [ ] Batch is atomic.

**Verification for Phase 3:**

```bash
forge fmt --check
forge build
forge test
forge test --match-contract '*Invariant*' -vv
```

Expected: all commands exit 0 with no failing fuzz/invariant case.

## Phase 4 — Authentication, persistence, and recovery

### Task 4.1: Implement SIWE

**Files:**

- Create: `apps/server/src/auth/routes.ts`
- Create: `apps/server/src/auth/service.ts`
- Create: `apps/server/test/auth.test.ts`

- [ ] Issue random single-use nonce.
- [ ] Verify domain, URI, chain, address, issued-at, expiry, and signature.
- [ ] Consume nonce transactionally.
- [ ] Store only hashed web session identifiers.
- [ ] Set secure httpOnly same-site cookie.
- [ ] Test replay, wrong domain, expiry, and signature mismatch.

### Task 4.2: Add versioned company and journal tables

**Files:**

- Modify: `apps/server/src/db/schema.ts`
- Create: new Drizzle SQL migration
- Create: `apps/server/test/db-state.test.ts`

- [ ] Add tables described in Architecture, starting only with fields used by implemented flows.
- [ ] Make decision artifacts append-only/version-referenced.
- [ ] Add unique active-plan constraint per Safe.
- [ ] Test transactional run claim and duplicate prevention.

### Task 4.3: Implement key encryption and recovery

**Files:**

- Create: `apps/server/src/keys/session-key-store.ts`
- Create: `apps/server/test/session-key-store.test.ts`
- Create: `apps/server/src/company/import.ts`

- [ ] Encrypt/decrypt per-Safe session keys with authenticated encryption using an installation secret.
- [ ] Never return plaintext through API or logs.
- [ ] Implement owner-authenticated Safe import by address.
- [ ] Surface active on-chain sessions and require revoke/new session after state loss.
- [ ] Test database ciphertext cannot be used as a private key and tampering rejects.

**Verification for Phase 4:**

```bash
bun test apps/server/test/auth.test.ts apps/server/test/db-state.test.ts apps/server/test/session-key-store.test.ts
```

Expected: all tests pass, including replay/tamper/concurrency rejection.

## Phase 5 — Data, scoring, and LLM

### Task 5.1: Implement collector boundary

**Files:**

- Create: `apps/server/src/collectors/`
- Create: `packages/domain/src/evidence.ts`
- Create: provider fixture tests under `apps/server/test/collectors/`

- [ ] Implement RPC/Chainlink and DefiLlama adapters first.
- [ ] Add official feed/audit/advisory adapters only when an official catalog entry needs them.
- [ ] Normalize source ID, timestamp/block, freshness, payload hash, and metrics.
- [ ] Treat external text as delimited data.
- [ ] Reject stale/malformed/unknown-unit payloads.

### Task 5.2: Implement deterministic risk and shortlist

- [ ] Compute explainable component score and Low/Medium/High tier.
- [ ] Include current positions, materially changed projects, and top eligible candidates.
- [ ] Cap LLM shortlist at configured 5–10 entries.
- [ ] Test that catalog order does not alter deterministic result.

### Task 5.3: Implement OpenAI-compatible proposal client

**Files:**

- Create: `apps/server/src/llm/client.ts`
- Create: `packages/domain/src/agent-proposal.ts`
- Create: `apps/server/test/llm.test.ts`

- [ ] Define strict versioned proposal schema with catalog IDs/evidence IDs only.
- [ ] Store prompt/schema hash and model metadata.
- [ ] Bound timeout/retries.
- [ ] Reject addresses, calldata-like fields, unknown IDs, invalid weights, and missing evidence.
- [ ] Support local/standard endpoint configuration.
- [ ] Treat CLIProxyAPI as just an optional external endpoint.

**Verification for Phase 5:**

```bash
bun test apps/server/test/collectors apps/server/test/llm.test.ts packages/domain/test
```

Expected: hostile fixtures fail closed; valid fixed fixture produces deterministic validated intent.

## Phase 6 — Quotes, planning, simulation, and execution

### Task 6.1: Normalize quote providers

**Files:**

- Create: `packages/chain/src/quotes/{one-inch,zero-x,paraswap,uniswap}.ts`
- Create: `packages/chain/test/quotes.test.ts`

- [ ] Decode every provider into one `Quote` type.
- [ ] Validate chain/tokens/input/recipient/target/allowance/expiry.
- [ ] Calculate net output with fixed-point costs.
- [ ] Require two sources normally and allow one only for emergency.
- [ ] Test malicious recipient, target, amount, and stale quote fixtures.

### Task 6.2: Build typed execution plan

**Files:**

- Create: `apps/server/src/planner/plan.ts`
- Create: `apps/server/test/planner.test.ts`

- [ ] Convert validated target intent into portfolio deltas.
- [ ] Apply all policy rules and remove uneconomic deltas.
- [ ] Bind explicit block/config/root/deadline.
- [ ] Encode only the execution shape chosen in ADR 0003.
- [ ] Compute deterministic proposal/plan hash.

### Task 6.3: Simulate and submit

**Files:**

- Create: `packages/chain/src/simulation.ts`
- Create: `packages/chain/src/user-operation.ts`
- Create: `apps/server/test/execution.test.ts`

- [ ] Perform complete RPC/bundler simulation.
- [ ] Validate token/share/ETH deltas and gas.
- [ ] Freeze 10-minute Confirm proposal.
- [ ] In Confirm, return owner-signable exact UserOperation.
- [ ] In YOLO, decrypt only that Safe's key, sign, submit, then discard plaintext.
- [ ] Rebuild on root/nonce/state/deadline changes.
- [ ] Index receipt idempotently.

**Verification for Phase 6:**

```bash
bun test packages/chain/test apps/server/test/planner.test.ts apps/server/test/execution.test.ts
forge test
```

Expected: exact normal/emergency route rules pass; every malformed or changed-state plan rejects.

## Phase 7 — Scheduler, emergency, and metrics

### Task 7.1: Add PostgreSQL-backed scheduler

- [ ] Claim due company transactionally.
- [ ] Prevent concurrent active normal runs per Safe.
- [ ] Retry provider/LLM failures with bounded backoff.
- [ ] Keep missed DCA in USDC.
- [ ] Continue deterministic emergency monitoring without LLM.

### Task 7.2: Add pause and signed advisories

- [ ] Pause on stale oracle, failed simulation, invalid proof, expired key, low gas, and provider validation failure.
- [ ] Verify signed advisory key/scope/expiry/replay.
- [ ] Block new entry.
- [ ] Generate Confirm urgent exit or YOLO simulated exit to USDC.
- [ ] Prove LLM/news content alone cannot set critical status.

### Task 7.3: Add portfolio snapshots and benchmark

- [ ] Index known Safe positions at explicit blocks.
- [ ] Calculate strategy and underlying exposure.
- [ ] Separate deposits/withdrawals from time-weighted return.
- [ ] Compute passive-policy benchmark and cost attribution.
- [ ] Show unavailable rather than inventing unexplained attribution.

**Verification for Phase 7:**

```bash
bun test apps/server/test/scheduler.test.ts apps/server/test/emergency.test.ts packages/domain/test/performance.test.ts
```

Expected: duplicate execution is prevented; every pause/emergency/benchmark fixture has internally consistent totals.

## Phase 8 — Five-screen web MVP

### Task 8.1: Onboarding

- [ ] Connect injected wallet/WalletConnect.
- [ ] SIWE.
- [ ] Create/import Safe.
- [ ] Configure preset/custom policy and catalog root.
- [ ] Enable Confirm or signed YOLO session/risk acknowledgement.
- [ ] Fund USDC and show dynamic ETH recommendation.

### Task 8.2: Dashboard

- [ ] Display total value, four buckets, underlying exposure, positions, tiers, returns, benchmark, attribution, gas health, and mode/pause status.
- [ ] Every metric shows valuation freshness.
- [ ] Unknown tokens are visible but not agent-tradable.

### Task 8.3: Agent and Catalog

- [ ] Show current evidence/shortlist/proposal/journal.
- [ ] Decode exact Confirm batch, outputs, slippage, gas, and simulation.
- [ ] Expired proposal requires replan.
- [ ] Catalog supports search/filter, factors, exact addresses, opt-in, and limits.

### Task 8.4: Settings and recovery

- [ ] Edit owner policy through an explicit signature.
- [ ] Revoke YOLO on-chain when switching to Confirm.
- [ ] Pause/resume.
- [ ] Withdraw/close with owner-selected recipient; agent never selects it.
- [ ] Import Safe after fresh database and guide revoke/new session.
- [ ] Add in-app and optional Web Push notifications.

**Verification for Phase 8:**

```bash
bun --cwd apps/web run build
bun test
bun run e2e
```

Expected: build exits 0 and Playwright covers onboarding, Confirm, YOLO enable/revoke, pause, withdrawal, expired proposal, and recovery against the test environment.

## Phase 9 — Testnet, fork, and mainnet-readiness evidence

### Task 9.1: Local mainnet-fork matrix

- [ ] Pin a mainnet block for reproducible baseline tests.
- [ ] Test exact approved Uniswap/aggregator execution shapes.
- [ ] Test representative ERC-4626 behavior classes and Chainlink feeds.
- [ ] Test cbBTC/WETH/PAXG valuation and dual exposure.
- [ ] Keep a separate optional latest-block smoke suite for drift detection.

### Task 9.2: Sepolia end-to-end

- [ ] Deploy/verify immutable testnet policy/execution contracts.
- [ ] Run owner-funded, no-paymaster Safe creation.
- [ ] Complete onboarding, DCA, Confirm, YOLO, revoke, pause, emergency, and recovery.
- [ ] Publish addresses and exact source commit only after user approval.

### Task 9.3: Security/readiness gate

- [ ] Run full Bun tests/typecheck/build/e2e.
- [ ] Run full Foundry unit/fuzz/invariant/fork tests.
- [ ] Run dependency/secret scans.
- [ ] Verify no unknown unlimited allowances after all flows.
- [ ] Shut down backend/PostgreSQL and prove owner withdrawal through Safe.
- [ ] Document all known issues.
- [ ] Add persistent `Unaudited` UI and signed mainnet YOLO acknowledgement.
- [ ] Verify published source/addresses if a mainnet deployment is later approved.

**Final verification command:**

```bash
bun run verify && forge fmt --check && forge build && forge test && docker compose config
```

Expected: exit 0 with no test, build, format, type, or Compose failures. Mainnet deployment remains a separate explicit user-approved action.

## Deferred work — do not scaffold

- multi-owner/multi-company;
- custom recovery/social recovery;
- CoW settlement;
- non-ERC-4626 custom protocol adapters such as direct Convex integration;
- external agent marketplace;
- cross-chain execution;
- paymaster/gas conversion;
- hosted billing;
- native mobile apps;
- Kubernetes.

Add these only after a new specification and measured MVP need.
