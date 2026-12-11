import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Navigate, Outlet } from "react-router";
import {
  ErrorState,
  Loading,
  PageIntro,
  TextLink,
} from "../../components/common/common";
import { Seo } from "../../components/common/seo";
import { config } from "../../config/site";
import { keys } from "../../lib/query";
import { services } from "../../services";
import type { Role } from "../../types/domain";

export function useSession() {
  return useQuery({ queryKey: keys.session, queryFn: services.auth.session });
}

export function useLogout() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: services.auth.logout,
    onSuccess: () => {
      client.setQueryData(keys.session, null);
      client.removeQueries({ queryKey: ["admin"] });
      client.removeQueries({ queryKey: ["history"] });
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
        This feature is available in development or an explicit Sprint 1
        preview.
      </PageIntro>
      <div className="container section">
        <TextLink to="/">Return to homepage</TextLink>
      </div>
    </>
  );
}

export function RequireRole({ role }: { role: Role }) {
  const session = useSession();
  const action = gateAccess(config.preview, session.data?.profile.role, role);
  const withLandmark = (content: ReactNode) =>
    role === "admin" ? (
      <main id="main-content" tabIndex={-1}>
        {content}
      </main>
    ) : (
      content
    );
  if (action === "disabled")
    return withLandmark(<AccessNotice admin={role === "admin"} />);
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
        to={role === "admin" ? "/login?workspace=admin" : "/login"}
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
          title="This account cannot open that page."
        >
          <TextLink to={role === "admin" ? "/account" : "/admin"}>
            Return to your workspace
          </TextLink>
        </PageIntro>
      </>,
    );
  return <Outlet />;
}
