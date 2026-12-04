import { useState } from "react";
import { useNavigate } from "react-router";
import { ArrowLeftRight, LogOut, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { signInWithGoogle, signOut, useAuth } from "@/lib/auth";
import { t } from "@/lib/i18n";

/** Header account bubble (same size as the ghost Tip button) with switch / sign out. */
export default function AccountMenu() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [imgFailed, setImgFailed] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  if (!user) return null;

  const label = user.email ?? user.displayName ?? t.account.signedIn;
  const initial = (user.displayName ?? user.email ?? "?").trim()[0]?.toUpperCase() ?? "?";

  const switchAccount = async () => {
    try {
      await signOut();
      await signInWithGoogle(); // Google always shows the account chooser
      void navigate("/me");
    } catch {
      toast.error(t.account.switchFailed);
      void navigate("/login");
    }
  };

  const removeEverything = async () => {
    setDeleting(true);
    try {
      // Loaded on demand: it pulls in Firestore, which the landing page doesn't need.
      const { deleteMyData } = await import("@/lib/deleteData");
      await deleteMyData();
      setConfirmDelete(false);
      toast.success(t.account.deleted);
      void navigate("/", { replace: true });
    } catch (e) {
      console.error(e);
      toast.error(t.account.deleteFailed);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label={t.account.label(label)}
              className="group size-7 overflow-hidden rounded-full p-0 opacity-60 transition-opacity hover:opacity-100 data-popup-open:opacity-100"
            />
          }
        >
          {user.photoURL && !imgFailed ? (
            <img
              src={user.photoURL}
              alt=""
              referrerPolicy="no-referrer"
              className="size-6 rounded-full grayscale transition group-hover:opacity-100 group-hover:grayscale-0 group-data-popup-open:opacity-100 group-data-popup-open:grayscale-0"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <span className="flex size-6 items-center justify-center rounded-full bg-zinc-800 text-[11px] font-bold text-zinc-300 transition group-hover:bg-zinc-700 group-hover:text-white">
              {user.email || user.displayName ? initial : <UserRound className="size-3.5" />}
            </span>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="truncate font-normal text-muted-foreground">
              {label}
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => void switchAccount()}>
            <ArrowLeftRight /> {t.account.switch}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => void signOut().then(() => navigate("/", { replace: true }))}
          >
            <LogOut /> {t.account.signOut}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setConfirmDelete(true)}>
            <Trash2 /> {t.account.deleteData}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={confirmDelete} onOpenChange={(o) => !deleting && setConfirmDelete(o)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.account.deleteTitle}</DialogTitle>
            <DialogDescription>{t.account.deleteBody}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" disabled={deleting} onClick={() => setConfirmDelete(false)}>
              {t.common.cancel}
            </Button>
            <Button
              variant="destructive"
              disabled={deleting}
              onClick={() => void removeEverything()}
            >
              {deleting ? t.common.deleting : t.account.deleteConfirm}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
