# Threat Model

## 1. Scope

This threat model covers the MVP described in `PRODUCT_SPEC.md` and `ARCHITECTURE.md`:

- Ethereum Safe smart accounts;
- Safe7579 Adapter and Smart Sessions;
- custom InvestmentPolicy and any required narrow executor/adapters;
- ERC-4337 bundler flow;
- catalog/Merkle allowlist;
- Elysia backend/scheduler;
- TanStack Start web application;
- PostgreSQL journal/configuration;
- quote, RPC, oracle, collector, and LLM integrations;
- optional CLIProxyAPI sidecar.

It does not claim to cover future chains, arbitrary agents, custom non-ERC-4626 strategies, social recovery, multi-owner companies, or retail regulatory obligations.

## 2. Security objectives

Priority order:

1. Owner can always regain direct control and withdraw using the Safe owner key.
2. Agent cannot transfer assets to an attacker or exceed owner-granted authority.
3. Compromise of one session key cannot affect another Safe.
4. LLM/provider/catalog data cannot become executable authority without deterministic and on-chain validation.
5. A failed/degraded dependency causes no normal trade.
6. Every executed action can be tied to policy, plan, simulation, journal hash, and on-chain receipt.
7. Loss of off-chain state may stop automation or lose history but not custody.

Availability and strategy performance are subordinate to asset safety.

## 3. Protected assets

### On-chain

- Safe-held USDC, ETH, cbBTC, WETH, PAXG, Venture tokens, and ERC-4626 shares;
- owner configuration and personalized catalog root;
- active session permissions;
- transaction nonces and replay protection;
- proposal hashes and events.

### Off-chain

- encrypted per-Safe session private keys;
- installation encryption master key;
- provider API keys and optional CLIProxyAPI credentials;
- SIWE web sessions;
- private decision journal;
- policy/catalog snapshots and Merkle proofs;
- trusted advisory public-key configuration;
- normalized evidence and performance history.

## 4. Trust boundaries

```text
Owner wallet ──signature boundary── Web/backend
Web ──HTTP/session boundary── Elysia
Elysia ──secret boundary── PostgreSQL / master key
Elysia ──untrusted network── RPC, bundler, quotes, feeds, LLM
Planner ──typed-data boundary── chain encoder
Session key ──ERC-4337 boundary── EntryPoint/Safe7579/Smart Sessions
Smart Session ──policy boundary── Investment execution
Catalog maintainers ──signature/PR boundary── self-host installation
```

All external networks and content are untrusted. A provider's successful HTTP response is not proof of correctness.

## 5. Actors and capabilities

### Malicious external attacker

May exploit public web/API, dependencies, contracts, RPC inconsistencies, leaked secrets, quote endpoints, or browser supply chain.

### Compromised backend

May read database state and attempt to use active session keys. It must remain unable to exceed each Safe's on-chain session/policy.

### Compromised LLM or prompt injection

May return arbitrary strings, false rankings, unknown IDs, extreme weights, or instructions to bypass safeguards.

### Malicious/compromised quote provider

May return poor prices, arbitrary calldata, malicious allowance target, attacker recipient, stale route, or understated gas.

### Malicious catalog contribution/maintainer key

May add the wrong contract/oracle metadata or publish a false emergency advisory.

### Malicious RPC/bundler

May censor, delay, lie about reads/simulation, manipulate gas estimates, or submit invalid/reordered data. It cannot forge owner/session signatures.

### Vulnerable/compromised DeFi protocol

May lose funds, block withdrawals, change upgradeable implementation, manipulate shares, or provide misleading APY.

### Owner mistake

May choose 100% concentration, High-risk entries, weak wallet security, insufficient gas, or unaudited YOLO. The product must make these choices explicit but does not impose global investment ceilings.

## 6. Fundamental security invariants

The following must hold under all agent/session execution paths:

1. Output assets remain in the same Safe.
2. No external native/ERC-20 transfer is permitted for the agent.
3. Every target and action has a valid personalized catalog proof or is an exact built-in safety action.
4. Agent cannot modify owners, threshold, modules, fallback handler, guard, root, policy, trusted keys, or sessions.
5. Agent cannot grant/reuse unlimited approvals.
6. Direct debt/leverage actions are impossible.
7. Expired/revoked sessions cannot validate.
8. A policy proof is bound to chain, Safe/config version, contract type, and reviewed metadata.
9. Emergency exit can reduce exposure only to the Safe's allowed USDC and cannot redirect proceeds.
10. Policy rejection reverts the entire atomic batch.

