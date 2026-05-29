"use client";

import { useEffect, useState } from "react";
import type { BirthFormInput } from "@/lib/astro/types";
import { loadSavedBirthForm, persistBirthForm } from "@/lib/client/savedBirthForm";

export type BirthFormProps = {
  onSubmit: (input: BirthFormInput) => void;
  disabled?: boolean;
};

const LANGUAGES: Array<{ value: string; label: string }> = [
  { value: "English", label: "English" },
  { value: "Spanish", label: "Spanish" },
  { value: "Portuguese", label: "Portuguese" },
  { value: "French", label: "French" },
  { value: "German", label: "German" },
];

export function BirthForm({ onSubmit, disabled }: BirthFormProps) {
  const [name, setName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [birthTime, setBirthTime] = useState("");
  const [birthTimeUnknown, setBirthTimeUnknown] = useState(false);
  const [birthPlace, setBirthPlace] = useState("");
  const [outputLanguage, setOutputLanguage] = useState("English");

  useEffect(() => {
    const saved = loadSavedBirthForm();
    if (!saved) return;
    queueMicrotask(() => {
      setName(saved.name);
      setBirthDate(saved.birthDate);
      setBirthTimeUnknown(saved.birthTimeUnknown);
      setBirthTime(saved.birthTimeUnknown ? "" : saved.birthTime ?? "");
      setBirthPlace(saved.birthPlace);
      setOutputLanguage(saved.outputLanguage);
    });
  }, []);

  useEffect(() => {
    if (!name.trim() || !birthDate || !birthPlace.trim()) return;
    if (!birthTimeUnknown && !birthTime.trim()) return;
    const id = window.setTimeout(() => {
      persistBirthForm({
        name: name.trim(),
        birthDate,
        birthTime: birthTimeUnknown ? null : birthTime || null,
        birthTimeUnknown,
        birthPlace: birthPlace.trim(),
        outputLanguage,
      });
    }, 600);
    return () => window.clearTimeout(id);
  }, [name, birthDate, birthTime, birthTimeUnknown, birthPlace, outputLanguage]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (disabled) return;
    if (!name || !birthDate || !birthPlace) return;
    if (!birthTimeUnknown && !birthTime) return;
    onSubmit({
      name,
      birthDate,
      birthTime: birthTimeUnknown ? null : birthTime,
      birthTimeUnknown,
      birthPlace,
      outputLanguage,
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="lumen-paper w-full max-w-xl rounded-2xl border p-6 shadow-xl backdrop-blur-sm sm:p-8"
    >
      <h2 className="text-2xl font-semibold tracking-tight text-[var(--lumen-ink)]">
        Start with your birth sky
      </h2>
      <p className="mt-2 text-sm text-[rgba(13,12,16,0.68)]">
        Name, date, time, and place — just enough to build your chart.
      </p>

      <div className="mt-6 space-y-4">
        <Field label="Name" htmlFor="name">
          <input
            id="name"
            name="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your first name is fine"
            className={inputClass}
          />
        </Field>

        <Field label="Birth date" htmlFor="birthDate">
          <input
            id="birthDate"
            name="birthDate"
            type="date"
            required
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
            className={inputClass}
          />
        </Field>

        <div className="space-y-2">
          <Field label="Birth time" htmlFor="birthTime">
            <input
              id="birthTime"
              name="birthTime"
              type="time"
              disabled={birthTimeUnknown}
              required={!birthTimeUnknown}
              value={birthTime}
              onChange={(e) => setBirthTime(e.target.value)}
              className={`${inputClass} disabled:opacity-40`}
            />
          </Field>
          <label
            data-birth-time-unknown-row="true"
            className="flex w-full items-start gap-3 rounded-xl border border-[rgba(13,12,16,0.14)] bg-white/45 p-3 text-sm font-medium text-[rgba(13,12,16,0.72)]"
          >
            <input
              type="checkbox"
              checked={birthTimeUnknown}
              onChange={(e) => setBirthTimeUnknown(e.target.checked)}
              className="mt-0.5 h-4 w-4 flex-none rounded border-[rgba(13,12,16,0.28)] bg-white/70 text-[var(--lumen-plasma)] focus:ring-[var(--lumen-cyber)]"
            />
            <span>
              <span className="block">I don&apos;t know my birth time</span>
              <span className="mt-1 block text-xs font-normal leading-relaxed text-[rgba(13,12,16,0.56)]">
                Birth time helps calculate Rising and houses.
              </span>
            </span>
          </label>
        </div>

        <Field label="Birth city" htmlFor="birthPlace">
          <input
            id="birthPlace"
            name="birthPlace"
            type="text"
            required
            value={birthPlace}
            onChange={(e) => setBirthPlace(e.target.value)}
            placeholder="e.g. Atlanta, Georgia, USA"
            className={inputClass}
          />
        </Field>

        <Field label="Language" htmlFor="outputLanguage">
          <select
            id="outputLanguage"
            name="outputLanguage"
            value={outputLanguage}
            onChange={(e) => setOutputLanguage(e.target.value)}
            className={inputClass}
          >
            {LANGUAGES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <button
        type="submit"
        disabled={disabled}
        className="lumen-sticker-button mt-6 w-full rounded-xl px-5 py-3 text-base font-semibold transition disabled:cursor-not-allowed disabled:opacity-60"
      >
        {disabled ? "Building your chart…" : "Build my chart"}
      </button>
    </form>
  );
}

const inputClass =
  "lumen-input block w-full rounded-lg border px-3 py-2 placeholder:text-[rgba(13,12,16,0.45)] focus:outline-none focus:ring-2 disabled:opacity-40";

function Field({
  label,
  htmlFor,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className="mb-1 block font-mono text-xs font-semibold tracking-[0.02em] text-[rgba(13,12,16,0.58)]"
      >
        {label}
      </label>
      {children}
    </div>
  );
}
