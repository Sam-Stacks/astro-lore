import { notFound } from "next/navigation";
import { EngineWorkbenchClient } from "@/app/dev/engine/EngineWorkbenchClient";
import { isEngineWorkbenchEnabled } from "@/lib/engine/workbenchAccess";

export const dynamic = "force-dynamic";

export default function EngineWorkbenchPage() {
  if (!isEngineWorkbenchEnabled()) {
    notFound();
  }

  return <EngineWorkbenchClient />;
}
