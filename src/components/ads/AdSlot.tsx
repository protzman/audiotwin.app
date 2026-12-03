import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import HouseAd from "./HouseAd";
import { t } from "@/lib/i18n";

declare global {
  interface Window {
    adsbygoogle?: Record<string, never>[];
  }
}
let scriptPromise: Promise<void> | undefined;
function loadScript(client: string) {
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.async = true;
    script.crossOrigin = "anonymous";
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Ad script unavailable"));
    document.head.append(script);
  });
  return scriptPromise;
}

function Placement({ slot, client }: { slot: string; client: string }) {
  const ins = useRef<HTMLModElement>(null);
  const pushed = useRef(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (ins.current?.getAttribute("data-ad-status") !== "filled") setFailed(true);
    }, 4000);
    void loadScript(client)
      .then(() => {
        if (active && ins.current && !pushed.current) {
          pushed.current = true;
          (window.adsbygoogle ??= []).push({});
        }
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [client]);
  return failed ? (
    <HouseAd />
  ) : (
    <ins
      ref={ins}
      className="adsbygoogle"
      style={{ display: "block", minHeight: 160 }}
      data-ad-client={client}
      data-ad-slot={slot}
      data-ad-format="auto"
      data-full-width-responsive="true"
    />
  );
}

export default function AdSlot({ slot, className }: { slot: string; className?: string }) {
  const client = import.meta.env.VITE_ADSENSE_CLIENT;
  return (
    <aside aria-label={t.share.advertisement} className={cn("min-h-48 w-full", className)}>
      <p className="mb-1 text-center text-[10px] text-muted-foreground">Ad</p>
      {client ? <Placement key={`${client}:${slot}`} client={client} slot={slot} /> : <HouseAd />}
    </aside>
  );
}
