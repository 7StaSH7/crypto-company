# Architecture

## 1. Architectural objective

Keep custody and executable authority on-chain while keeping analysis replaceable and self-hostable.

The system is intentionally split into:

1. **Safe/account layer** — owns assets and ETH.
2. **Permission layer** — validates the temporary agent session and owner policy.
3. **Deterministic execution layer** — collects data, scores, quotes, plans, and simulates.
4. **LLM layer** — proposes target intent from catalog IDs and evidence only.
5. **Presentation layer** — explains and requests owner actions.

No off-chain component is trusted to preserve ownership invariants.

## 2. High-level topology

```text
Owner wallet
    │ SIWE / owner signatures
    ▼
TanStack Start web ─────── Elysia server + scheduler ───── PostgreSQL
    │                              │   │   │
    │                              │   │   ├─ LLM/local endpoint
    │                              │   ├──── Quote providers
    │                              └──────── Collectors / Ethereum RPC
    │
    └──────── viem / ERC-4337 client ───── Bundler RPC
                                              │
                                              ▼
Ethereum EntryPoint → Safe + Safe7579 Adapter + Smart Sessions
                                              │
                                              ├─ per-Safe session
                                              ├─ InvestmentPolicy/config root
                                              ├─ swap execution path
                                              └─ ERC-4626 operations
```

## 3. Deployment units

### `apps/web`

TanStack Start application on Bun.

Responsibilities:

- wallet connection and SIWE UX;
- Safe creation/import;
- policy/catalog configuration;
- dashboard and journal presentation;
- Confirm signing;
- YOLO enable/revoke signing;
- Web Push registration.

It does not hold private agent keys or provider secrets.

### `apps/server`

One Elysia process for the MVP, including scheduled work. Split API and worker only after measured contention or availability requirements justify it.

Responsibilities:

- SIWE nonce/session management;
- catalog and configuration APIs;
- scheduler and retries;
- data collection/normalization;
- deterministic scores and shortlist;
- LLM request/response validation;
- quote comparison;
- plan construction and simulation orchestration;
- encrypted session-key use in YOLO;
- journal persistence;
- push notifications;
- chain event indexing for known Safes.

### PostgreSQL

Stores only off-chain application state. Loss affects history and automation continuity, not custody.

### External configurable infrastructure

- Ethereum RPC;
- ERC-4337 bundler RPC;
- 1inch, 0x, ParaSwap, and direct Uniswap quote dependencies;
- Chainlink/on-chain sources;
- DefiLlama and official feeds;
- LLM endpoint;
- optional Tenderly traces;
- optional CLIProxyAPI sidecar.

## 4. Repository boundaries

```text
apps/
  web/                 TanStack Start UI
  server/              Elysia API and scheduler
packages/
  domain/              Pure schemas, math, scoring, policy model
  catalog/             Catalog validation, Merkle tree, advisories
  chain/               viem, Safe/4337, quotes, simulation, indexing
contracts/              Foundry project
  src/
  test/
docs/                   Product and engineering source of truth
```

Rules:

- `domain` has no network or database dependency.
- Provider-specific JSON is decoded inside its adapter and converted to domain types.
- `web` consumes the Elysia typed API and shared presentation-safe schemas.
- `chain` never accepts raw LLM text.
- Contract ABIs are generated from Foundry artifacts; do not hand-maintain duplicates.

## 5. On-chain architecture

### 5.1 Safe

- One standard Safe per owner wallet.
- Safe v1.4.1 or a later explicitly tested compatible release.
- Single owner for MVP.
- Owner threshold remains independent of the agent session.
- Owner may use standard Safe tooling for recovery and unrestricted actions.

### 5.2 Account abstraction

Use:

- ERC-4337 EntryPoint version selected by the Safe/permissionless integration spike;
- Safe7579 Adapter;
- Smart Sessions validator/policies;
- configurable bundler.

No mandatory paymaster. User-funded ETH pays the Safe's UserOperations.

### 5.3 Agent session

Each Safe receives a unique generated ECDSA session key.

Session configuration includes at minimum:

- Safe address and chain ID;
- validity interval;
- allowed execution entry points/selectors;
- gas/native-value limits;
- user policy/config reference;
- no permission to install/uninstall modules or enable sessions;
- no generic ERC-1271 signing unless a future protocol requires a separately scoped typed-data policy.

