import type { HttpClient } from "@/shared/infrastructure/http/http-client";
import type { QuickEntryParser, QuickEntryReading } from "../domain/quick-draft";
import { quickEntryResultDtoSchema, toQuickEntryReading } from "./quick-entry-dto";

/**
 * Parser Catat cepat dari backend: POST /quick-entries/parse.
 * Backend memakai Claude Haiku kalau ANTHROPIC_API_KEY diisi, atau parser regex kalau tidak,
 * jadi frontend tidak perlu tahu mana yang dipakai.
 */
export class HttpQuickEntryParser implements QuickEntryParser {
  constructor(private readonly http: HttpClient) {}

  async parse(text: string): Promise<QuickEntryReading> {
    const dto = await this.http.request("/quick-entries/parse", {
      method: "POST",
      body: { text },
      schema: quickEntryResultDtoSchema,
    });
    return toQuickEntryReading(dto);
  }
}
