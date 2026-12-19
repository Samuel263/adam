import { useState } from "react";

import { supabase } from "@/integrations/supabase/client";

import Svg from "./Svg";
import { IC } from "./icons";
import { usePrefs } from "./prefs";

type Mode = "login" | "signup" | "forgot";
type Translate = ReturnType<typeof usePrefs>["t"];

const translateError = (message: string, t: Translate) =>
  /invalid login/i.test(message)
    ? t("e_invalid")
    : /already registered/i.test(message)
      ? t("e_exists")
      : /at least 6/i.test(message)
        ? t("e_min")
        : /confirm/i.test(message)
          ? t("e_confirm")
          : message;

export default function Auth() {
  const { t } = usePrefs();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const signup = mode === "signup";
  const forgot = mode === "forgot";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErr("");
    setInfo("");
    setBusy(true);

    if (forgot) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setBusy(false);
      if (error) return setErr(translateError(error.message, t));
      return setInfo(t("resetSent"));
    }

    const result = signup
      ? await supabase.auth.signUp({
          email,
          password: pass,
          options: {
            data: { name },
            emailRedirectTo: window.location.origin,
          },
        })
      : await supabase.auth.signInWithPassword({ email, password: pass });
    setBusy(false);
    if (result.error) return setErr(translateError(result.error.message, t));
    if (signup && !result.data.session) setInfo(t("created"));
  }

  const switchMode = (next: Mode) => {
    setMode(next);
    setErr("");
    setInfo("");
  };

  return (
    <main>
      <Svg h={IC.logo} />
      <h1>
        {forgot ? t("resetTitle") : signup ? t("signupTitle") : t("login")}
      </h1>
      <form className="auth" onSubmit={submit}>
        {signup && (
          <input
            placeholder={t("name")}
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
          />
        )}
        <input
          type="email"
          placeholder={t("email")}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          autoComplete="email"
        />
        {!forgot && (
          <input
            type="password"
            placeholder={t("password")}
            value={pass}
            onChange={(event) => setPass(event.target.value)}
            required
            minLength={6}
            autoComplete={signup ? "new-password" : "current-password"}
          />
        )}
        {err && <div className="err">{err}</div>}
        {info && <div className="info">{info}</div>}
        <button className="main" disabled={busy}>
          {busy
            ? t("busy")
            : forgot
              ? t("sendReset")
              : signup
                ? t("signupBtn")
                : t("loginBtn")}
        </button>
        {!signup && !forgot && (
          <button type="button" className="alt" onClick={() => switchMode("forgot")}>
            <b>{t("forgotPassword")}</b>
          </button>
        )}
        <button
          type="button"
          className="alt"
          onClick={() => switchMode(signup ? "login" : forgot ? "login" : "signup")}
        >
          {signup ? (
            <>
              {t("haveAcc")} <b>{t("login")}</b>
            </>
          ) : forgot ? (
            <b>{t("backToLogin")}</b>
          ) : (
            <>
              {t("noAcc")} <b>{t("signupLink")}</b>
            </>
          )}
        </button>
      </form>
    </main>
  );
}
