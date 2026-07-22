# Product Specification

## 1. Product summary

Crypto Company is an open-source, self-hostable web platform for creating a personal non-custodial on-chain investment company.

A user connects an Ethereum wallet, creates one Safe smart account, deposits USDC for investment and ETH for gas, chooses a portfolio policy, and delegates limited management authority to an AI agent. The owner always controls the Safe. The agent can act only inside owner-approved on-chain limits.

The MVP validates one hypothesis: users will delegate constrained DeFi portfolio operations to an explainable agent when custody and enforcement remain on-chain.

## 2. Target audience

Initial release:

- crypto-native self-hosters;
- developers and technically capable DeFi users;
- a small closed alpha of the official hosted instance.

Not an MVP audience:

- mainstream retail users unfamiliar with wallets and gas;
- institutional funds or regulated pooled vehicles;
- multi-user corporate treasuries;
- DAO governance participants.

## 3. Product principles

1. **Non-custodial:** only the owner controls withdrawal and policy changes.
2. **Policy over prompts:** contracts enforce authority; LLM text never grants authority.
3. **Explain before execute:** every action has evidence, reasoning, costs, simulation, and a journal record.
4. **Fail closed:** uncertainty, invalid data, or failed simulation produces no normal trade.
5. **Flexible ownership:** portfolio and concentration defaults guide but do not impose product-wide investment ceilings.
6. **Portable:** self-hosting does not require the project's hosted backend.
7. **Boring execution:** standardized ERC-20 and ERC-4626 operations; no arbitrary protocol calls.

## 4. Goals

### MVP goals

- Create/import one Safe company per owner wallet.
- Fund investment capital in USDC and gas in ETH.
- Configure Reserve, Yield, Venture, and Cash/DCA behavior.
- Curate and display an official catalog with 50+ entries.
- Analyze projects using deterministic metrics plus an LLM shortlist review.
- Compare multiple swap routes similarly to a small “aggregator of aggregators”.
- Support Confirm and YOLO with the same validated pipeline.
- Enforce session expiry, allowlist, limits, DCA cadence, slippage, costs, and recipients on-chain.
- Provide decision journal, portfolio/exposure reporting, and emergency behavior.
- Run via Docker Compose and accept local or OpenAI-compatible LLMs.

### Success criteria

A user can complete the following without platform custody:

1. Connect with an injected wallet or WalletConnect.
2. Authenticate with SIWE.
3. Create a Safe and install required standard modules/policy.
4. Deposit mock/real USDC and separately fund ETH gas.
5. Select a preset, edit it, choose catalog entries, and commit the personalized allowlist.
6. Run analysis and receive a valid proposal.
7. Execute the exact plan in Confirm.
8. Enable a scoped YOLO session and execute an eligible plan automatically.
9. Pause/revoke, withdraw, close, and recover access without the backend database.
10. Verify proposal hash, UserOperation, transaction, journal, balances, and performance attribution.

## 5. Explicit non-goals

Not in MVP:

- pooled user funds;
- platform-controlled vault balances;
- employees, roles, shares, multisig organization UX, DAO voting, or legal-company formation;
- more than one company per owner wallet;
- arbitrary third-party agents or an agent marketplace;
- native mobile or desktop applications;
- presales, launchpads, NFTs, private allocations, vesting positions, or illiquid claims;
- direct borrowing, margin, perps, options, or account-level leverage;
- cross-chain execution;
- automatic sale of portfolio assets to pay gas;
- performance, AUM, or per-swap protocol fees;
- platform-owned paymaster subsidy;
- custom smart account implementation;
- guarantees of profit or capital protection.

## 6. User and company model

### Owner

- Identified by an EOA connected through injected wallet or WalletConnect.
- Authenticates the web session with SIWE.
- Is the owner of the Safe.
- Can execute unrestricted Safe owner actions outside the agent product.
- Must sign every policy, allowlist, session, and mode change.

### Company

- One Safe smart account per owner in MVP.
- Holds portfolio assets and ETH gas.
- Remains usable through standard Safe tooling if Crypto Company disappears.
- May be imported by address after backend/database loss.

### Agent

- One platform/self-host agent implementation in MVP.
- Uses one unique encrypted session key per Safe.
- Session has a default 30-day expiry.
- Cannot broaden or renew its own permissions.

## 7. Onboarding flow