The key is encrypted before PostgreSQL storage. The encryption master key comes from an installation secret. Core logs must never print plaintext keys or OAuth/provider credentials.

### 5.4 Personalized allowlist

One Merkle root per Safe commits the selected catalog snapshot.

A leaf must use an unambiguous versioned encoding and include at least:

```text
schemaVersion
chainId
entryId
entryType
primaryContract
underlyingToken
priceOracle
allowedActionKind
userPositionLimitBps
metadataHash
```

Exact Solidity and TypeScript encoding is defined once in `packages/catalog` and mirrored/tested against the contract implementation with shared test vectors.

Properties:

- root replacement requires owner action;
- agent supplies proofs;
- external JSON updates do not change the root;
- chain ID prevents replay across networks;
- entry type prevents treating a token as a vault/router;
- metadata hash binds reviewed execution-relevant metadata.

### 5.5 Investment policy

`InvestmentPolicy` is the only custom authority layer planned before the execution spike. It must fail closed.

Required checks include:

- active session and expiry;
- allowed chain/Safe;
- exact action type;
- valid catalog proof;
- exact allowed token/vault/router metadata;
- recipient is the Safe for investment outputs;
- no external agent withdrawal;
- DCA tranche and interval;
- layer and economic-exposure constraints;
- user concentration limits;
- hold/turnover limits;
- emergency authorization semantics;
- slippage/minimum-output constraints using accepted oracle data;
- maximum execution cost/gas configuration where enforceable on-chain;
- nonce/replay protection through the account/session system.

Some portfolio-wide calculations may be too expensive or impossible to prove solely from arbitrary DeFi state in one policy call. The implementation spike must determine which postconditions are enforced by a narrow executor and which constraints require a restricted plan format. Off-chain checks never replace an agreed on-chain invariant.

### 5.6 Execution path — mandatory spike

Two candidate shapes are allowed for the prototype:

#### A. Direct Smart Sessions action policies

- UserOperation contains the exact Safe batch.
- Smart Sessions identifies every action.
- Custom action policies validate targets, selectors, parameters, proofs, and accounting.

Advantage: fewer custom execution contracts.

Risk: cross-action/pre-post portfolio constraints and aggregator calldata may be impractical to verify.

#### B. Narrow executor/adapter module

- Session can call only one reviewed execution selector.
- A versioned `Plan` contains typed swaps/vault operations and proofs.
- Module/policy validates the plan and dispatches only exact allowed calls from the Safe.
- Postconditions enforce output recipient/balance deltas.

Advantage: one constrained format and no arbitrary router calldata exposed to the session.

Risk: a custom money-moving module has a larger audit burden.

The spike must reject any design requiring:

- unrestricted delegatecall;
- unlimited token approvals;
- arbitrary target/calldata;
- sudo session policy;
- router-selected recipient;
- off-chain-only enforcement of recipient or spend amount.

Record the chosen path in an ADR before contract implementation.

### 5.7 Contract mutability

- No proxy admin.
- Policy/executor/adapters are immutable.
- New versions deploy to new addresses.
- Owner installs/migrates explicitly.
- Emergency response is revoke/pause/exit, not an admin upgrade.

## 6. Catalog architecture

### Files

A versioned JSON catalog in the repository is the default source. It is not authority over an existing Safe until the owner commits a root.

Entry groups:

- Reserve ERC-20;
- Venture ERC-20;
- ERC-4626 Yield vault;
- approved oracle/feed metadata;
- approved execution route metadata.

### Import and review pipeline

```text
External registries/APIs
        │
        ▼
Candidate importer
        │ schema/on-chain checks
        ▼
Untrusted candidate artifact
        │ human review + PR
        ▼
Official catalog JSON
        │ signature/release
        ▼
Self-host update → owner selection → per-Safe Merkle root
```

Security advisories are separately signed. Installations configure trusted keys. Advisories never add authority; they may block new entry and trigger the previously owner-approved emergency-exit behavior.

## 7. Deterministic domain model

Use integers only:

- token amounts: `bigint` in base units;
- weights and ratios: integer basis points;
- USD valuation: fixed decimal with explicit scale;
- timestamps: Unix seconds;
- chain IDs: integers;
- hashes/addresses: validated hex types.

Core types:

