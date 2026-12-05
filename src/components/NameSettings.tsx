import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { doc, updateDoc } from "firebase/firestore";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { db } from "@/lib/db";
import { PREVIEW, previewUpdate } from "@/lib/preview";
import type { UserDoc } from "@/lib/match/types";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** The name lives on this device until it's revealed; only then is it written to the card. */
export const NAME_KEY = "audiotwin-name";
const SAVE_DELAY = 700;

type Patch = Partial<Pick<UserDoc, "displayName" | "revealName">>;

async function save(uid: string, patch: Patch) {
  if (PREVIEW) previewUpdate(`users/${uid}`, patch);
  else await updateDoc(doc(db, "users", uid), patch);
}

const clean = (v: string) => v.trim().slice(0, 40);

/** Display name (autosaves) + "show it to my twin" toggle. The only part of a card that can change. */
export default function NameSettings({
  uid,
  card,
  bare,
}: {
  uid: string;
  card: UserDoc;
  /** Inside a dialog: no card of its own (the dialog is already the frosted surface). */
  bare?: boolean;
}) {
  const [name, setName] = useState(card.displayName || localStorage.getItem(NAME_KEY) || "");
  const [saved, setSaved] = useState(false);
  const lastSaved = useRef(clean(name));

  // Debounced autosave: one write after the user stops typing (only while revealed).
  useEffect(() => {
    const next = clean(name);
    if (next === lastSaved.current) return;
    setSaved(false);
    const timer = setTimeout(() => {
      localStorage.setItem(NAME_KEY, next);
      const done = () => {
        lastSaved.current = next;
        setSaved(true);
      };
      if (!card.revealName) return done();
      save(uid, { displayName: next })
        .then(done)
        .catch(() => toast.error(t.name.saveFailed));
    }, SAVE_DELAY);
    return () => clearTimeout(timer);
  }, [name, uid, card.revealName]);

  const toggle = (revealName: boolean) =>
    save(uid, { revealName, displayName: revealName ? clean(name) : "" }).catch(() =>
      toast.error(t.name.toggleFailed),
    );

  return (
    <div
      className={cn(
        "grid gap-3",
        !bare && "rounded-2xl border border-border bg-card/70 p-4 backdrop-blur",
      )}
    >
      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="reveal">{t.name.show}</Label>
        <Switch id="reveal" checked={card.revealName} onCheckedChange={toggle} />
      </div>
      <div className="relative">
        <Input
          aria-label={t.name.label}
          placeholder={t.name.label}
          maxLength={40}
          className="w-full pr-9"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        {saved && (
          <Check
            aria-label={t.name.saved}
            className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-primary"
          />
        )}
      </div>
    </div>
  );
}
