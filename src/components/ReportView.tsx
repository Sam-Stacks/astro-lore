"use client";

import type { GenerateReportResponse } from "@/lib/lore/types";
import { LoreBoard } from "@/components/LoreBoard";

export type ReportViewProps = {
  data: GenerateReportResponse;
  onSelectChapter?: (selectionKey: string) => void | Promise<void>;
  chapterSwitchPending?: boolean;
};

export function ReportView({ data, onSelectChapter, chapterSwitchPending }: ReportViewProps) {
  return (
    <LoreBoard
      data={data}
      onSelectChapter={onSelectChapter}
      chapterSwitchPending={chapterSwitchPending}
    />
  );
}