- `PortfolioPolicy`;
- `LayerTarget` and `ExposureLimit`;
- `DcaPolicy`;
- `CatalogEntry`;
- `EvidenceRecord`;
- `RiskScore`;
- `AgentProposal`;
- `TradeIntent`;
- `Quote`;
- `ExecutionPlan`;
- `SimulationResult`;
- `DecisionRecord`.

Pure domain logic must cover:

- target/range validation;
- allocation and underlying exposure calculation;
- concentration;
- hold/turnover budget;
- DCA eligibility;
- quote normalization/net output;
- route selection;
- cost-ratio calculation;
- deterministic shortlist inputs;
- passive benchmark accounting.

## 8. Data collection and evidence

Each collector returns normalized records with:

- source ID;
- source URL/chain endpoint identity;
- observed timestamp;
- effective block number where applicable;
- schema version;
- payload hash;
- normalized metrics;
- freshness deadline;
- validation status.

Collectors never concatenate untrusted text directly into the model's system/developer instructions. Textual evidence is delimited and treated as quoted data. Only official allowlisted sources are fetched.

## 9. LLM architecture

One OpenAI-compatible client boundary supports:

- standard provider API keys;
- local OpenAI-compatible models;
- optional CLIProxyAPI sidecar endpoint.

Configuration:

- base URL;
- model identifier;
- credential reference;
- timeout;
- structured-output mode/capability;
- generation parameters.

Flow:

1. Build compact evidence package using catalog IDs only.
2. Include policy ranges and deterministic scores.
3. Request versioned `AgentProposal` schema.
4. Parse and validate strictly.
5. Reject unknown IDs, out-of-range weights, missing evidence references, malformed values, or prose-only output.
6. Retry a bounded number of times for formatting/provider failures.
7. Persist raw and validated result.
8. Pass only validated intent to planner.

The model cannot call chain/quote tools directly.

## 10. Quote engine

Adapters:

- 1inch;
- 0x;
- ParaSwap;
- direct Uniswap quoter.

Each adapter normalizes:

- provider/route ID;
- chain;
- sell/buy token;
- exact input;
- expected output;
- allowance target;
- execution target/data candidate;
- provider fee;
- estimated gas;
- expiry/block;
- source response hash.

The planner rejects:

- token/amount mismatch;
- unsupported target;
- unknown allowance target;
- recipient mismatch;
- expired quote;
- missing route data;
- output below oracle/deviation rules;
- execution cost above policy;
- failed simulation.

Normal selection requires two successful sources and maximizes net output after all modeled costs. Emergency selection can use one valid source.

## 11. Planning and simulation

`AgentProposal` is transformed into a typed `ExecutionPlan`:

1. Calculate current positions and economic exposure at an explicit block.
2. Determine target deltas.
3. Remove deltas below cost/size thresholds.
4. Apply DCA, concentration, hold, turnover, and layer rules.
5. Request quotes.
6. Select routes.
7. Encode the chosen restricted execution form.
8. Re-read nonce/config/root and chain state.
9. Simulate complete UserOperation.
10. Validate expected token balance deltas and gas.
11. Freeze the proposal with deadline and hash.

A state change between planning and execution causes requote/replan rather than patching calldata.

## 12. Confirm sequence

```text
Scheduler → collectors → scores → shortlist → LLM
LLM → validated proposal → planner → quotes → simulation
Server → DB decision/proposal
Web → owner displays exact batch and costs
Owner → signs UserOperation before 10-minute deadline
Bundler → EntryPoint → Safe/session/owner validation → execution
Indexer → receipt/balance deltas → journal/performance
```

In Confirm, the owner signature authorizes the exact operation. Product presentation must still run policy-equivalent checks and simulation even though the owner is unrestricted at Safe level.

## 13. YOLO sequence

```text
Owner previously enables scoped Smart Session
Scheduler → same analysis/planning/simulation pipeline
Server decrypts that Safe's session key only for signing
Session key signs exact UserOperation
Bundler → EntryPoint → Safe7579 → Smart Sessions → InvestmentPolicy
Policy accepts/reverts
Indexer records receipt and balance deltas
```

The key is never used to change its own session or policy.

## 14. Emergency sequence

```text
On-chain monitor OR trusted signed advisory → critical flag
Planner disables new entry
If Confirm: urgent simulated exit proposal → owner signature
If YOLO: restricted emergency plan → quote (one allowed) → simulation → session execution
All outputs return to Safe as USDC
```

