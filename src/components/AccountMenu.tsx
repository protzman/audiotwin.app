import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowLeftRight, LogOut, UserRound } from "lucide-react";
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
import { signInWithGoogle, signOut, useAuth } from "@/lib/auth";

/** Header account bubble (same size as the ghost Tip button) with switch / sign out. */
export default function AccountMenu() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [imgFailed, setImgFailed] = useState(false);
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

  return (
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
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