1. Connect wallet.
2. SIWE sign-in using a server nonce.
3. Explain Safe ownership and recovery model.
4. Create a counterfactual/deployed Safe with Safe7579 and Smart Sessions prerequisites.
5. Select a portfolio preset or edit custom values.
6. Select catalog projects and user limits.
7. Generate personalized catalog snapshot and Merkle root.
8. Choose Confirm or YOLO.
9. For YOLO, review exact session permissions, expiry, and mainnet risk acknowledgement; owner signs enablement.
10. Deposit USDC.
11. Fund ETH gas; show dynamic recommendation for approximately three maximum batches.
12. Run first analysis.

No investment operation occurs merely because a wallet is connected or a Safe is created.

## 8. Portfolio model

### Cash/DCA buffer

USDC waiting for future tranches. It is displayed in total portfolio value but excluded from Reserve/Yield/Venture target percentages until committed by the DCA schedule.

### Reserve

Purpose: long-term liquid exposure.

Initial assets:

- cbBTC;
- WETH;
- PAXG.

Default internal weights:

- cbBTC 50%;
- WETH 30%;
- PAXG 20%.

Reserve assets may be sold only for:

- restoring owner-configured ranges;
- providing owner-requested liquidity;
- deterministic emergency action.

They are not a short-term trading sleeve.

### Yield

Purpose: risk-adjusted DeFi yield through approved ERC-4626 vaults.

- Any underlying is allowed if the exact vault and its underlying/oracle metadata are in the personalized catalog.
- A vault may disclose internal leverage; the Safe itself never borrows.
- Selection prioritizes risk-adjusted net yield, not maximum displayed APY.
- Rotation inside the Yield range is allowed only when deterministic improvement and execution-cost checks pass.

### Venture

Purpose: bounded liquid thematic/project exposure.

Eligible positions:

- liquid ERC-20 after public listing;
- exact contract in the catalog;
- reliable accepted price oracle;
- sufficient liquidity for allowed routes.

Excluded:

- presales and launchpads;
- NFTs;
- vesting/private allocations;
- tokens without reliable valuation;
- arbitrary user-supplied contracts.

Default behavior:

- 7-day minimum hold;
- monthly turnover budget equal to 100% of the layer;
- both settings owner-editable;
- emergency exit bypasses hold/turnover but not safety checks.

### Dual exposure reporting

Every position has two classifications:

1. strategy layer: Cash, Reserve, Yield, or Venture;
2. economic underlying: USDC, ETH, BTC, gold, project token, or other catalog-defined exposure.

Example: a WETH ERC-4626 vault is 100% Yield by strategy and contributes to ETH economic exposure.

## 9. Presets and flexibility

Editable starting targets:

| Preset | Reserve | Yield | Venture |
|---|---:|---:|---:|
| Conservative | 60% | 35% | 5% |
| Balanced | 50% | 35% | 15% |
| Aggressive | 40% | 30% | 30% |

All presets expose Low, Medium, and High risk-tier projects. Presets initialize configuration; they do not hide catalog entries or create permanent system caps.

Initial concentration defaults:

- one Yield vault: 40% of Yield;
- one Venture token: 25% of Venture.

The owner may make limits stricter, looser, or set a position to 100%. Only owner-signed on-chain configuration changes agent authority.

## 10. DCA

Owner configuration includes:

- maximum tranche amount;
- interval;
- last execution state;
- target portfolio ranges.

The policy enforces amount and cadence on-chain. The backend may propose when due but cannot execute early or exceed the tranche.

If analysis, quotes, or LLM are unavailable, the tranche remains USDC and is retried later. The previous decision is not replayed automatically.

## 11. Analysis pipeline

1. Collect normalized data for the full catalog.
2. Validate freshness, schema, chain, and source identity.
3. Compute deterministic metrics and risk score.
4. Build a shortlist of approximately 5–10 projects:
   - current positions;
   - materially changed projects;
   - best eligible candidates.
5. Send only normalized evidence and catalog IDs to the configured LLM.
6. Validate strict structured output.
7. Apply deterministic limits and calculate target deltas.
8. Fetch quotes and estimate costs.
9. Build exact actions without LLM-provided addresses/calldata.
10. Simulate the complete UserOperation.
11. Create Confirm proposal or submit through an eligible YOLO session.
12. Persist journal and proposal hash.

### Allowed LLM output

