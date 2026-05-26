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
      className="w-full max-w-xl rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 shadow-xl backdrop-blur-sm sm:p-8"
    >
      <h2 className="text-2xl font-semibold tracking-tight text-zinc-50">
        Enter your birth details
      </h2>
      <p className="mt-2 text-sm text-zinc-400">
        Build your chart first. Today uses the current sky after that.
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

        <div className="flex gap-4">
          <Field label="Birth time" htmlFor="birthTime" className="flex-1">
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
          <label className="flex items-end pb-2 text-sm text-zinc-300">
            <input
              type="checkbox"
              checked={birthTimeUnknown}
              onChange={(e) => setBirthTimeUnknown(e.target.checked)}
              className="mr-2 h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-purple-500 focus:ring-purple-500"
            />
            I don&apos;t know my birth time
          </label>
        </div>

        <Field label="Birth city / place" htmlFor="birthPlace">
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

        <Field label="Output language" htmlFor="outputLanguage">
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
        className="mt-6 w-full rounded-xl bg-gradient-to-r from-purple-500 to-fuchsia-500 px-5 py-3 text-base font-semibold text-white shadow-lg shadow-fuchsia-500/20 transition hover:from-purple-400 hover:to-fuchsia-400 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {disabled ? "Building your chart…" : "Build my chart"}
      </button>
    </form>
  );
}

const inputClass =
  "block w-full rounded-lg border border-zinc-800 bg-zinc-950/80 px-3 py-2 text-zinc-50 placeholder:text-zinc-600 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/30";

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
        className="mb-1 block text-xs font-medium uppercase tracking-wider text-zinc-400"
      >
        {label}
      </label>
      {children}
    </div>
  );
}
