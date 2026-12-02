import { cn } from "@/lib/utils";

/** The AudioTwin mark: a sound wave mirrored in each twin's colour. Same shapes as /favicon.svg. */
export default function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("size-6 shrink-0", className)}>
      <g fill="#B5FF3F">
        <rect x="3.5" y="25" width="7" height="14" rx="3.5" />
        <rect x="13.5" y="17" width="7" height="30" rx="3.5" />
        <rect x="23.5" y="8" width="7" height="48" rx="3.5" />
      </g>
      <g fill="#B48CFF">
        <rect x="33.5" y="8" width="7" height="48" rx="3.5" />
        <rect x="43.5" y="17" width="7" height="30" rx="3.5" />
        <rect x="53.5" y="25" width="7" height="14" rx="3.5" />
      </g>
    </svg>
  );
}