- target weights;
- ranked catalog IDs;
- confidence;
- thesis and counter-thesis;
- evidence IDs;
- reasons to enter, hold, reduce, or exit.

### Forbidden LLM output as authority

- addresses;
- ABIs/calldata;
- router/allowance targets;
- slippage or minimum output;
- signatures;
- Merkle proofs;
- gas parameters;
- direct emergency flags.

## 12. Data sources

Allowlisted deterministic collectors only:

- Ethereum RPC/on-chain calls and events;
- Chainlink feeds;
- DefiLlama structured data;
- official protocol governance feeds;
- audits;
- official releases;
- signed security advisories.

The LLM has no unrestricted browser. External content is data, never instructions.

## 13. Risk model

User-facing tiers:

- Low;
- Medium;
- High.

Each tier includes an explainable component score. Candidate factors include:

- contract age and upgrade authority;
- audit coverage;
- TVL and liquidity;
- withdrawal behavior;
- oracle quality/freshness;
- concentration and underlying exposure;
- protocol incidents;
- internal leverage;
- net APY stability;
- token liquidity/unlock metadata where relevant.

LLM prose may explain risk but cannot overwrite deterministic factor values.

## 14. Swap routing

Initial quote sources:

- 1inch;
- 0x;
- ParaSwap;
- direct Uniswap quote.

The engine compares net result after gas, slippage, and provider fees. It does not copy or depend on LlamaSwap's private implementation/API.

Rules:

- normal execution requires at least two independent successful quotes;
- emergency exit may use one allowlisted, simulated route;
- dynamic slippage ceiling default: 0.5% Reserve/Yield and 1% Venture;
- default `maxExecutionCostRatio`: 0.5%; owner-editable/disableable;
- recipient must resolve to the user's Safe;
- unlimited approvals and arbitrary router calldata are prohibited.

## 15. Execution modes

### Confirm

- Exact atomic batch shown to owner.
- Includes thesis, changes, routes, expected outputs, minimum outputs, estimated gas, total cost, risk checks, and simulation result.
- Valid for 10 minutes.
- Expired proposals cannot be signed; they must be requoted and resimulated.
- Owner signs the exact UserOperation.

### YOLO

- Same proposal pipeline as Confirm.
- A per-Safe Smart Session key signs only eligible operations.
- Session expires by default after 30 days.
- Enabling unaudited mainnet YOLO requires separate signed risk acknowledgement.
- Switching to Confirm revokes the active session on-chain.
- Re-enabling creates a new key and session.

### Atomicity

One rebalance is one atomic ERC-4337 batch. Partial completion is not accepted. A failed action reverts the entire plan.

## 16. Automatic pause and emergency

Automatic pause conditions:

- stale/missing oracle;
- unacceptable oracle/quote deviation;
- failed complete simulation;
- unexpected inability to withdraw from a vault;
- expired/revoked session;
- insufficient ETH gas;
- invalid Merkle proof/catalog mismatch;
- provider response validation failure.

A pause stops normal execution and produces an in-app/Web Push notification. Owner action resumes it.

Critical protocol behavior:

- stop new entries;
- YOLO: deterministic, allowlisted, simulated exit to USDC;
- Confirm: urgent proposal;
- trigger only from deterministic on-chain checks or signed advisories trusted by that installation.

## 17. Funding, gas, and fees

### Funding

- Investment deposit: USDC.
- Gas deposit: ETH.
- Unexpected tokens manually sent to the Safe remain owner property but are ignored until explicitly included in policy.

### Gas

- Configurable ERC-4337 bundler URL.
- No required paymaster.
- Cost belongs to the individual Safe.
- UI estimates a dynamic reserve for approximately three maximum batch operations and shows estimated operations remaining.
- Low gas pauses YOLO; no automatic asset sale.

### Product fees

MVP has no on-chain protocol fee, AUM fee, performance fee, or swap surcharge. A hosted subscription may be introduced later without changing custody.

## 18. Catalog

Official catalog target: 50+ entries at first release.

Catalog pipeline:

1. Automated candidate import.
2. CI validation of schema, chain, address bytecode, standard compliance, oracle, liquidity, and duplicates.
3. Human security review.
4. Pull-request merge into versioned JSON.
5. Optional signed security advisory updates.

Per-company authorization:

