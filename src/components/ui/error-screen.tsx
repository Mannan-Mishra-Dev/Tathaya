import { CircleAlert, FileQuestion, House, RotateCw } from "lucide-react";
import * as React from "react";

const styles = `
  .tathya-error {
    --err-bg: #f5f4ef;
    --err-card: #fff;
    --err-text: #142738;
    --err-muted: #526575;
    --err-border: #d5dedf;
    --err-accent: #087d78;
    --err-soft: #e5f4f1;
    --err-button: #173247;
    --err-button-text: #fff;
    box-sizing: border-box;
    display: grid;
    place-items: center;
    min-height: min(70vh, 680px);
    padding: clamp(24px, 5vw, 64px) 16px;
    background: var(--err-bg);
    color: var(--err-text);
    font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  }
  html.dark .tathya-error {
    --err-bg: #101e2b;
    --err-card: #192b3a;
    --err-text: #f4f3ed;
    --err-muted: #bbc9d2;
    --err-border: #344959;
    --err-accent: #70d1c8;
    --err-soft: #183b40;
    --err-button: #f4f3ed;
    --err-button-text: #142738;
  }
  @media (prefers-color-scheme: dark) {
    html:not(.light):not(.dark) .tathya-error {
      --err-bg: #101e2b;
      --err-card: #192b3a;
      --err-text: #f4f3ed;
      --err-muted: #bbc9d2;
      --err-border: #344959;
      --err-accent: #70d1c8;
      --err-soft: #183b40;
      --err-button: #f4f3ed;
      --err-button-text: #142738;
    }
  }
  .tathya-error--global { min-height: 100vh; }
  .tathya-error__card {
    box-sizing: border-box;
    width: min(100%, 540px);
    padding: clamp(24px, 5vw, 44px);
    border: 1px solid var(--err-border);
    border-top: 3px solid var(--err-accent);
    border-radius: 12px;
    background: var(--err-card);
  }
  .tathya-error__brand { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 18px; }
  .tathya-error__icon {
    display: grid; place-items: center; width: 48px; height: 48px;
    margin-top: 28px; border-radius: 12px;
    color: var(--err-accent); background: var(--err-soft);
  }
  .tathya-error__title {
    margin: 16px 0 8px; font: 500 clamp(28px, 5vw, 40px)/1.12 Georgia, "Times New Roman", serif;
    letter-spacing: -.035em;
  }
  .tathya-error__text { margin: 0; color: var(--err-muted); font-size: 16px; line-height: 1.6; }
  .tathya-error__reference { margin: 12px 0 0; color: var(--err-muted); font-size: 13px; overflow-wrap: anywhere; }
  .tathya-error__actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 24px; }
  .tathya-error__action {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    min-height: 44px; box-sizing: border-box; padding: 10px 16px;
    border: 1px solid var(--err-border); border-radius: 6px;
    background: var(--err-card); color: var(--err-text);
    font: 600 14px/1.3 system-ui, sans-serif; text-decoration: none; cursor: pointer;
  }
  .tathya-error__action--primary { background: var(--err-button); color: var(--err-button-text); border-color: transparent; }
  .tathya-error__action:hover { text-decoration: underline; text-underline-offset: 3px; }
  .tathya-error__action:focus-visible { outline: 3px solid var(--err-accent); outline-offset: 3px; }
  @media (max-width: 400px) {
    .tathya-error__actions { flex-direction: column; }
  }
`;

type ErrorScreenProps = {
  kind?: "unexpected" | "not-found";
  onRetry?: () => void;
  reference?: string;
  global?: boolean;
};

export function ErrorScreen({ kind = "unexpected", onRetry, reference, global = false }: ErrorScreenProps): React.ReactElement {
  const missing = kind === "not-found";
  const Icon = missing ? FileQuestion : CircleAlert;
  const safeReference = reference && /^[a-zA-Z0-9_-]{1,64}$/.test(reference) ? reference : undefined;

  return (
    <section className={`tathya-error${global ? " tathya-error--global" : ""}`}>
      <style>{styles}</style>
      <div className="tathya-error__card">
        <div className="tathya-error__brand">
          {/* The mark remains available even if the root layout fails. */}
          <svg width="32" height="32" viewBox="0 0 64 64" aria-hidden="true">
            <circle cx="32" cy="32" r="30" stroke="#0f172a" strokeWidth="3" fill="#f8f6f1" />
            <path d="M32 8 L52 18 V34 C52 46 42 54 32 58 C22 54 12 46 12 34 V18 Z" fill="#0f172a" />
            <path d="M24 33 L30 39 L42 25" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </svg>
          <span>Tathya</span>
        </div>
        <div className="tathya-error__icon" aria-hidden="true"><Icon size={25} /></div>
        <h1 className="tathya-error__title">{missing ? "Page not found" : "Something went wrong"}</h1>
        <p className="tathya-error__text">
          {missing ? "The page you’re looking for doesn’t exist or may have moved." : "We couldn’t load this page. Please try again."}
        </p>
        {safeReference && <p className="tathya-error__reference">Reference ID: {safeReference}</p>}
        <div className="tathya-error__actions">
          {onRetry && (
            <button type="button" className="tathya-error__action tathya-error__action--primary" onClick={onRetry}>
              <RotateCw size={17} aria-hidden="true" /> Retry
            </button>
          )}
          {/* A document navigation also works if the root layout has failed. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className={`tathya-error__action${missing ? " tathya-error__action--primary" : ""}`}>
            <House size={17} aria-hidden="true" /> Return Home
          </a>
        </div>
      </div>
    </section>
  );
}
