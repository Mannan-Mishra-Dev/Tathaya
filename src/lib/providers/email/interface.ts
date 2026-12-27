import type { EmailMessage, ProviderResult } from "../types";

export interface EmailProvider {
  readonly name: string;
  send(message: EmailMessage): Promise<ProviderResult<{ id: string }>>;
}