- owner selects entries and limits;
- application produces a catalog snapshot and per-Safe Merkle root;
- owner signs the root/configuration;
- each execution supplies proofs;
- future catalog updates do not expand the existing root.

Self-hosters may use a custom catalog and trusted advisory keys.

## 19. User interface

### Onboarding

Wallet, SIWE, Safe creation/import, policy, catalog, mode, funding, and first analysis.

### Dashboard

- total USD value;
- Cash/Reserve/Yield/Venture allocation;
- underlying economic exposure;
- positions and risk tiers;
- absolute/time-weighted return;
- passive-policy benchmark;
- attribution: market move, yield, fees, slippage, gas;
- ETH gas health;
- agent/mode/pause status.

### Agent

- current analysis;
- shortlist and evidence;
- active Confirm proposal;
- decision journal;
- validation and execution status.

### Catalog

- search/filter 50+ projects;
- Low/Medium/High tier and component factors;
- exact addresses/underlying/oracle;
- opt-in and per-position limits.

### Settings

- presets and custom layer ranges;
- economic exposure limits;
- DCA;
- hold/turnover/cost/slippage limits;
- model/provider;
- session key expiry and revoke;
- pause/resume;
- withdraw and close company.

## 20. Performance and journal

Metrics:

- USD portfolio value;
- time-weighted return excluding deposit/withdrawal distortion;
- passive-policy benchmark using the same initial targets and DCA cash flow;
- realized/unrealized effects where derivable;
- yield earned;
- gas, provider fee, and slippage cost.

Private PostgreSQL journal stores:

- normalized evidence and timestamps;
- prompt-template hash and schema version;
- provider/model ID and generation parameters;
- structured LLM output;
- deterministic validation;
- considered/rejected alternatives;
- quotes and selected route;
- simulation;
- proposal status;
- UserOperation and transaction references;
- final balance deltas.

Only the proposal hash and actual on-chain transaction are public by default.

## 21. Authentication and notifications

- SIWE nonce challenge.
- Short-lived httpOnly server session.
- No email/password or social login in MVP.
- In-app notifications.
- Optional Web Push using installation-owned VAPID keys.

## 22. Self-hosting

Default Docker Compose services:

- web;
- server/API/scheduler;
- PostgreSQL.

Optional profile:

- CLIProxyAPI as a separately isolated OpenAI-compatible endpoint.

Required configurable integrations:

- Ethereum RPC;
- ERC-4337 bundler;
- quote providers;
- LLM/local model endpoint;
- trusted catalog/advisory keys.

The default Compose does not run an Ethereum node or bundler.

## 23. Recovery and closure

### Backend/database loss

- Connect the Safe owner wallet.
- Import Safe by address.
- Revoke any old agent session.
- Configure a new session/policy state if desired.
- Funds remain accessible even if journal history is unavailable.

### Close company

- Pause automation.
- Revoke session key on-chain.
- Offer deterministic unwind to USDC or direct owner-controlled withdrawal of existing assets.
- Owner can withdraw any asset to an address they choose.
- Agent can never choose an external withdrawal recipient.

## 24. Release path

1. Local unit and deterministic tests.
2. Local mainnet-fork integration for real protocols/routes/oracles.
3. Sepolia end-to-end ERC-4337 flow with mocks where real liquidity is unavailable.
4. Public open-source testnet release.
5. Mainnet release after the readiness gate below.

### Mainnet readiness gate

- complete onboarding, Confirm, and YOLO on Sepolia;
- real route/vault/oracle scenarios on mainnet fork;
- Foundry unit, fuzz, and invariant suites green;
- revoke, emergency exit, low-gas pause, and recovery without PostgreSQL tested;
- no known critical/high defects;
- contracts verified and addresses/source published;
- persistent `Unaudited` warning and separate YOLO risk acknowledgement.

The user chose not to technically block mainnet or YOLO before an external audit. This is an accepted product risk, not a claim of safety. The UI and documentation must never imply an audit that did not occur.

## 25. Deferred decisions

These are deliberately outside MVP and require a new product decision before implementation:

- multi-company/multi-owner UX;
- social recovery module;
- external agent marketplace;
- additional chains;
- CoW intent settlement;
- direct Convex/non-ERC-4626 custom integrations;
- automatic gas conversion;
- paymaster/subsidies;
- hosted subscription billing;
- native mobile app;
- public retail launch/compliance program.