LLM may summarize the event but is not the trigger authority.

## 15. Authentication and server sessions

- `POST /auth/nonce` issues a single-use nonce bound to domain/chain expectations.
- Owner signs a standard SIWE message.
- Backend verifies signature, nonce, expiry, domain, and replay.
- Session uses secure httpOnly same-site cookie.
- Wallet address alone is not authentication.

Sensitive policy changes still require an on-chain owner signature, regardless of web session.

## 16. Database shape

Initial logical tables:

- `users` — owner address and timestamps;
- `web_sessions` — hashed session identifiers and expiry;
- `companies` — owner, Safe, chain, mode/status;
- `portfolio_policies` — versioned off-chain display/config snapshot;
- `catalog_snapshots` — selected entries, root, schema/hash;
- `agent_sessions` — public key, encrypted private key, validity, revoke status;
- `evidence_records` — normalized evidence metadata/payload;
- `risk_snapshots` — deterministic component scores;
- `analysis_runs` — prompt/schema/model metadata and status;
- `agent_proposals` — raw/validated structured intent;
- `quotes` — normalized provider responses and hashes;
- `execution_plans` — plan hash, deadline, simulation, mode;
- `user_operations` — hashes/nonces/status/receipts;
- `portfolio_snapshots` — positions, values, exposure;
- `notifications` — in-app/push state;
- `trusted_advisories` — signature, source key, applicability.

Store append-only decision artifacts where practical. Policy “current state” rows must reference a version/history row rather than erase the configuration used by an old decision.

## 17. Scheduling and concurrency

MVP uses PostgreSQL for coordination:

- one due-analysis claim per company;
- transactional state transition for a run;
- unique constraint preventing concurrent active normal plans for the same Safe;
- on-chain nonce recheck before signing;
- bounded retries with backoff;
- no in-memory-only correctness locks.

A single server process is acceptable initially. If multiple replicas are introduced, database claims/locks remain authoritative.

## 18. Indexing and portfolio state

The server indexes only known Safes and relevant contracts/events. It does not attempt to build a general Ethereum indexer.

For decisions:

- use fresh direct RPC reads at one chosen block where possible;
- cache for UI/performance, not authority;
- reconcile receipts and token/vault balances after execution;
- surface unknown manually transferred tokens without letting the agent trade them.

## 19. Performance accounting

Store external cash flows separately from returns.

Compute:

- time-weighted return;
- absolute PnL in USD;
- passive benchmark using the same DCA cash flows and initial policy;
- market/yield/cost attribution.

Every UI metric must identify valuation timestamp and data freshness. If attribution cannot be derived reliably, show it as unavailable rather than force totals to match through an unexplained residual.

## 20. Failure semantics

| Failure | Normal behavior |
|---|---|
| LLM unavailable/invalid | Keep USDC, retry later |
| One quote provider only | Wait; emergency may proceed |
| Oracle stale/missing | Pause/fail closed |
| Simulation failure | No signing/submission |
| Bundler failure | Retry without mutating plan only while deadline/state remain valid |
| State/root/nonce changed | Invalidate and rebuild |
| Low ETH | Pause YOLO and notify |
| Database unavailable | No new automatic actions; owner funds remain available through Safe |
| Session key lost | Owner revokes old session and creates a new one |
| Critical signed/on-chain signal | Block entry; emergency flow |

## 21. Observability

Structured logs include correlation IDs, Safe address, run/plan hash, chain, block, provider status, and state transitions. Never log:

- private/session keys;
- SIWE session tokens;
- API/OAuth credentials;
- full sensitive journal content by default.

Health endpoints distinguish:

- process health;
- PostgreSQL readiness;
- RPC/bundler/provider degradation;
- scheduler lag;
- active automatic pause count.

## 22. Required ADRs

Create an ADR before implementation locks each of these:

1. Safe7579/Smart Sessions exact deployed versions and EntryPoint.
2. Direct action policies versus narrow executor module.
3. Merkle leaf encoding and policy storage.
4. User-funded ERC-4337 prefund/deposit path without paymaster.
5. Accepted oracle/fallback policy.
6. Aggregator execution isolation/approval model.

An ADR must include test evidence from a runnable spike, not preference alone.
