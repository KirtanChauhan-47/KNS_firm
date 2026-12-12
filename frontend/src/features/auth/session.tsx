import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Navigate, Outlet, useNavigate } from "react-router";
import {
  ErrorState,
  Loading,
  PageIntro,
  TextLink,
} from "../../components/common/common";
import { Seo } from "../../components/common/seo";
import { keys, clearPrivateQueries } from "../../lib/query";
import { useAuthLifecycle } from "./provider";
import { services } from "../../services";
import type { Role } from "../../types/domain";

export function useSession() {
  return useQuery({
    queryKey: keys.session,
    queryFn: services.auth.session,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}

export function useLogout() {
  const client = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: services.auth.logout,
    onSuccess: async () => {
      window.dispatchEvent(new Event("kns:signed-out"));
      await client.cancelQueries();
      await clearPrivateQueries(client);
      client.setQueryData(keys.session, null);
      navigate("/login?notice=signed-out", { replace: true });
      void client.invalidateQueries({ queryKey: keys.products });
    },
  });
}

export function gateAccess(
  enabled: boolean,
  actual: Role | undefined,
  required: Role,
) {
  if (!enabled) return "disabled";
  if (!actual) return "login";
  return actual === required ? "allow" : "forbidden";
}

export function AccessNotice({ admin = false }: { admin?: boolean }) {
  return (
    <>
      <Seo
        title="Preview access"
        path={admin ? "/admin" : "/account"}
        description="Preview access information."
        noIndex
      />
      <PageIntro
        eyebrow="Preview access"
        title={admin ? "Admin workspace" : "Customer accounts"}
      >
        Account services are not configured yet. Please contact the business
        directly.
      </PageIntro>
      <div className="container section">
        <TextLink to="/">Return to homepage</TextLink>
      </div>
    </>
  );
}

export function RequireRole({ role }: { role?: Role }) {
  const session = useSession();
  const { expired, signedOut } = useAuthLifecycle();
  const action = !session.data
    ? "login"
    : role && session.data.profile.role !== role
      ? "forbidden"
      : "allow";
  const withLandmark = (content: ReactNode) =>
    role === "admin" ? (
      <main id="main-content" tabIndex={-1}>
        {content}
      </main>
    ) : (
      content
    );
  if (session.isPending)
    return (
      <div className="container section">
        <Loading label="Checking access…" />
      </div>
    );
  if (session.isError)
    return (
      <div className="container section">
        <ErrorState
          error={session.error}
          retry={() => void session.refetch()}
        />
      </div>
    );
  if (action === "login")
    return (
      <Navigate
        to={
          expired
            ? "/login?notice=expired"
            : signedOut
              ? "/login?notice=signed-out"
              : role === "admin"
                ? "/login?workspace=admin"
                : "/login"
        }
        replace
      />
    );
  if (action === "forbidden")
    return withLandmark(
      <>
        <Seo
          title="Access restricted"
          description="This area requires a different account role."
          path="/admin"
          noIndex
        />
        <PageIntro
          eyebrow="Access restricted"
          title={
            role === "admin"
              ? "This page is for administrators."
              : "This page is for customers."
          }
        >
          <TextLink to={role === "admin" ? "/account" : "/admin"}>
            Return to your workspace
          </TextLink>
          <span>Your signed-in role does not have access to this area. </span>
          <button
            type="button"
            className="sub-link"
            onClick={() => void session.refetch()}
          >
            Check access again
          </button>{" "}
          <TextLink to="/profile">Account details or switch accounts</TextLink>
        </PageIntro>
      </>,
    );
  return <Outlet />;
}
