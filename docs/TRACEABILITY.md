# Tathya — Traceability Matrix

Maps functional requirements (FR-xx) and edge cases (EC-xx) to implementing files across the complete application.

## Functional Requirements

| ID | Requirement (summary) | Status | File(s) |
|----|----------------------|--------|---------|
| FR-01 | Dual input (URL / text) | Complete | `src/app/page.tsx`, `src/lib/pipeline/url-detector.ts` |
| FR-02 | Credibility score 0–100 | Complete | `src/lib/pipeline/scoring.ts` |
| FR-03 | Qualitative band label | Complete | `src/lib/pipeline/scoring.ts`, `src/app/page.tsx` |
| FR-04 | Plain-language explanation | Complete | `src/lib/pipeline/scoring.ts`, `src/lib/providers/llm` |
| FR-05 | Two-column evidence trail | Complete | `src/app/page.tsx` (Supporting vs Contradicting) |
| FR-06 | Source links, trust tier, type | Complete | `src/lib/pipeline/evidence-catalog.ts`, `src/app/page.tsx` |
| FR-07 | Versioned scoring | Complete | `src/lib/pipeline/scoring.ts` (v1.0.0), `prisma/schema.prisma` |
| FR-08 | Related / inconclusive group | Complete | `src/lib/pipeline/scoring.ts`, `src/app/page.tsx` |
| FR-09 | Save to history | Complete | `src/app/page.tsx`, `src/app/api/checks/route.ts` |
| FR-10 | Re-check with latest evidence | Complete | `src/app/api/checks/[id]/recheck/route.ts`, `src/app/page.tsx` |
| FR-11 | About methodology & trust tiers | Complete | `src/app/about/page.tsx` |
| FR-12 | Contact / incorrect verdict report | Complete | `src/app/contact/page.tsx`, `src/app/api/contact/route.ts` |
| FR-13 | Admin source allow-list | Complete | `src/app/admin/page.tsx`, `src/app/api/admin/sources/route.ts` |
| FR-14 | Admin report queue | Complete | `src/app/admin/page.tsx`, `src/app/api/admin/reports/route.ts` |
| FR-15 | Rate limits & session cookies | Complete | `src/lib/redis/client.ts`, `src/middleware.ts` |
| FR-16 | Google OAuth & credentials auth | Complete | `src/app/auth/page.tsx`, `src/lib/auth/jwt.ts` |
| FR-17 | Email verification / contact SLA | Complete | `src/app/api/contact/route.ts`, `src/app/contact/page.tsx` |

## Edge Cases

| ID | Summary | Status | File(s) |
|----|---------|--------|---------|
| EC-01 | Empty input | Complete | `src/app/page.tsx`, `src/lib/pipeline/index.ts` |
| EC-02 | Invalid URL | Complete | `src/lib/pipeline/url-detector.ts` |
| EC-03 | Text too short (<15 chars) | Complete | `src/app/page.tsx`, `src/lib/pipeline/index.ts` |
| EC-04 | Login-walled / blocked / closed URL | Complete | `src/lib/pipeline/url-detector.ts` |
| EC-05 | Non-news / random domain | Complete | `src/lib/pipeline/url-detector.ts` |
| EC-06 | Multi-paragraph / question input | Complete | `src/lib/pipeline/normalizer.ts` |
| EC-07 | Cache hit / repeat query (<30 days) | Complete | `src/lib/store/repository.ts`, `src/lib/pipeline/index.ts` |
| EC-08 | Thin / no evidence -> band 45–54% | Complete | `src/lib/pipeline/scoring.ts` |
| EC-09 | Sources evenly split -> 50% mixed | Complete | `src/lib/pipeline/scoring.ts` |
| EC-10 | Satire / opinion -> no numeric score | Complete | `src/lib/pipeline/normalizer.ts`, `src/lib/pipeline/scoring.ts` |
| EC-11 | Partially true with exaggeration | Complete | `src/lib/pipeline/scoring.ts` |
| EC-12 | Partial — source API unavailable | Complete | `src/lib/pipeline/index.ts` |
| EC-13 | 30s timeout / partial result handling | Complete | `src/lib/pipeline/index.ts` |
| EC-14 | Developing story banner & re-check | Complete | `src/lib/pipeline/scoring.ts`, `src/app/page.tsx` |
| EC-15 | Historical audit trail immutable | Complete | `src/lib/store/repository.ts` |
| EC-16 | Account lockout (5 fails / 15 min) | Complete | `src/lib/store/repository.ts`, `src/app/api/auth/login/route.ts` |
| EC-17 | User enumeration safe registration | Complete | `src/app/api/auth/register/route.ts` |
| EC-18 | Anonymous vs Registered limits | Complete | `src/lib/config/env.ts`, `src/middleware.ts` |
| EC-19 | Session preservation | Complete | `src/middleware.ts`, `src/app/api/auth/me/route.ts` |
| EC-20 | Data retention / anonymization | Complete | `src/lib/store/repository.ts` |
| EC-21 | Stale / invalid Check ID accepted | Complete | `src/app/api/contact/route.ts` |
| EC-22 | Spam / profanity filtering | Complete | `src/app/api/contact/route.ts` |
| EC-23 | Grouped incorrect-verdict audit | Complete | `src/app/admin/page.tsx` |
