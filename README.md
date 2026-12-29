# Tathya — AI-Assisted News Verification Platform

> *"Tathya" (Sanskrit/Hindi transliteration) means "fact" or "truth."*

Tathya is a full-stack web application designed to counter viral disinformation. A user either pastes a link to a news article or social media post, or types a freeform description of a rumor they heard. The system analyzes the input, cross-references it against a curated hierarchy of trusted sources, and returns a transparent **Credibility Score (0–100%)** along with a two-column **Sourced Evidence Trail** (Supporting vs. Contradicting) and direct citations.

---

## Architecture & System Overview

Built strictly adhering to the specification documentation:
- **Product Requirements Document (TTH-PRD-01)**
- **Software Requirements Specification (TTH-SRS-01)**
- **Authentication System (TTH-AUTH-01)**
- **Content Extraction & Source Trust Tiers (TTH-EXT-01)**
- **Edge Cases & Error Handling (TTH-ERR-01)**
- **User Flows (TTH-UXF-01)**

### Core Features

1. **Dual Input Modes (FR-01, FR-02, Flows A & B)**
   - **URL Mode:** Automatic platform detection (YouTube, X/Twitter, Instagram, Facebook, Telegram, generic news) with boundary detection for closed/encrypted networks (WhatsApp forwards) and login walls (EC-04).
   - **Text Mode:** Freeform claim evaluation with real-time character count validation (minimum 15 characters, EC-03).
2. **Deterministic Credibility Scoring Engine v1.0.0 (FR-02, FR-03, FR-07)**
   - Score bands:
     - `80% – 100%`: **Likely Genuine** (Green)
     - `55% – 79%`: **Leans Genuine — Some Uncertainty** (Amber-Green)
     - `45% – 54%`: **Unverified / Insufficient Evidence** (Grey — deliberate trust design)
     - `21% – 44%`: **Leans Fabricated — Some Uncertainty** (Amber-Red)
     - `0% – 20%`: **Likely Fabricated** (Red)
     - Non-numeric band: **Satire / Opinion — Not Scored** (Purple, EC-10)
3. **Structured Sourced Evidence Trail (FR-05, FR-06, FR-08, FR-10)**
   - Two-column view: Supporting Evidence vs. Contradicting Evidence.
   - Separate group for Related / Inconclusive context.
   - Every card provides source name, domain, Trust Tier (T1, T2, T3, T4), content type (Article, Video, Document), summary, publish date, and direct outbound link.
4. **Historical Vault & Cache (FR-09, FR-14, EC-07, EC-14)**
   - 30-day SHA-256 claim cache for zero-latency repeats.
   - "Re-check now" button to bypass cache for developing stories (EC-14).
   - Full check history with search, verdict filters, and detail drawer.
5. **Role-Based Governance & Admin Console (FR-13, FR-14, EC-23)**
   - Dynamic Source Allow-list manager: add/update domain trust tiers without code deploy.
   - Incorrect Verdict & Dispute audit queue with status transitions (`open`, `in_review`, `resolved`, `dismissed`).
6. **Authentication & Security (TTH-AUTH-01)**
   - JWT access tokens (30 min) + rotating refresh token cookies (14 days).
   - Account brute-force lockout (5 failed attempts / 15 min, EC-16).
   - Duplicate registration handling with usability-first redirection (TTH-AUTH-01 §3.4).
   - Quick one-click reviewer logins for instant testing of all roles.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router, Server & Client Components)
- **Language:** TypeScript 5.7 (Strict mode)
- **Styling:** Tailwind CSS with Tathya Brand Tokens (Navy, Off-White, WCAG 2.1 AA compliant)
- **Database & Persistence:** Prisma ORM (PostgreSQL) + Resilient In-Memory Repository Fallback (zero database boot requirement)
- **Cache & Rate-Limiting:** Redis (ioredis / @upstash/redis)
- **LLM & Fact-Check Providers:** Google Gemini 2.0 Flash/Pro adapter + Google Fact Check Tools API adapter + Mock fallback providers
- **Testing:** Vitest