## 7. Threats and mitigations

### T1 — Session key theft

**Impact:** attacker attempts all operations permitted by that Safe's active session.

**Mitigations:**

- unique key per Safe;
- encrypted at rest;
- installation secret outside PostgreSQL;
- default 30-day expiry;
- no permission to alter session/policy;
- DCA, amount, catalog, recipient, gas, slippage, hold, turnover, and exposure checks;
- owner can revoke with standard Safe control;
- switching to Confirm revokes on-chain;
- secret redaction and no plaintext logs.

**Residual risk:** attacker can still perform strategically harmful but policy-valid trades. Limits must be understandable and defaults conservative, but the user may loosen them.

### T2 — Installation master-key theft

**Impact:** decrypts all session keys in one installation.

**Mitigations:**

- Docker secret/file permission support;
- never store master key in PostgreSQL;
- rotate by generating new per-Safe sessions and revoking old ones;
- hosted deployment may use KMS later;
- per-Safe on-chain limits cap blast radius.

**Residual risk:** all active sessions in that installation are exposed until revoked.

### T3 — LLM prompt injection or malicious model

**Impact:** malicious proposal, concentration, fake address, or safety-bypass request.

**Mitigations:**

- no unrestricted browser/tool access;
- allowlisted collectors sanitize and normalize evidence;
- strict versioned JSON schema;
- catalog IDs only;
- unknown IDs/weights/evidence fail validation;
- LLM cannot produce executable fields;
- deterministic planner and on-chain policy;
- store raw output for review.

**Residual risk:** policy-valid choices can still underperform. This is strategy risk, not custody safety.

### T4 — Malicious swap quote/calldata

**Impact:** token theft, bad fill, malicious approval, attacker recipient.

**Mitigations:**

- provider adapters validate exact tokens/amounts/chain;
- at least two quotes normally;
- allowlisted targets/allowance targets;
- exact/ephemeral approval model selected by execution spike;
- recipient fixed to Safe;
- oracle deviation and slippage bounds;
- complete simulation and expected balance-delta checks;
- on-chain policy/postconditions;
- no arbitrary router calldata exposed to session.

**Residual risk:** allowlisted router compromise. Execution isolation should limit loss to exact input, and emergency/pause must stop new actions.

### T5 — Unlimited/stale token allowance

**Impact:** approved router later drains Safe assets.

**Mitigations:**

- never grant unlimited approval;
- approve exact amount only where unavoidable;
- revoke/reset in the same atomic batch or isolate exact input in a narrow adapter;
- invariant test that no execution leaves unauthorized allowance;
- catalog binds allowance target.

### T6 — Oracle manipulation/staleness

**Impact:** incorrect valuation permits bad allocation or fill.

**Mitigations:**

- accepted Chainlink feed metadata in catalog root;
- heartbeat/freshness and positive-answer checks;
- decimal/round validation;
- quote/oracle deviation check;
- no spot quote as silent oracle fallback;
- pause on missing/stale feed;
- underlying exposure uses explicit valuation paths.

**Residual risk:** accepted oracle itself may fail or lag during extreme markets.

### T7 — ERC-4626 share/asset manipulation

**Impact:** donation/inflation attack, wrong preview, bad conversion, blocked withdrawal.

**Mitigations:**

- only reviewed vaults in catalog;
- verify exact vault/asset relationship;
- use preview/max methods carefully but do not trust preview alone;
- minimum shares/output and post-balance checks;
- mainnet-fork tests for each supported behavior class;
- risk metadata for upgradeability/internal leverage;
- pause/exit on deterministic withdrawal anomalies.

**Residual risk:** protocol-level exploit can still lose principal.

### T8 — Catalog supply-chain attack

**Impact:** wrong token/vault/router/oracle becomes eligible.

**Mitigations:**

- candidates untrusted by default;
- schema, bytecode, chain, standard, oracle, liquidity, and duplicate validation;
- human-reviewed PR;
- signed releases/advisories;
- self-host config of trusted keys;
- per-Safe root does not auto-update;
- owner sees root/list diff before signing.

