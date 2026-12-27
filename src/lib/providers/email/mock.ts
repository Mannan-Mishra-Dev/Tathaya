import type { EmailProvider } from "./interface";
import type { EmailMessage, ProviderResult } from "../types";

export class MockEmailProvider implements EmailProvider {
  readonly name = "email-mock";

  async send(message: EmailMessage): Promise<ProviderResult<{ id: string }>> {
    if (process.env.NODE_ENV !== "test") {
      console.info("[email-mock]", message.to, message.subject);
    }
    return {
      data: { id: `mock-${Date.now()}` },
      mode: "mock",
      provider: this.name,
      latencyMs: 5,
    };
  }
}
