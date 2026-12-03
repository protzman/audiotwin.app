import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { track } from "@/lib/analytics";
import { t } from "@/lib/i18n";
import {
  GROUP_OPTIONS,
  IDEA_MAX,
  MATCH_OPTIONS,
  POLL_KEY,
  sendPollVote,
  type GroupOption,
  type MatchOption,
} from "@/lib/poll";
import { cn } from "@/lib/utils";

/**
 * A highlighted "New" card on the waiting page that opens the matching poll. With `autoOpen`, the
 * poll also opens by itself once per device (after a short delay) until it's answered.
 */
export default function MatchingPoll({ uid, autoOpen }: { uid: string; autoOpen: boolean }) {
  const [state, setState] = useState(() => localStorage.getItem(POLL_KEY));
  const [open, setOpen] = useState(false);
  const voted = state === "voted";

  useEffect(() => {
    if (!autoOpen || state) return;
    const timer = setTimeout(() => {
      localStorage.setItem(POLL_KEY, "seen");
      setState("seen");
      setOpen(true);
      track("poll_open", { auto: true });
    }, 1500);
    return () => clearTimeout(timer);
  }, [autoOpen, state]);

  return (
    <>
      <div
        className={cn(
          "rounded-2xl border bg-card/70 p-4 text-sm backdrop-blur",
          voted ? "border-border" : "border-primary shadow-[0_0_24px_-6px] shadow-primary/60",
        )}
      >
        <p className="flex items-center gap-2 font-semibold">
          {!voted && (
            <Badge className="rounded-full">
              <Sparkles /> {t.poll.badge}
            </Badge>
          )}
          {voted ? t.poll.votedTitle : t.poll.cardTitle}
        </p>
        <p className="mt-1 text-muted-foreground">{voted ? t.poll.votedBody : t.poll.cardBody}</p>
        <Button
          size="sm"
          variant={voted ? "outline" : "default"}
          className="mt-3"
          onClick={() => {
            setOpen(true);
            track("poll_open", { auto: false });
          }}
        >
          {voted ? t.poll.changeVote : t.poll.cardCta}
        </Button>
      </div>
      <PollDialog uid={uid} open={open} onOpenChange={setOpen} onVoted={() => setState("voted")} />
    </>
  );
}

function PollDialog({
  uid,
  open,
  onOpenChange,
  onVoted,
}: {
  uid: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onVoted: () => void;
}) {
  const [match, setMatch] = useState<MatchOption | null>(null);
  const [groupSize, setGroupSize] = useState<GroupOption | null>(null);
  const [idea, setIdea] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async () => {
    if (!match || !groupSize) return;
    setBusy(true);
    try {
      await sendPollVote(uid, { match, groupSize, idea });
      onVoted();
      onOpenChange(false);
      toast.success(t.poll.thanks);
    } catch {
      toast.error(t.poll.failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg">{t.poll.title}</DialogTitle>
          <DialogDescription>{t.poll.intro}</DialogDescription>
        </DialogHeader>

        <Choice
          label={t.poll.matchQ}
          options={MATCH_OPTIONS.map((o) => ({ value: o, ...t.poll.match[o] }))}
          value={match}
          onChange={setMatch}
        />
        <Choice
          label={t.poll.groupQ}
          options={GROUP_OPTIONS.map((o) => ({ value: o, label: t.poll.group[o] }))}
          value={groupSize}
          onChange={setGroupSize}
          columns
        />

        <div className="grid gap-1.5">
          <label htmlFor="poll-idea" className="font-semibold">
            {t.poll.ideaLabel}
          </label>
          <Textarea
            id="poll-idea"
            maxLength={IDEA_MAX}
            placeholder={t.poll.ideaPlaceholder}
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
          />
          <p className="text-right text-xs text-muted-foreground">
            {idea.length}/{IDEA_MAX}
          </p>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            {t.poll.later}
          </Button>
          <Button disabled={busy || !match || !groupSize} onClick={send}>
            {busy ? t.poll.sending : t.poll.send}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** A single-choice question drawn as tappable cards. */
function Choice<V extends string>({
  label,
  options,
  value,
  onChange,
  columns,
}: {
  label: string;
  options: { value: V; label: string; hint?: string }[];
  value: V | null;
  onChange: (value: V) => void;
  columns?: boolean;
}) {
  return (
    <div className="grid gap-1.5">
      <p className="font-semibold" id={`poll-${options[0].value}`}>
        {label}
      </p>
      <div
        role="radiogroup"
        aria-labelledby={`poll-${options[0].value}`}
        className={cn("grid gap-2", columns && "grid-cols-2")}
      >
        {options.map((o) => {
          const checked = value === o.value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={checked}
              onClick={() => onChange(o.value)}
              className={cn(
                "rounded-xl border px-3 py-2 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                checked
                  ? "border-primary bg-primary/15"
                  : "border-border bg-background/40 hover:bg-muted/60",
              )}
            >
              <span className="block font-semibold">{o.label}</span>
              {o.hint && <span className="block text-xs text-muted-foreground">{o.hint}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
