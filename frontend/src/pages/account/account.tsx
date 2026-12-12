import { useState } from "react";
import { Pagination } from "../../components/ui/pagination";
import { useQuery } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { NavLink, Link, Outlet, useNavigate } from "react-router";
import {
  Empty,
  ErrorState,
  Loading,
  PageIntro,
  QuoteButton,
} from "../../components/common/common";
import { Seo } from "../../components/common/seo";
import { Button } from "../../components/ui/button";
import { useLogout, useSession } from "../../features/auth/session";
import { keys } from "../../lib/query";
import { services } from "../../services";
import { formatDate } from "../../lib/format";

export function AccountLayout() {
  const profile = useSession().data?.profile;
  const logout = useLogout();
  const navigate = useNavigate();
  return (
    <>
      <PageIntro
        eyebrow={
          profile?.role === "admin"
            ? "Administrator account"
            : "Customer account"
        }
        title="Your account."
      />
      <section className="section">
        <div className="container account-grid">
          <nav className="account-nav" aria-label="Account">
            <NavLink
              to={profile?.role === "admin" ? "/profile" : "/account"}
              end
            >
              Account details
            </NavLink>
            {profile?.role === "customer" ? (
              <NavLink to="/account/enquiries">Your enquiries</NavLink>
            ) : (
              <NavLink to="/admin">Admin dashboard</NavLink>
            )}
            <Button
              variant="outline"
              disabled={logout.isPending}
              onClick={() =>
                logout.mutate(undefined, {
                  onSuccess: () =>
                    navigate("/login?notice=signed-out", { replace: true }),
                })
              }
            >
              <LogOut size={17} aria-hidden="true" /> Sign out
            </Button>
          </nav>
          <div>
            {logout.isError && <ErrorState error={logout.error} />}
            <Outlet />
          </div>
        </div>
      </section>
    </>
  );
}

export function AccountOverview() {
  const session = useSession();
  const profile = session.data?.profile;
  if (!profile) return null;
  return (
    <>
      <Seo
        title="Your account"
        path={profile.role === "admin" ? "/profile" : "/account"}
        description="Your customer account information."
        noIndex
      />
      <div className="form-panel">
        <h2>Account details</h2>
        <Button
          variant="outline"
          disabled={session.isFetching}
          onClick={() => void session.refetch()}
        >
          Refresh account details
        </Button>
        <dl className="facts">
          <div>
            <dt>Name</dt>
            <dd>{profile.name || "Not provided"}</dd>
          </div>
          <div>
            <dt>Business</dt>
            <dd>{profile.company || "Not provided"}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{profile.email}</dd>
          </div>
          <div>
            <dt>Role</dt>
            <dd>{profile.role === "admin" ? "Administrator" : "Customer"}</dd>
          </div>
          {profile.phone && (
            <div>
              <dt>Phone</dt>
              <dd>{profile.phone}</dd>
            </div>
          )}
        </dl>
        <p>
          Account details are read-only. Contact the business to request a
          profile correction. Your role is managed by an administrator.
        </p>
        <Link
          to={profile.role === "admin" ? "/admin" : "/account/enquiries"}
          className="sub-link"
        >
          {profile.role === "admin"
            ? "Return to admin dashboard"
            : "View your enquiries"}
        </Link>
        <p>
          <Link to="/forgot-password">Reset your password by email</Link>.
          Contact the business for email changes.
        </p>
      </div>
    </>
  );
}

export function AccountEnquiries() {
  const [page, setPage] = useState(1);
  const id = useSession().data?.profile.id ?? "";
  const enquiries = useQuery({
    queryKey: [...keys.history(id), page],
    queryFn: () => services.pages.enquiries({ page, pageSize: 20 }),
    enabled: Boolean(id),
  });
  return (
    <>
      <Seo
        title="Your enquiries"
        path="/account/enquiries"
        description="Your wholesale enquiry history."
        noIndex
      />
      <div className="form-panel">
        <h2>Your enquiries</h2>
        <p>
          Enquiries submitted while signed in appear here. Guest enquiries are
          not linked by email.
        </p>
        {enquiries.isPending ? (
          <Loading />
        ) : enquiries.isError ? (
          <ErrorState
            error={enquiries.error}
            retry={() => void enquiries.refetch()}
          />
        ) : enquiries.data.items.length ? (
          <ul className="history-list">
            {enquiries.data.items.map((entry) => (
              <li key={entry.reference ?? entry.id}>
                <strong>{entry.reference ?? entry.id}</strong>
                <span>
                  {entry.requirements
                    .map(
                      (item) =>
                        item.product + " · " + item.quantity + " " + item.unit,
                    )
                    .join(", ")}
                </span>
                <small>
                  {formatDate(entry.createdAt)} · {entry.status}
                </small>
              </li>
            ))}
          </ul>
        ) : (
          <Empty title="No enquiries yet">
            Start a wholesale enquiry to try your account history.
          </Empty>
        )}
        {enquiries.data && (
          <Pagination
            page={page}
            pageSize={20}
            total={enquiries.data.total}
            onPage={setPage}
          />
        )}
        <QuoteButton />
      </div>
    </>
  );
}
