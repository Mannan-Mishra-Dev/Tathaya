import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ErrorScreen } from "../src/components/ui/error-screen";

describe("ErrorScreen", () => {
  it("renders recovery and home actions for unexpected errors", () => {
    const html = renderToStaticMarkup(createElement(ErrorScreen, {
      onRetry: () => {},
      reference: "abc123",
    }));
    expect(html).toContain("Something went wrong");
    expect(html).toContain("> Retry</button>");
    expect(html).toContain('href="/"');
    expect(html).toContain("Reference ID: abc123");
  });

  it("renders a missing-page experience without a retry action", () => {
    const html = renderToStaticMarkup(createElement(ErrorScreen, { kind: "not-found" }));
    expect(html).toContain("Page not found");
    expect(html).not.toContain("<button");
  });

  it("omits malformed reference values", () => {
    const html = renderToStaticMarkup(createElement(ErrorScreen, { reference: "internal details <error>" }));
    expect(html).not.toContain("internal details");
    expect(html).not.toContain("Reference ID:");
  });
});
