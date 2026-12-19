import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";

import Svg from "@/components/cascade/Svg";
import { IC } from "@/components/cascade/icons";
import { usePrefs } from "@/components/cascade/prefs";
import { supabase } from "@/integrations/supabase/client";

const description = "Choose a new password for your Adam account after verifying your email.";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password — Adam" },
      { name: "description", content: description },
      { property: "og:title", content: "Choose a new password — Adam" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const { t } = usePrefs();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [recovery, setRecovery] = useState(false);
  const [updated, setUpdated] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    setRecovery(hash.get("type") === "recovery");
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!recovery) return setError(t("invalidRecovery"));
    if (password.length < 6) return setError(t("e_min"));
    if (password !== confirmation) return setError(t("passwordMismatch"));
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) return setError(updateError.message);
    setUpdated(true);
  }

  return (
    <main>
      <Svg h={IC.logo} />
      <h1>{updated ? t("passwordUpdated") : t("newPasswordTitle")}</h1>
      {updated ? (
        <div className="auth">
          <div className="info">{t("passwordUpdatedInfo")}</div>
          <Link className="auth-link" to="/">
            {t("backToLogin")}
          </Link>
        </div>
      ) : (
        <form className="auth" onSubmit={submit}>
          {!recovery && <div className="info">{t("recoveryHelp")}</div>}
          <input
            type="password"
            placeholder={t("newPassword")}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            minLength={6}
            autoComplete="new-password"
          />
          <input
            type="password"
            placeholder={t("confirmPassword")}
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            required
            minLength={6}
            autoComplete="new-password"
          />
          {error && <div className="err">{error}</div>}
          <button className="main" disabled={busy || !recovery}>
            {busy ? t("busy") : t("updatePassword")}
          </button>
          <Link className="alt auth-link" to="/">
            <b>{t("backToLogin")}</b>
          </Link>
        </form>
      )}
    </main>
  );
}
