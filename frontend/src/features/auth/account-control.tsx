import { useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { UserRound } from "lucide-react";
import { useLogout, useSession } from "./session";
import { errorMessage } from "../../lib/query";
import { useAuthLifecycle } from "./provider";

/** A disclosure of ordinary links: native Tab order, Escape and outside dismissal. */
export function AccountControl({ onNavigate }: { onNavigate?: () => void }) {
  const session = useSession();
  const { expired } = useAuthLifecycle();
  const popoverId = useId();
  const logout = useLogout();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const profile = session.data?.profile;
  const busy = session.isPending || session.isFetching;
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);
  const close = () => {
    setOpen(false);
    onNavigate?.();
  };
  return (
    <div
      className="account-control"
      ref={root}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOpen(false);
          trigger.current?.focus();
        }
        if (event.key === "ArrowDown" && event.target === trigger.current) {
          event.preventDefault();
          setOpen(true);
          requestAnimationFrame(() =>
            root.current
              ?.querySelector<HTMLElement>(
                ".account-popover a, .account-popover button",
              )
              ?.focus(),
          );
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        className="account-trigger"
        aria-label={
          busy
            ? "Checking account"
            : profile && !session.isError
              ? "Account for " + profile.name
              : "Account"
        }
        aria-expanded={open}
        aria-controls={popoverId}
        disabled={busy}
        onClick={() => setOpen(!open)}
      >
        <UserRound size={19} aria-hidden="true" />
        <span>
          {busy
            ? "Checking…"
            : session.isError
              ? "Account"
              : profile
                ? profile.name.trim().split(/\s+/)[0] || "Account"
                : "Account"}
        </span>
      </button>
      {open && (
        <div className="account-popover" id={popoverId}>
          {session.isError ? (
            <>
              <p role="alert">Account details could not load.</p>
              <button type="button" onClick={() => void session.refetch()}>
                Retry account
              </button>
            </>
          ) : !profile ? (
            <>
              {expired && (
                <p role="status">
                  Your session expired. Sign in again to continue.
                </p>
              )}
              <Link to="/login" onClick={close}>
                Sign in
              </Link>
              <Link to="/register" onClick={close}>
                Create account
              </Link>
            </>
          ) : (
            <>
              <p>
                Signed in as <strong>{profile.name || "Account holder"}</strong>
                <small>
                  {profile.role === "admin" ? "Administrator" : "Customer"}
                </small>
              </p>
              {profile.role === "admin" ? (
                <>
                  <Link to="/admin" onClick={close}>
                    Admin dashboard
                  </Link>
                  <Link to="/admin/products" onClick={close}>
                    Manage products
                  </Link>
                  <Link to="/admin/enquiries" onClick={close}>
                    Manage enquiries
                  </Link>
                  <Link to="/profile" onClick={close}>
                    Account details / My profile
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/account" onClick={close}>
                    My account
                  </Link>
                  <Link to="/account/enquiries" onClick={close}>
                    My enquiries
                  </Link>
                </>
              )}
            </>
          )}
          {profile && (
            <button
              type="button"
              disabled={logout.isPending}
              onClick={() =>
                logout.mutate(undefined, {
                  onSuccess: () => {
                    close();
                    navigate("/login?notice=signed-out", { replace: true });
                  },
                })
              }
            >
              {logout.isPending ? "Signing out…" : "Sign out"}
            </button>
          )}
          {logout.isError && <p role="alert">{errorMessage(logout.error)}</p>}
        </div>
      )}
    </div>
  );
}
