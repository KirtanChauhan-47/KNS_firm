import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { config } from "../../config/site";
import { useSession } from "../auth/session";
import {
  setTrackingPreference,
  track,
  trackingAllowed,
  trackRoute,
} from "./tracking";
export function RouteTracking() {
  const { pathname } = useLocation();
  const session = useSession();
  useEffect(() => {
    if (!session.isPending && !session.isError)
      trackRoute(pathname, session.data?.profile.role);
  }, [
    pathname,
    session.isPending,
    session.isError,
    session.data?.profile.role,
  ]);
  useEffect(() => {
    const changed = () => {
      if (!session.isPending && !session.isError)
        trackRoute(pathname, session.data?.profile.role);
    };
    window.addEventListener("kns:tracking-preference", changed);
    return () => window.removeEventListener("kns:tracking-preference", changed);
  }, [
    pathname,
    session.isPending,
    session.isError,
    session.data?.profile.role,
  ]);
  useEffect(() => {
    const click = (event: MouseEvent) => {
      const target =
        event.target instanceof Element
          ? event.target.closest('a[href^="https://wa.me/"]')
          : null;
      if (target)
        track("whatsapp_clicked", {
          surface: "navigation",
          role: session.data?.profile.role,
        });
    };
    document.addEventListener("click", click);
    return () => document.removeEventListener("click", click);
  }, [session.data?.profile.role]);
  return null;
}
export function AnalyticsPreferences() {
  const [enabled, setEnabled] = useState(trackingAllowed);
  if (!config.tracking) return null;
  return (
    <div className="notice">
      <label>
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => {
            setTrackingPreference(event.target.checked);
            setEnabled(trackingAllowed());
          }}
        />{" "}
        Allow optional website activity measurement
      </label>
      <p>
        Off by default. Uses a random identifier for this browser tab, without
        form contents. Turning this off stops future tracking. Browser privacy
        preferences take priority.
      </p>
    </div>
  );
}
