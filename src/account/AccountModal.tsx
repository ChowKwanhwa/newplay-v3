import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Mail, ShieldCheck, Sparkles, X } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { api, errorText, ApiError } from "./api";
import {
  NICK,
  PasswordLogin,
  PasswordSignup,
  inputClass as input,
  primaryClass as primary,
} from "./PasswordForms";

// Password sign-in is the default; the email-code flow (email → code → profile) stays available.
type Step = "login" | "signup" | "email" | "code" | "profile";
const EMAIL_STEPS: Step[] = ["email", "code", "profile"];

interface Props {
  open: boolean;
  onClose: () => void;
  onAuthenticated: () => void;
}

export function AccountModal({ open, onClose, onAuthenticated }: Props) {
  const { isEn, lang } = useLanguage();
  const [step, setStep] = useState<Step>("login");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [signupToken, setSignupToken] = useState("");
  const [nickname, setNickname] = useState("");
  const [nickFree, setNickFree] = useState<boolean | null>(null);
  const [adult, setAdult] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const firstInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setStep("login");
    setCode("");
    setError("");
    setDevCode(null);
    setAdult(false);
    setNickname("");
    setNickFree(null);
  }, [open]);

  useEffect(() => {
    if (open) window.setTimeout(() => firstInput.current?.focus(), 80);
  }, [open, step]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Debounced nickname availability check.
  useEffect(() => {
    const key = nickname.trim().toLowerCase();
    if (step !== "profile" || !NICK.test(key)) {
      setNickFree(null);
      return;
    }
    const t = window.setTimeout(() => {
      api
        .username(key)
        .then((r) => setNickFree(r.available))
        .catch(() => setNickFree(null));
    }, 350);
    return () => window.clearTimeout(t);
  }, [nickname, step]);

  async function run(task: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (e) {
      if (
        e instanceof ApiError &&
        e.code === "rate_limited" &&
        typeof e.detail.retryAfter === "number"
      ) {
        setCooldown(e.detail.retryAfter);
      }
      setError(errorText(e, isEn));
    } finally {
      setBusy(false);
    }
  }

  const sendCode = (e?: FormEvent) => {
    e?.preventDefault();
    void run(async () => {
      const r = await api.emailStart(email.trim(), lang);
      setDevCode(r.devCode ?? null);
      setCooldown(r.resendAfter);
      setCode("");
      setStep("code");
    });
  };

  const verify = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const r = await api.emailVerify(email.trim(), code.trim());
      if (r.needsProfile && r.signupToken) {
        setSignupToken(r.signupToken);
        setStep("profile");
      } else {
        onAuthenticated();
      }
    });
  };

  const createProfile = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      await api.profile(signupToken, nickname.trim());
      onAuthenticated();
    });
  };

  const t = isEn
    ? {
        title: {
          login: "Sign in to NewPlay",
          signup: "Create an account",
          email: "Sign in with email",
          code: "Check your inbox",
          profile: "Create your player card",
        },
        sub: {
          login: "Sign in with your nickname and password.",
          signup:
            "Pick a nickname and password. Your scores and game points are saved to this account.",
          email:
            "Enter your email. We will send a 6-digit code. New players get an account on first sign-in.",
          code: `We sent a code to ${email.trim()}. It expires in 10 minutes.`,
          profile:
            "Pick the nickname shown on leaderboards. Your email is never shown.",
        },
        emailPh: "you@example.com",
        send: "Send code",
        verify: "Sign in",
        resend: cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code",
        nick: "Nickname",
        nickHint: "3–24 lowercase letters, numbers or _",
        free: "Available",
        taken: "Taken",
        adult: "I am 18 or older and agree to the",
        privacy: "Privacy Notice",
        create: "Start playing",
        bonus: "New accounts get 10 game points.",
      }
    : {
        title: {
          login: "登录 NewPlay",
          signup: "注册账号",
          email: "邮箱验证码登录",
          code: "查收验证码",
          profile: "创建玩家名片",
        },
        sub: {
          login: "输入昵称和密码登录。",
          signup: "设置昵称和密码，成绩和游戏积分会保存在这个账号里。",
          email:
            "输入邮箱，我们会发一个 6 位验证码。第一次登录会自动创建账号。",
          code: `验证码已发送到 ${email.trim()}，10 分钟内有效。`,
          profile: "起一个会显示在排行榜上的昵称。邮箱不会对外显示。",
        },
        emailPh: "你的邮箱地址",
        send: "获取验证码",
        verify: "登录",
        resend: cooldown > 0 ? `${cooldown} 秒后可重发` : "重新发送",
        nick: "昵称",
        nickHint: "3–24 位小写字母、数字或下划线",
        free: "可以使用",
        taken: "已被占用",
        adult: "我已年满 18 周岁，并同意",
        privacy: "隐私说明",
        create: "开始游戏",
        bonus: "新账号赠送 10 游戏积分。",
      };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          data-lenis-prevent
          className="fixed inset-0 z-[130] flex items-end justify-center bg-[#020617]/70 p-0 backdrop-blur-md sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="np-account-title"
            initial={{ y: 40, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 30, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="relative w-full max-w-md overflow-hidden rounded-t-[28px] border border-white/15 bg-[#0a1640]/95 p-6 shadow-[0_30px_90px_rgba(0,0,0,0.6)] sm:rounded-[28px] sm:p-8"
          >
            <div className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-[#234bff]/40 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-28 -left-16 h-56 w-56 rounded-full bg-[#0be08b]/25 blur-3xl" />

            <div className="relative flex items-center justify-between">
              {step === "code" || step === "profile" ? (
                <button
                  type="button"
                  onClick={() => setStep("email")}
                  aria-label={isEn ? "Back" : "返回"}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/15 text-blue-100 hover:text-white"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              ) : (
                <span className="np-latin inline-flex items-center gap-1.5 rounded-full border border-[#0be08b]/40 bg-[#0be08b]/10 px-3 py-1 text-[11px] font-black tracking-[0.2em] text-[#a8f5d5]">
                  <Sparkles className="h-3 w-3 text-[#ffe44d]" /> PLAYER ID
                </span>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label={isEn ? "Close" : "关闭"}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/15 text-blue-100 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {step === "code" || step === "profile" ? (
              <div className="relative mt-5 flex gap-1.5" aria-hidden="true">
                {EMAIL_STEPS.map((s, i) => (
                  <span
                    key={s}
                    className={`h-1 flex-1 rounded-full transition-colors duration-500 ${
                      i <= EMAIL_STEPS.indexOf(step)
                        ? "bg-[#0be08b]"
                        : "bg-white/12"
                    }`}
                  />
                ))}
              </div>
            ) : (
              <div
                role="tablist"
                aria-label={isEn ? "Sign-in method" : "登录方式"}
                className="relative mt-5 grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-[#060f2d]/70 p-1"
              >
                {(
                  [
                    ["password", isEn ? "Password" : "密码登录"],
                    ["email", isEn ? "Email code" : "邮箱验证码"],
                  ] as const
                ).map(([tab, label]) => {
                  const active =
                    tab === "email" ? step === "email" : step !== "email";
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setError("");
                        setStep(tab === "email" ? "email" : "login");
                      }}
                      className={`relative cursor-pointer rounded-xl py-2.5 text-sm font-black transition-colors ${active ? "text-[#051030]" : "text-blue-100/70 hover:text-white"}`}
                    >
                      {active && (
                        <motion.span
                          layoutId="np-auth-tab"
                          className="absolute inset-0 rounded-xl bg-[#0be08b]"
                          transition={{
                            type: "spring",
                            stiffness: 420,
                            damping: 34,
                          }}
                        />
                      )}
                      <span className="relative">{label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ x: 24, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -24, opacity: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="relative mt-6"
              >
                <h2
                  id="np-account-title"
                  className="text-2xl font-black tracking-tight sm:text-3xl"
                >
                  {t.title[step]}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-blue-100/75">
                  {t.sub[step]}
                </p>

                {step === "login" && (
                  <PasswordLogin
                    busy={busy}
                    run={(task) => void run(task)}
                    onAuthenticated={onAuthenticated}
                    inputRef={firstInput}
                    onSwitch={() => {
                      setError("");
                      setStep("signup");
                    }}
                  />
                )}

                {step === "signup" && (
                  <PasswordSignup
                    busy={busy}
                    run={(task) => void run(task)}
                    onAuthenticated={onAuthenticated}
                    inputRef={firstInput}
                    onSwitch={() => {
                      setError("");
                      setStep("login");
                    }}
                  />
                )}

                {step === "email" && (
                  <form onSubmit={sendCode} className="mt-6 space-y-3">
                    <label className="relative block">
                      <span className="sr-only">Email</span>
                      <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-200/50" />
                      <input
                        ref={firstInput}
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        required
                        maxLength={254}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={t.emailPh}
                        className={input + " pl-11"}
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={busy || !email.includes("@") || cooldown > 0}
                      className={primary}
                    >
                      {cooldown > 0 ? t.resend : t.send}
                    </button>
                  </form>
                )}

                {step === "code" && (
                  <form onSubmit={verify} className="mt-6 space-y-3">
                    <input
                      ref={firstInput}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="\d{6}"
                      maxLength={6}
                      required
                      value={code}
                      onChange={(e) =>
                        setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      placeholder="000000"
                      aria-label={isEn ? "6-digit code" : "6 位验证码"}
                      className={
                        input +
                        " np-latin text-center text-3xl tracking-[0.6em]"
                      }
                    />
                    {devCode && (
                      <p className="np-latin text-center text-xs text-[#ffe44d]">
                        LOCAL DEV CODE · {devCode}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={busy || code.length !== 6}
                      className={primary}
                    >
                      {t.verify}
                    </button>
                    <button
                      type="button"
                      disabled={busy || cooldown > 0}
                      onClick={() => sendCode()}
                      className="w-full cursor-pointer py-2 text-sm font-bold text-blue-100/70 hover:text-white disabled:cursor-default disabled:opacity-50"
                    >
                      {t.resend}
                    </button>
                  </form>
                )}

                {step === "profile" && (
                  <form onSubmit={createProfile} className="mt-6 space-y-3">
                    <label className="block">
                      <span className="mb-1.5 flex items-center justify-between text-xs font-bold text-blue-100/70">
                        {t.nick}
                        {nickFree !== null && (
                          <span
                            className={
                              nickFree ? "text-[#0be08b]" : "text-[#ff7aa8]"
                            }
                          >
                            {nickFree ? t.free : t.taken}
                          </span>
                        )}
                      </span>
                      <input
                        ref={firstInput}
                        autoComplete="nickname"
                        maxLength={24}
                        required
                        value={nickname}
                        onChange={(e) =>
                          setNickname(e.target.value.replace(/\s/g, ""))
                        }
                        placeholder="plai_player"
                        className={input + " np-latin"}
                      />
                      <span className="mt-1.5 block text-xs text-blue-200/50">
                        {t.nickHint}
                      </span>
                    </label>
                    <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 text-sm text-blue-100/85">
                      <input
                        type="checkbox"
                        checked={adult}
                        onChange={(e) => setAdult(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#0be08b]"
                      />
                      <span>
                        {t.adult}{" "}
                        <a
                          href="/privacy/"
                          target="_blank"
                          rel="noopener"
                          className="font-bold text-[#59d2ff] underline underline-offset-2"
                        >
                          {t.privacy}
                        </a>
                      </span>
                    </label>
                    <p className="flex items-center gap-1.5 text-xs text-[#ffe44d]/90">
                      <ShieldCheck className="h-3.5 w-3.5" /> {t.bonus}
                    </p>
                    <button
                      type="submit"
                      disabled={
                        busy ||
                        !adult ||
                        !NICK.test(nickname.trim().toLowerCase()) ||
                        nickFree === false
                      }
                      className={primary}
                    >
                      {t.create}
                    </button>
                  </form>
                )}
              </motion.div>
            </AnimatePresence>

            <p
              role="alert"
              aria-live="polite"
              className="relative mt-3 min-h-5 text-sm font-bold text-[#ff8fb3]"
            >
              {error}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
