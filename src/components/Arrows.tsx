import { Fragment, type ReactNode } from "react";
import { ArrowLeftRight } from "lucide-react";

/**
 * Draws "Falls Church ⟷ Gent" with a centred icon instead of the ⟷ character, which sits low in
 * most fonts. Text without ⟷ is returned as is.
 */
export function WithArrows({ text }: { text: ReactNode }) {
  if (typeof text !== "string" || !text.includes("⟷")) return <>{text}</>;
  return text.split("⟷").map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <CityArrow />}
      {part.trim()}
    </Fragment>
  ));
}

export function CityArrow() {
  return (
    <>
      <ArrowLeftRight
        className="mx-1 inline-block size-[1em] shrink-0 align-[-0.125em]"
        aria-hidden="true"
      />
      <span className="sr-only"> ⟷ </span>
    </>
  );
}