**Residual risk:** owner/maintainer may approve a malicious but superficially valid entry.

### T9 — False emergency advisory

**Impact:** forced taxable/unwanted sale to USDC.

**Mitigations:**

- trusted keys configured per installation;
- advisories can only stop entry or trigger owner-preapproved exit-to-USDC behavior;
- cannot transfer externally or expand authority;
- signature, scope, expiry, and replay validation;
- full journal/notification.

**Residual risk:** false advisory can cause economic loss through unnecessary exit.

### T10 — Backend/database compromise

**Impact:** privacy loss, proposal manipulation, session-key use, denial of service.

**Mitigations:**

- no custody in DB;
- keys encrypted;
- policy enforced on-chain;
- SIWE sessions hashed/short-lived;
- owner signs exact Confirm plan;
- journal hash ties displayed record to execution;
- least-privilege DB credentials and network isolation;
- database loss recovery via Safe.

**Residual risk:** active YOLO sessions can execute harmful policy-valid trades.

### T11 — SIWE replay/session theft

**Impact:** unauthorized access to private UI/journal or proposal presentation.

**Mitigations:**

- random single-use nonce;
- domain, URI, chain, issued-at, expiry checks;
- consume nonce transactionally;
- secure httpOnly same-site cookies;
- CSRF/origin checks for state-changing HTTP actions;
- on-chain signatures still required for authority changes.

### T12 — RPC equivocation/reorg

**Impact:** planner uses inconsistent balances/blocks or premature receipt.

**Mitigations:**

- tag evidence/plan with block number;
- batch/read consistent block where possible;
- re-read root/nonce/state before signing;
- wait configured confirmations before final accounting;
- invalidate/rebuild on state mismatch;
- optional second RPC for critical reads in future.

**Residual risk:** single configured RPC can censor/lie; contract policy and actual Ethereum consensus limit theft but not availability/bad timing.

### T13 — Bundler censorship/manipulation

**Impact:** delayed/missing operation, gas inflation, stale execution.

**Mitigations:**

- proposal deadline;
- configurable bundler;
- user-funded gas limits;
- no blind resubmission after state/deadline changes;
- query EntryPoint/chain for actual status;
- normal operation can be rebuilt through another bundler.

### T14 — Replay/double execution/concurrency

**Impact:** duplicate DCA or trade.

**Mitigations:**

- EntryPoint/session nonce;
- on-chain DCA last-execution/interval;
- plan/config version binding;
- unique active plan per Safe in PostgreSQL;
- re-read nonce before signing;
- idempotent receipt processing.

### T15 — Gas depletion or spike

**Impact:** YOLO becomes unavailable or emergency exit cannot execute.

**Mitigations:**

- separate Safe ETH budget;
- dynamic three-operation recommendation;
- estimate and on-chain/session gas cap;
- early low-balance warning;
- pause instead of selling assets;
- owner can directly fund Safe.

**Residual risk:** an extreme gas spike can delay emergency action.

### T16 — Malicious frontend/dependency

**Impact:** display/signature deception, wrong root, owner tricked into unrestricted action.

**Mitigations:**

- owner-facing typed data and decoded call summary;
- reproducible/open-source builds where practical;
- lockfile and dependency review;
- CSP, no untrusted scripts, SRI where applicable;
- display exact Safe, chain, root diff, session expiry, and selectors;
- test against wallet signing UX;
- avoid requesting sudo/delegatecall permissions.

### T17 — CLIProxyAPI/OAuth credential exposure

**Impact:** provider account compromise or unintended usage.

**Mitigations:**

- optional profile, never default authority;
- isolated local service and volume;
- internal-network/loopback binding;
- core receives only OpenAI-compatible endpoint and local service credential;
- never import/store OAuth tokens in Crypto Company DB;
- redact requests/logs;
- prominently document provider-policy risk.

### T18 — Upgrade/admin backdoor

**Impact:** admin changes code to steal or expand permissions.

**Mitigations:**

- immutable custom contracts;
- no proxy admin;
- new addresses per release;
- owner-signed migration;
- catalog update cannot mutate existing root.

### T19 — Owner key loss/compromise

