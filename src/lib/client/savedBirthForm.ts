"use client";

import type { BirthFormInput } from "@/lib/astro/types";
import { birthFormSchema } from "@/lib/lore/schemas";

const STORAGE_KEY = "astroLore.savedBirthForm.v1";

export function loadSavedBirthForm(): BirthFormInput | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    const r = birthFormSchema.safeParse(parsed);
    if (!r.success) return null;
    return {
      name: r.data.name,
      birthDate: r.data.birthDate,
      birthTime: r.data.birthTimeUnknown ? null : (r.data.birthTime ?? null),
      birthTimeUnknown: r.data.birthTimeUnknown,
      birthPlace: r.data.birthPlace,
      outputLanguage: r.data.outputLanguage,
    };
  } catch {
    return null;
  }
}

export function persistBirthForm(input: BirthFormInput): void {
  if (typeof window === "undefined") return;
  try {
    const r = birthFormSchema.safeParse({
      name: input.name,
      birthDate: input.birthDate,
      birthTimeUnknown: input.birthTimeUnknown,
      birthPlace: input.birthPlace,
      outputLanguage: input.outputLanguage,
      birthTime: input.birthTimeUnknown ? null : (input.birthTime ?? null),
    });
    if (!r.success) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(r.data));
  } catch {
    /* storage full or disabled */
  }
}
