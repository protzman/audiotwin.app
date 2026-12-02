import { useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { db } from "@/lib/firebase";
import { PREVIEW, previewUpdate } from "@/lib/preview";
import type { UserDoc } from "@/lib/match/types";

/** Display name + "show it to my twin" toggle. The only part of a card that can change. */
export default function NameSettings({ uid, card }: { uid: string; card: UserDoc }) {
  const [name, setName] = useState(card.displayName ?? "");
  const [saving, setSaving] = useState(false);

  const save = async (patch: Partial<Pick<UserDoc, "displayName" | "revealName">>) => {
    setSaving(true);
    try {
      if (PREVIEW) previewUpdate(`users/${uid}`, patch);
      else await updateDoc(doc(db, "users", uid), patch);
    } catch {
      toast.error("Couldn't save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-3 rounded-2xl border border-border bg-card/70 p-4 backdrop-blur">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Label htmlFor="reveal">Show my name to my twin</Label>
          <p className="text-xs text-muted-foreground">Off = you're "Your Audio Twin".</p>
        </div>
        <Switch
          id="reveal"
          checked={card.revealName}
          disabled={saving}
          onCheckedChange={(revealName) => save({ revealName })}
        />
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void save({ displayName: name.trim().slice(0, 40) }).then(() => toast.success("Saved"));
        }}
      >
        <Input
          aria-label="Display name"
          placeholder="Display name"
          maxLength={40}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Button
          type="submit"
          variant="outline"
          disabled={saving || name === (card.displayName ?? "")}
        >
          Save
        </Button>
      </form>
    </div>
  );
}
