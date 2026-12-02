import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { doc, updateDoc } from "firebase/firestore";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { db } from "@/lib/firebase";
import { PREVIEW, previewUpdate } from "@/lib/preview";
import type { UserDoc } from "@/lib/match/types";

type Patch = Partial<Pick<UserDoc, "displayName" | "revealName">>;

const SAVE_DELAY = 700;

async function save(uid: string, patch: Patch) {
  if (PREVIEW) previewUpdate(`users/${uid}`, patch);
  else await updateDoc(doc(db, "users", uid), patch);
}

/** Display name (autosaves) + "show it to my twin" toggle. The only part of a card that can change. */
export default function NameSettings({ uid, card }: { uid: string; card: UserDoc }) {
  const [name, setName] = useState(card.displayName ?? "");
  const [saved, setSaved] = useState(false);
  const lastSaved = useRef((card.displayName ?? "").trim());

  // Debounced autosave: one write after the user stops typing.
  useEffect(() => {
    const next = name.trim().slice(0, 40);
    if (next === lastSaved.current) return;
    setSaved(false);
    const t = setTimeout(() => {
      save(uid, { displayName: next })
        .then(() => {
          lastSaved.current = next;
          setSaved(true);
        })
        .catch(() => toast.error("Couldn't save your name. Check your connection."));
    }, SAVE_DELAY);
    return () => clearTimeout(t);
  }, [name, uid]);

  return (
    <div className="grid gap-3 rounded-2xl border border-border bg-card/70 p-4 backdrop-blur">
      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="reveal">Show my name to my twin</Label>
        <Switch
          id="reveal"
          checked={card.revealName}
          onCheckedChange={(revealName) =>
            save(uid, { revealName }).catch(() => toast.error("Couldn't save. Try again."))
          }
        />
      </div>
      <div className="relative">
        <Input
          aria-label="Display name"
          placeholder="Display name"
          maxLength={40}
          className="w-full pr-9"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        {saved && (
          <Check
            aria-label="Saved"
            className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-primary"
          />
        )}
      </div>
    </div>
  );
}
