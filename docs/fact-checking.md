# Fact-checking and submission coordination

## Evidence
The Google Fact Check Tools adapter searches ClaimReview records. It validates
response structure, uses 3.5-second per-attempt timeouts and up to two transient retries, and reports provider errors
and rate limits as partial results. A missing key produces a partial result with
no invented evidence. Configure GOOGLE_FACT_CHECK_API_KEY in the server's local
environment and use PROVIDER_MODE=auto or live. The example environment file
contains an empty placeholder.

Google setup: https://developers.google.com/fact-check/tools/api
and https://support.google.com/googleapi/answer/6158862

Reviews must match the extracted assertion after conservative normalization.
Only registered, non-satirical publishers can contribute decisive stances.
The pipeline deduplicates publisher domains. Unknown ratings remain contextual.
Two relevant independent reviews are required for a directional verdict.
Contradictions and insufficient evidence remain unverified. Current-state claims
require dated reviews from the last 90 days. This is a heuristic evidence score,
not a calibrated probability. Article URL extraction remains unavailable.

## Submission identity
PostgreSQL reserves a unique hash of the owner or anonymous session, input type,
normalized full input and refresh flag. Text uses NFKC, whitespace collapse and
English lowercase; URL paths retain case. Original input is stored unchanged
apart from outer whitespace. Different owners retain separate records.

A processing lease coordinates concurrent requests. The check, evidence and
completed reservation are committed in one transaction. Failed or expired
leases can be reclaimed. Waiting requests stop after 18 seconds and receive
HTTP 409 if processing continues. Completed results are reused for one hour;
partial results for one minute. Explicit refresh has its own coalesced identity.

An optional Idempotency-Key is bound to the scoped submission identity.
Reusing it for a different claim returns HTTP 409. For a first anonymous
request, the key also establishes the session scope until the response cookie
is received. Without a cookie or shared key, separate anonymous requests
cannot be identified as the same session.

## Verification
Run the functional unit tests with npm test. Provider responses in unit tests
are mocked. To run the live database test, start PostgreSQL and the app on
port 3198, then run npm run test:integration:submissions. Set TATHYA_TEST_URL
to use a different local app address. The test creates labeled records and
leaves them for inspection. Its storage fixture is rolled back.
The test does not establish real-world fact-check accuracy. Live provider
verification requires a configured Google key and suitable reviewed claims.

## Retrieval status and optional context

Each check stores per-provider status, accepted source count and the time of
the lookup in PostgreSQL. The result view distinguishes missing credentials,
invalid keys, disabled access, quota limits, outages, empty results and retrieved
sources. Cached results retain their original retrieval timestamps.

Crossref is an optional, credential-free bibliographic discovery provider.
Set CROSSREF_EVIDENCE_ENABLED=true to send submitted claims to Crossref.
Its matches are related metadata only and never count as support or contradiction.
Google remains unavailable until its own API key is configured.

## Google setup and live verification

In Google Cloud Console, select or create a project, enable the Fact Check Tools
API, and create an API key under APIs & Services > Credentials. Configure the
key as GOOGLE_FACT_CHECK_API_KEY in the server environment, then restart the app.
Use PROVIDER_MODE=auto or live. No Custom Search engine ID is needed.
The Custom Search JSON API is closed to new customers and existing customers
have until January 1, 2027 to transition. It is not used by this application.

Run npx tsx scripts/test-live-evidence.ts for the explicit Crossref and PostgreSQL
integration check. This sends a public sample claim to Crossref and writes a
check to the configured database. Google verification requires a real key.
Unit tests use mocked HTTP responses and cannot establish live Google access.

Run npx tsx scripts/test-live-google.ts after configuring the key to make a real
Google request. A successful response with no matching reviews is reported separately.
The application still requires a full pipeline check to verify persistence and display.
