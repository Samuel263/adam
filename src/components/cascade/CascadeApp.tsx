import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";

import Auth from "./Auth";
import Home from "./Home";
import { AppSkeleton } from "./Skeleton";

export default function CascadeApp() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    void import("./logoAnim");
    void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) =>
      setSession(nextSession),
    );
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined) return <AppSkeleton />;
  return session ? (
    <Home key={session.user.id} user={session.user} />
  ) : (
    <Auth />
  );
}