**Impact:** permanent loss or attacker full control.

**Mitigations in MVP:**

- explain that platform has no recovery secret;
- recommend secure/hardware owner wallet;
- preserve standard Safe compatibility;
- allow future owner management through standard Safe outside MVP UI.

**Residual risk:** no custom social recovery in MVP. Owner compromise defeats all product controls because the owner is intentionally unrestricted.

### T20 — DeFi protocol exploit

**Impact:** partial or total position loss.

**Mitigations:**

- reviewed catalog and risk tiers;
- owner-defined concentration;
- deterministic monitoring and signed advisories;
- entry pause/emergency exit;
- transparent internal leverage/upgrade metadata;
- no promises of safety/profit.

**Residual risk:** smart-contract and economic risk cannot be eliminated.

## 8. Privacy

Public by Ethereum design:

- Safe address and balances;
- owner relationship inferable from deployment/transactions;
- transactions and proposal hash;
- enabled modules/session public keys and policy state.

Private by application design:

- full journal and prompts;
- source/API credentials;
- model/provider configuration;
- detailed rejected alternatives;
- Web Push subscriptions.

Do not describe on-chain activity as anonymous. Self-hosting improves control of off-chain data, not Ethereum privacy.

## 9. Mainnet accepted risks

The user explicitly chose:

- not to technically block mainnet before an independent audit;
- not to technically block YOLO before an audit;
- to require warning and separate signed acknowledgement instead.

Required controls:

- persistent `Unaudited` label;
- explicit signed YOLO acknowledgement;
- verified source and contract addresses;
- public known-issues/security contact;
- no audited/safe claims;
- readiness test gate in the product specification.

This is residual high risk. Tests and open source do not substitute for an independent audit.

## 10. Security verification requirements

### Contracts

- unit tests for every rejection branch;
- fuzz tests for amount/ratio/decimal/proof boundaries;
- invariants for recipient, authority, allowance, session, DCA, and atomicity;
- differential/shared vectors for Merkle encoding;
- mainnet-fork tests against exact catalog contract versions;
- malicious token/vault/router test doubles;
- session expiry/revoke/replay tests;
- gas/prefund behavior with no paymaster.

### Backend

- schema/property tests for all provider adapters;
- invalid/hostile LLM output tests;
- quote mismatch and malicious calldata fixtures;
- SIWE replay/domain/expiry tests;
- key encryption/redaction tests;
- concurrency/idempotency tests;
- PostgreSQL-loss recovery exercise;
- deterministic journal/plan hash fixtures.

### End-to-end

- Confirm and YOLO success;
- rejected external recipient;
- rejected unknown catalog entry/proof;
- rejected excessive DCA, concentration, turnover, slippage, and gas;
- expired Confirm proposal;
- expired/revoked session;
- stale oracle;
- one-provider normal halt and one-provider emergency exit;
- failed simulation;
- low gas pause;
- signed advisory emergency flow;
- owner withdrawal after backend shutdown.

## 11. Incident response

### Detection

- provider/collector validation failures;
- repeated simulation/revert anomalies;
- session-key use outside expected scheduler run;
- catalog advisory;
- unexpected allowance/balance delta;
- critical dependency/security disclosure.

### Immediate action

1. Stop new normal plans in affected installation.
2. Notify affected owners through in-app/Web Push.
3. Publish signed advisory when catalog-wide.
4. In YOLO, execute only already-authorized emergency exit if deterministic conditions and simulation pass.
5. Ask owners to revoke sessions.
6. Preserve logs/journal hashes without exposing secrets.

### Recovery

- deploy immutable fixed version to a new address;
- publish source, test evidence, and migration instructions;
- owner explicitly installs new version/root/session;
- never upgrade users silently.

## 12. Security review checklist for every change

- Does this expand an agent target, selector, recipient, asset, or signature type?
- Can this action change ownership, modules, policy, root, or sessions?
- Does any untrusted string become executable data?
- Are token amounts/decimals handled as integers?
- Does failure stop normal execution?
- Can a compromised provider or backend redirect value?
- Is every approval exact and removed/isolated?
- Does the owner retain direct Safe recovery?
- Are testnet/mainnet addresses and chain IDs explicit?
- Does the final test prove the rejection path, not only success?
