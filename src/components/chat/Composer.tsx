import { useLayoutEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { MESSAGE_MAX } from "@/lib/match/types";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

export type ComposerProps = {
  value: string;
  onChange: (value: string) => void;
  onSend: () => Promise<void>;
  disabled?: boolean;
};

export function Composer({ value, onChange, onSend, disabled = false }: ComposerProps) {
  const input = useRef<HTMLTextAreaElement>(null);
  const [sending, setSending] = useState(false);
  useLayoutEffect(() => {
    if (!input.current) return;
    input.current.style.height = "auto";
    input.current.style.height = `${Math.min(input.current.scrollHeight, 160)}px`;
  }, [value]);
  async function submit() {
    if (disabled || sending || !value.trim() || value.trim().length > MESSAGE_MAX) return;
    setSending(true);
    try {
      await onSend();
    } finally {
      setSending(false);
    }
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      className="sticky bottom-0 border-t border-white/10 bg-zinc-950 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      <div className="flex items-end gap-2">
        <textarea
          ref={input}
          aria-label={t.chat.messageLabel}
          rows={1}
          value={value}
          disabled={disabled || sending}
          maxLength={MESSAGE_MAX}
          placeholder={disabled ? t.chat.unavailable : t.chat.placeholder}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            const touch =
              navigator.maxTouchPoints > 0 || window.matchMedia("(pointer: coarse)").matches;
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing &&
              !touch
            ) {
              event.preventDefault();
              void submit();
            }
          }}
          className="min-h-12 flex-1 resize-none overflow-y-auto rounded-2xl bg-white/10 px-4 py-3 text-base text-white outline-none focus-visible:ring-2 focus-visible:ring-lime-300 disabled:opacity-50"
        />
        <Button
          type="submit"
          aria-label={sending ? t.chat.sendingMessage : t.chat.send}
          disabled={disabled || sending || !value.trim()}
          className="size-12 rounded-full bg-lime-300 text-black hover:bg-lime-200"
        >
          <Send />
        </Button>
      </div>
      {value.length >= MESSAGE_MAX - 100 && (
        <p className="mt-1 text-right text-xs text-zinc-400" aria-live="polite">
          {value.length}/{MESSAGE_MAX}
        </p>
      )}
    </form>
  );
}
