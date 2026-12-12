import {
  BarChart3,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  Users,
} from "lucide-react";
import { useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
  useOutletContext,
} from "react-router";
import { ErrorState } from "../../components/common/common";
import { Seo } from "../../components/common/seo";
import { Button } from "../../components/ui/button";
import { useLogout, useSession } from "../../features/auth/session";

import { config } from "../../config/site";

const links = [
  { to: "/admin", title: "Overview", Icon: LayoutDashboard },
  { to: "/admin/users", title: "Users", Icon: Users },
  { to: "/admin/enquiries", title: "Enquiries", Icon: ClipboardList },
  { to: "/admin/products", title: "Products", Icon: Package },
];

export function useAdminDataMode() {
  return useOutletContext<{ sample: boolean }>().sample;
}

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [sample, setSample] = useState(false);
  const current = useLocation().pathname;
  const title =
    links.find(({ to }) => to === current.replace(/\/$/, ""))?.title ??
    "Overview";
  const logout = useLogout();
  const profile = useSession().data?.profile;
  const navigate = useNavigate();
  return (
    <div
      className={
        "admin-shell" +
        (collapsed ? " sidebar-collapsed" : "") +
        (mobile ? " sidebar-open" : "")
      }
    >
      <Seo
        title={"Admin " + title}
        path={current}
        description="Krishna Narmada Agro internal workspace."
        noIndex
      />
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <aside id="admin-sidebar" className="admin-sidebar">
        <Link
          className="admin-brand"
          to="/admin"
          aria-label="Agro workspace overview"
          onClick={() => setMobile(false)}
        >
          <BarChart3 aria-hidden="true" />
          <span>Agro workspace</span>
        </Link>
        <nav aria-label="Admin navigation">
          {links.map(({ to, title: label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/admin"}
              aria-label={label}
              title={label}
              onClick={() => setMobile(false)}
            >
              <Icon size={20} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <Link className="admin-back" to="/" aria-label="View website">
          <ExternalLink size={18} aria-hidden="true" />
          <span>View website</span>
        </Link>
      </aside>
      <div className="admin-body">
        <header className="admin-header">
          <div className="admin-controls">
            <button
              className="icon-button desktop-sidebar-toggle"
              type="button"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
              aria-controls="admin-sidebar"
              onClick={() => setCollapsed(!collapsed)}
            >
              <PanelLeftClose size={21} />
            </button>
            <button
              className="icon-button mobile-sidebar-toggle"
              type="button"
              aria-label={
                mobile ? "Close admin navigation" : "Open admin navigation"
              }
              aria-expanded={mobile}
              aria-controls="admin-sidebar"
              onClick={() => setMobile(!mobile)}
            >
              <Menu size={21} />
            </button>
            <nav className="breadcrumbs" aria-label="Breadcrumb">
              <Link to="/admin">Admin</Link>
              <span>/</span>
              <span aria-current="page">{title}</span>
            </nav>
          </div>
          <div className="admin-controls">
            <Link to="/profile" className="admin-profile">
              {profile?.name} · Account details
            </Link>
            <Button
              variant="outline"
              disabled={logout.isPending}
              onClick={() =>
                logout.mutate(undefined, {
                  onSuccess: () =>
                    navigate("/login?workspace=admin&notice=signed-out", {
                      replace: true,
                    }),
                })
              }
            >
              <LogOut size={15} aria-hidden="true" /> Sign out
            </Button>
          </div>
        </header>
        <main id="main-content" className="admin-main" tabIndex={-1}>
          {logout.isError && <ErrorState error={logout.error} />}
          {config.preview && (
            <div className="mode-bar">
              <p>
                <strong>Preview workspace.</strong>{" "}
                {sample
                  ? "Showing sample fixtures and session changes."
                  : "Sample fixtures are hidden. No live feed is connected."}
              </p>
              <label>
                <input
                  type="checkbox"
                  checked={sample}
                  onChange={(event) => setSample(event.target.checked)}
                />{" "}
                Show sample data
              </label>
            </div>
          )}
          <Outlet context={{ sample: config.preview && sample }} />
        </main>
      </div>
    </div>
  );
}
