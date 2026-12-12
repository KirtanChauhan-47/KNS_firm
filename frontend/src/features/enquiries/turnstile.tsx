import { useEffect, useRef, useState } from "react";
import { config } from "../../config/site";
interface TurnstileApi {
  render(
    element: HTMLElement,
    options: {
      sitekey: string;
      action: string;
      size: string;
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
    },
  ): string;
  remove(id: string): void;
}
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}
let loader: Promise<void> | undefined;
function load() {
  if (window.turnstile) return Promise.resolve();
  return (loader ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src =
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    const timer = window.setTimeout(() => {
      loader = undefined;
      script.remove();
      reject(new Error("Security check timed out."));
    }, 10000);
    script.onload = () => {
      window.clearTimeout(timer);
      resolve();
    };
    script.onerror = () => {
      window.clearTimeout(timer);
      script.remove();
      loader = undefined;
      reject(new Error("Security check could not load."));
    };
    document.head.append(script);
  }));
}
export function Turnstile({
  onToken,
  revision = 0,
}: {
  onToken: (token: string) => void;
  revision?: number;
}) {
  const target = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (config.preview || !config.turnstileSiteKey) return;
    let active = true;
    let id: string | undefined;
    void load()
      .then(() => {
        if (!active || !target.current || !window.turnstile) return;
        id = window.turnstile.render(target.current, {
          sitekey: config.turnstileSiteKey,
          action: "enquiry",
          size: "compact",
          callback: (token) => {
            setFailed(false);
            onToken(token);
          },
          "expired-callback": () => onToken(""),
          "error-callback": () => {
            setFailed(true);
            onToken("");
          },
        });
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      if (id) window.turnstile?.remove(id);
    };
  }, [onToken, revision, retry]);
  if (config.preview) return null;
  if (!config.turnstileSiteKey)
    return import.meta.env.PROD ? (
      <p className="notice error" role="status">
        The enquiry security check is not configured. Please use the published
        contact details.
      </p>
    ) : null;
  return (
    <div>
      <div ref={target} />
      {failed && (
        <p className="notice error" role="status">
          Security check unavailable.{" "}
          <button
            type="button"
            onClick={() => {
              onToken("");
              setFailed(false);
              setRetry(retry + 1);
            }}
          >
            Retry security check
          </button>
        </p>
      )}
    </div>
  );
}
