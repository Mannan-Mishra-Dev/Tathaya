# Tathya � Engineering Decisions

Judgement calls where specs were silent or explicitly overridden by product direction.
When in doubt, precedence is: **SRS > PRD > specialist docs > User Flows**.

| ID | Decision | Reasoning | Spec reference |
|----|----------|-----------|----------------|
| D-001 | **Chat-only check UX** | Product chose chat over form-based home. TTH-UXF-01 Flows A/B/A1 (paste ? Check News ? result) are superseded for the primary check interaction. Same `POST /api/checks` pipeline; results render as structured verdict cards in-thread. | TTH-UXF-01 (overridden); SRS FR-01�FR-08 unchanged at API layer |
| D-002 | **Tathya visual identity from M1** | Deep navy / off-white, sharp corners (`--radius: 0.25rem`), glass panels, Inter + JetBrains Mono, shield-check logo. | PRD branding intent |
| D-003 | **Google Gemini for LLM** | Single adapter behind `lib/providers/llm/`. Flash for normalize/explain; Pro for classification. Mock when `GOOGLE_AI_API_KEY` absent. | Tech stack brief |
| D-004 | **Live providers at M1** | Only Google Fact Check Tools API is live-ready; news/search, YouTube, email, Gemini remain mock until keys supplied. `PROVIDER_MODE=auto` records per-provider mode on results. | Milestone 1 scope |
| D-005 | **Dual Redis adapters** | `ioredis` for local `redis://` (Docker Compose); `@upstash/redis` for Upstash REST in production. | SRS FR-15 (rate limits deferred to M4) |
| D-006 | **Route registry fail-closed** | Unregistered paths return 500 (API) or block; CI test enumerates `src/app` routes vs registry. | TTH-AUTH-01 �8 |
| D-007 | **Enumeration stance preserved for later** | Registration/login responses will follow TTH-AUTH-01 �3.4 (registration reveals existing account; login generic). Code comment will be added at implementation. | TTH-AUTH-01 �3.4 |

## Open items (not decided)

- Budget ceiling for Gemini token usage per check (awaiting product input).
