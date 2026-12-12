import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ErrorState, Loading, PageIntro } from "../../components/common/common";
import { authError, requireSupabase } from "../../services/supabase";
import { services } from "../../services";
import { keys, ServiceError } from "../../lib/query";
import { track } from "../analytics/tracking";
const exchanges = new Map<string, Promise<void>>();
export async function exchangeAuthCode() {
  const params = new URLSearchParams(window.location.search);
  if (params.has("error"))
    throw new ServiceError(
      "AUTH_LINK_ERROR",
      "This email link is invalid or expired. Request another email.",
    );
  const code = params.get("code");
  if (!code) return;
  let promise = exchanges.get(code);
  if (!promise) {
    promise = (async () => {
      const { error } =
        await requireSupabase().auth.exchangeCodeForSession(code);
      authError(error);
      window.history.replaceState({}, "", window.location.pathname);
    })();
    exchanges.set(code, promise);
  }
  await promise;
}
export function AuthCallback() {
  const navigate = useNavigate(),
    client = useQueryClient();
  const [error, setError] = useState<unknown>();
  useEffect(() => {
    let active = true;
    void (async () => {
      await exchangeAuthCode();
      const session = await services.auth.session();
      if (!session)
        throw new ServiceError(
          "INVALID_SESSION",
          "Open the verification email in the browser where you registered, or sign in again.",
        );
      try {
        if (sessionStorage.getItem("kns:pending-registration")) {
          sessionStorage.removeItem("kns:pending-registration");
          track("user_registered", { role: session.profile.role });
        }
      } catch {
        /* Optional tracking storage. */
      }
      if (active) {
        client.setQueryData(keys.session, session);
        navigate(session.profile.role === "admin" ? "/admin" : "/account", {
          replace: true,
        });
      }
    })().catch((value) => {
      if (active) setError(value);
    });
    return () => {
      active = false;
    };
  }, [navigate, client]);
  return (
    <>
      <PageIntro
        eyebrow="Email verification"
        title="Confirming your account."
      />
      <div className="container section">
        {error ? (
          <>
            <ErrorState error={error} />
            <Link to="/login">Back to sign in</Link>
          </>
        ) : (
          <Loading label="Checking verification link…" />
        )}
      </div>
    </>
  );
}
