import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../services/supabase";
import { keys, clearPrivateQueries } from "../../lib/query";
import type { Session } from "../../types/domain";
const AuthContext = createContext({
  recovering: false,
  expired: false,
  signedOut: false,
});
export const useAuthLifecycle = () => useContext(AuthContext);
export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const [recovering, setRecovering] = useState(false);
  const [expired, setExpired] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  useEffect(() => {
    let previousUser: string | undefined;
    let previousProfile = "";
    const unsubscribeCache = client.getQueryCache().subscribe((event) => {
      if (
        event.type !== "updated" ||
        event.query.queryKey[0] !== "session" ||
        event.query.state.status !== "success"
      )
        return;
      const profile = (event.query.state.data as Session | null)?.profile;
      const next = profile ? profile.id + ":" + profile.role : "";
      if (previousProfile && next !== previousProfile)
        void clearPrivateQueries(client);
      previousProfile = next;
    });
    const subscription = supabase?.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      const changedUser =
        previousUser !== undefined && previousUser !== session?.user.id;
      previousUser = session?.user.id;
      queueMicrotask(() => {
        void (async () => {
          if (event === "SIGNED_OUT") {
            await client.cancelQueries({ queryKey: keys.session });
            await clearPrivateQueries(client);
            client.setQueryData(keys.session, null);
            setRecovering(false);
          } else if (event !== "INITIAL_SESSION") {
            if (event === "SIGNED_IN") {
              setExpired(false);
              setSignedOut(false);
            }
            if (changedUser) {
              await clearPrivateQueries(client);
              await client.resetQueries({ queryKey: keys.session });
            } else await client.invalidateQueries({ queryKey: keys.session });
          }
        })();
      });
    }).data.subscription;
    const expire = () => {
      setExpired(true);
      setSignedOut(false);
      void supabase?.auth.signOut({ scope: "local" });
      client.setQueryData(keys.session, null);
      void clearPrivateQueries(client);
    };
    window.addEventListener("kns:session-expired", expire);
    const confirmedLogout = () => {
      setSignedOut(true);
      setExpired(false);
    };
    window.addEventListener("kns:signed-out", confirmedLogout);
    return () => {
      subscription?.unsubscribe();
      unsubscribeCache();
      window.removeEventListener("kns:session-expired", expire);
      window.removeEventListener("kns:signed-out", confirmedLogout);
    };
  }, [client]);
  return (
    <AuthContext.Provider value={{ recovering, expired, signedOut }}>
      {children}
    </AuthContext.Provider>
  );
}
