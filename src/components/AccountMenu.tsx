import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowLeftRight, LogOut, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
import { deleteMyData } from "@/lib/deleteData";

/** Header account bubble (same size as the ghost Tip button) with switch / sign out. */
export default function AccountMenu() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [imgFailed, setImgFailed] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  if (loading) return null;

  if (!user)
    return (
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="h-8 rounded-full px-3 text-xs opacity-60 transition-opacity hover:opacity-100"
      >
        <Link to="/login">Sign in</Link>
      </Button>
    );

  const label = user.email ?? user.displayName ?? "Signed in";
  const initial = (user.displayName ?? user.email ?? "?").trim()[0]?.toUpperCase() ?? "?";

  const switchAccount = async () => {
    try {
      await signOut();
      await signInWithGoogle(); // Google always shows the account chooser
      void navigate("/me");
    } catch {
      toast.error("Couldn't switch accounts. Try again.");
      void navigate("/login");
    }
  };

  const removeEverything = async () => {
    setDeleting(true);
    try {
      await deleteMyData();
      setConfirmDelete(false);
      toast.success("Your data and account were deleted.");
      void navigate("/", { replace: true });
    } catch (e) {
      console.error(e);
      toast.error("Couldn't finish deleting. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Account: ${label}`}
            className="group size-8 overflow-hidden rounded-full p-0 opacity-50 transition-opacity hover:opacity-100 data-[state=open]:opacity-100"
          >
            {user.photoURL && !imgFailed ? (
              <img
                src={user.photoURL}
                alt=""
                referrerPolicy="no-referrer"
                className="size-7 rounded-full grayscale transition group-hover:opacity-100 group-hover:grayscale-0 group-data-[state=open]:opacity-100 group-data-[state=open]:grayscale-0"
                onError={() => setImgFailed(true)}
              />
            ) : (
              <span className="flex size-7 items-center justify-center rounded-full bg-zinc-800 text-xs font-bold text-zinc-300 transition group-hover:bg-zinc-700 group-hover:text-white">
                {user.email || user.displayName ? initial : <UserRound className="size-4" />}
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel className="truncate font-normal text-muted-foreground">
            {label}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => void switchAccount()}>
            <ArrowLeftRight /> Switch account
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => void signOut().then(() => navigate("/", { replace: true }))}
          >
            <LogOut /> Sign out
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDelete(true)}>
            <Trash2 /> Delete my data
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={confirmDelete} onOpenChange={(o) => !deleting && setConfirmDelete(o)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete all your data?</DialogTitle>
            <DialogDescription>
              This permanently deletes your card, your messages, and your AudioTwin sign-in. If you
              have a twin, your chat with them closes for good. This can't be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" disabled={deleting} onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deleting}
              onClick={() => void removeEverything()}
            >
              {deleting ? "Deleting…" : "Delete everything"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
