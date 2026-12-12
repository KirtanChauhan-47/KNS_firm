import { lazy, Suspense, useEffect, useRef } from "react";
import { Route, Routes, useLocation } from "react-router";
import { Loading } from "../components/common/common";
import PublicLayout from "../components/layout/public-layout";
import { RequireRole } from "../features/auth/session";
import Home from "../pages/public/home";
import { RouteTracking } from "../features/analytics/preferences";
import { AuthCallback } from "../features/auth/callback";

const Catalogue = lazy(() => import("../pages/public/catalogue"));
const ProductDetail = lazy(() => import("../pages/public/product-detail"));
const Wholesale = lazy(() => import("../pages/public/wholesale"));
const Contact = lazy(() => import("../pages/public/contact"));
const Farm = lazy(() =>
  import("../pages/public/information").then((m) => ({ default: m.Farm })),
);
const About = lazy(() =>
  import("../pages/public/information").then((m) => ({ default: m.About })),
);
const Legal = lazy(() =>
  import("../pages/public/information").then((m) => ({ default: m.Legal })),
);
const NotFound = lazy(() =>
  import("../pages/public/information").then((m) => ({ default: m.NotFound })),
);
const Login = lazy(() =>
  import("../pages/account/auth").then((m) => ({ default: m.Login })),
);
const Register = lazy(() =>
  import("../pages/account/auth").then((m) => ({ default: m.Register })),
);
const ForgotPassword = lazy(() =>
  import("../pages/account/auth").then((m) => ({ default: m.ForgotPassword })),
);
const ResetPassword = lazy(() =>
  import("../pages/account/auth").then((m) => ({ default: m.ResetPassword })),
);
const AccountLayout = lazy(() =>
  import("../pages/account/account").then((m) => ({
    default: m.AccountLayout,
  })),
);
const AccountOverview = lazy(() =>
  import("../pages/account/account").then((m) => ({
    default: m.AccountOverview,
  })),
);
const AccountEnquiries = lazy(() =>
  import("../pages/account/account").then((m) => ({
    default: m.AccountEnquiries,
  })),
);
const AdminLayout = lazy(() => import("../pages/admin/layout"));
const AdminOverview = lazy(() => import("../pages/admin/overview"));
const AdminUsers = lazy(() => import("../pages/admin/users"));
const AdminEnquiries = lazy(() => import("../pages/admin/enquiries"));
const AdminProducts = lazy(() => import("../pages/admin/products"));

function RouteFocus() {
  const { pathname, hash } = useLocation();
  const previousPath = useRef(pathname);
  useEffect(() => {
    const changedPath = previousPath.current !== pathname;
    previousPath.current = pathname;
    if (!hash && !changedPath) return;
    const selectorId = hash.slice(1) || "main-content";
    if (!hash) window.scrollTo(0, 0);
    let observer: MutationObserver;
    const focusTarget = () => {
      const target = document.getElementById(selectorId);
      if (!target || target.closest("[hidden]")) return false;
      if (hash) target.scrollIntoView({ block: "start" });
      if (!target.hasAttribute("tabindex"))
        target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
      return true;
    };
    const frame = window.requestAnimationFrame(() => {
      if (!focusTarget()) {
        observer = new MutationObserver(() => {
          if (focusTarget()) observer.disconnect();
        });
        observer.observe(document.body, { childList: true, subtree: true });
      }
    });
    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [pathname, hash]);
  return null;
}

export function AppRoutes() {
  return (
    <>
      <RouteFocus />
      <RouteTracking />
      <Suspense
        fallback={
          <div className="container section">
            <Loading label="Loading page…" />
          </div>
        }
      >
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<Home />} />
            <Route path="products" element={<Catalogue />} />
            <Route path="products/:slug" element={<ProductDetail />} />
            <Route path="wholesale" element={<Wholesale />} />
            <Route path="our-farm" element={<Farm />} />
            <Route path="about" element={<About />} />
            <Route path="contact" element={<Contact />} />
            <Route path="privacy" element={<Legal type="privacy" />} />
            <Route path="terms" element={<Legal type="terms" />} />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="forgot-password" element={<ForgotPassword />} />
            <Route path="reset-password" element={<ResetPassword />} />
            <Route path="auth/callback" element={<AuthCallback />} />
            <Route element={<RequireRole />}>
              <Route path="profile" element={<AccountLayout />}>
                <Route index element={<AccountOverview />} />
              </Route>
            </Route>
            <Route element={<RequireRole role="customer" />}>
              <Route path="account" element={<AccountLayout />}>
                <Route index element={<AccountOverview />} />
                <Route path="enquiries" element={<AccountEnquiries />} />
              </Route>
            </Route>
            <Route path="404" element={<NotFound />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route element={<RequireRole role="admin" />}>
            <Route path="admin" element={<AdminLayout />}>
              <Route index element={<AdminOverview />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="enquiries" element={<AdminEnquiries />} />
              <Route path="products" element={<AdminProducts />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </>
  );
}
