import { lazy, Suspense } from "react";
import { PREVIEW } from "@/lib/previewFlag";

const PreviewBar = lazy(() => import("@/components/PreviewBar"));

/** Loads the DEV-only preview controls (and the preview fake) only when preview mode is on. */
export default function PreviewBarLazy() {
  if (!PREVIEW) return null;
  return (
    <Suspense>
      <PreviewBar />
    </Suspense>
  );
}
