// Dispatcher — reads ASTROLOGY_PROVIDER and routes to the right provider.
// Defaults to the mock provider so the app boots without any external keys.

import type { AstrologyContext, BirthFormInput } from "@/lib/astro/types";
import { mockProvider } from "@/lib/astro/providers/mockProvider";
import { externalApiProvider } from "@/lib/astro/providers/externalApiProvider";
import { skyfieldProvider } from "@/lib/astro/providers/skyfieldProvider";
import type { AstrologyProviderFetchOptions } from "@/lib/astro/providers/types";

export function getAstrologyContext(
  input: BirthFormInput,
  options?: AstrologyProviderFetchOptions
): Promise<AstrologyContext> {
  const which = (process.env.ASTROLOGY_PROVIDER ?? "mock").toLowerCase();
  switch (which) {
    case "externalapi":
    case "external":
      return externalApiProvider.fetchContext(input, options);
    case "skyfield":
      return skyfieldProvider.fetchContext(input, options);
    case "mock":
    default:
      return mockProvider.fetchContext(input, options);
  }
}
