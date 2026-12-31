import { existsSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile(".env");
async function main() {
  if (!process.env.GOOGLE_FACT_CHECK_API_KEY) {
    console.error("GOOGLE_FACT_CHECK_API_KEY is missing. No Google request was made.");
    process.exitCode = 2;
    return;
  }
  const { GoogleFactCheckProvider } = await import("../src/lib/providers/fact-check/google-fact-check");
  const result = await new GoogleFactCheckProvider().search({ claim: "The Earth is flat.", language: "en" });
  console.log(JSON.stringify({ status: result.status, count: result.data.length, message: result.partialReason }, null, 2));
  if (result.partial || !result.data.length) process.exitCode = 1;
}
main().catch(() => { console.error("Google verification failed."); process.exitCode = 1; });
