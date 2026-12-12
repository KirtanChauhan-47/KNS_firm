import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../services/supabase";
import { keys } from "../../lib/query";
const AuthContext = createContext({ recovering: false });
export const useAuthLifecycle = () => useContext(AuthContext);
export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const [recovering, setRecovering] = useState(false);
  useEffect(() => {
    const subscription = supabase?.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      queueMicrotask(() => {
        if (event === "SIGNED_OUT") {
          void client.cancelQueries();
          client.clear();
          client.setQueryData(keys.session, null);
          setRecovering(false);
        } else if (event !== "INITIAL_SESSION") {
          void client.invalidateQueries({ queryKey: keys.session });
        }
      });
    }).data.subscription;
    const expire = () => {
      void supabase?.auth.signOut({ scope: "local" });
      client.setQueryData(keys.session, null);
      client.removeQueries({ queryKey: ["history"] });
      client.removeQueries({ queryKey: ["admin"] });
    };
    window.addEventListener("kns:session-expired", expire);
    return () => {
      subscription?.unsubscribe();
      window.removeEventListener("kns:session-expired", expire);
    };
  }, [client]);
  return (
    <AuthContext.Provider value={{ recovering }}>
      {children}
    </AuthContext.Provider>
  );
}
