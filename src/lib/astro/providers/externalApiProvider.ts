// Vendor-neutral placeholder for a real astrology API (AstrologyAPI,
// AstroAPI Cloud, etc). Throws a clear "not yet mapped" error until a
// concrete vendor mapping is implemented inside `normalizeExternalResponse`.
//
// To wire a real vendor:
//   1. Look up the vendor's natal-transits endpoint.
//   2. Call it inside fetchContext with the user's birthDate/birthTime,
//      using geocodeBirthPlace + getTimezoneForBirth to enrich the request.
//   3. Map the response inside normalizeExternalResponse so the returned
//      AstrologyContext matches src/lib/astro/types.ts exactly.
//   4. Keep all credentials in environment variables (ASTROLOGY_API_*).

import type {
  AstrologyContext,
  BirthFormInput,
} from "@/lib/astro/types";
import type { AstrologyProvider } from "@/lib/astro/providers/types";

class ExternalProviderNotConfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExternalProviderNotConfiguredError";
  }
}

export function normalizeExternalResponse(
  _raw: unknown,
  _input: BirthFormInput
): AstrologyContext {
  // TODO: vendor-specific mapping goes here.
  throw new ExternalProviderNotConfiguredError(
    "externalApiProvider.normalizeExternalResponse is not yet mapped to a specific vendor. " +
      "See src/lib/astro/providers/externalApiProvider.ts for the contract."
  );
}

export const externalApiProvider: AstrologyProvider = {
  name: "externalApi",
  async fetchContext(_input: BirthFormInput): Promise<AstrologyContext> {
    const baseUrl = process.env.ASTROLOGY_API_BASE_URL;
    const apiKey = process.env.ASTROLOGY_API_KEY;
    if (!baseUrl || !apiKey) {
      throw new ExternalProviderNotConfiguredError(
        "ASTROLOGY_API_BASE_URL and ASTROLOGY_API_KEY must be set when ASTROLOGY_PROVIDER=externalApi."
      );
    }
    throw new ExternalProviderNotConfiguredError(
      "externalApiProvider has env configured but no vendor request is wired yet. " +
        "Implement the fetch + normalizeExternalResponse mapping in " +
        "src/lib/astro/providers/externalApiProvider.ts."
    );
  },
};
