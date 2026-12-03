import { useEffect, useState, type ComponentType } from "react";
import LanguageButton from "@/components/LanguageButton";

type Menu = ComponentType<{ defaultOpen?: boolean }>;
const loadMenu = () => import("@/components/LanguageMenu").then((m) => m.default);

/**
 * Footer language switch. The dropdown (Radix) isn't on the landing page's critical path: a
 * look-alike button renders first, and the real menu loads once the page is idle, or at once
 * if the button is tapped first (then it opens as soon as it arrives).
 */
export default function LanguagePicker() {
  const [Menu, setMenu] = useState<Menu | null>(null);
  const [openOnLoad, setOpenOnLoad] = useState(false);

  useEffect(() => {
    let live = true;
    const load = () => void loadMenu().then((m) => live && setMenu(() => m));
    const idle = window.requestIdleCallback?.(load, { timeout: 3000 });
    const timer = idle === undefined ? setTimeout(load, 1500) : undefined;
    return () => {
      live = false;
      if (idle !== undefined) window.cancelIdleCallback(idle);
      clearTimeout(timer);
    };
  }, []);

  if (Menu) return <Menu defaultOpen={openOnLoad} />;
  return (
    <LanguageButton
      onClick={() => {
        setOpenOnLoad(true);
        void loadMenu().then((m) => setMenu(() => m));
      }}
    />
  );
}
