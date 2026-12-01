import { useEffect, useState, type FormEvent, type RefObject } from "react";
import {
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  TriangleAlert,
  User,
} from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { api } from "./api";

export const NICK = /^[a-z0-9_]{3,24}$/;
const pwOk = (p: string, nickKey: string) =>
  [...p].length >= 8 &&
  [...p].length <= 64 &&
  p.trim() === p &&
  p.toLowerCase() !== nickKey;

export const inputClass =
  "w-full rounded-2xl border border-white/15 bg-[#060f2d]/80 px-4 py-3.5 text-base font-bold text-white outline-none transition placeholder:text-blue-200/40 focus:border-[#0be08b] focus:shadow-[0_0_0_4px_rgba(11,224,139,0.18)]";
export const primaryClass =
  "relative w-full cursor-pointer overflow-hidden rounded-2xl bg-[#0be08b] px-5 py-3.5 text-base font-black text-[#051030] shadow-[0_10px_30px_rgba(11,224,139,0.35)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50";

function PasswordInput({
  value,
  onChange,
  autoComplete,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  autoComplete: string;
  label: string;
}) {
  const { isEn } = useLanguage();
  const [shown, setShown] = useState(false);
  return (
    <label className="relative block">
      <span className="sr-only">{label}</span>
      <KeyRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-200/50" />
      <input
        type={shown ? "text" : "password"}
        autoComplete={autoComplete}
        required
        maxLength={64}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
        className={inputClass + " np-latin pl-11 pr-12"}
      />
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        aria-label={
          shown
            ? isEn
              ? "Hide password"
              : "隐藏密码"
            : isEn
              ? "Show password"
              : "显示密码"
        }
        aria-pressed={shown}
        className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 cursor-pointer place-items-center rounded-xl text-blue-200/60 hover:text-white"
      >
        {shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </label>
  );
}

function NicknameInput({
  value,
  onChange,
  inputRef,
  autoComplete,
  status,
}: {
  value: string;
  onChange: (v: string) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  autoComplete: string;
  status?: boolean | null;
}) {
  const { isEn } = useLanguage();
  return (
    <label className="relative block">
      <span className="sr-only">{isEn ? "Nickname" : "昵称"}</span>
      <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-200/50" />
      <input
        ref={inputRef}
        autoComplete={autoComplete}
        autoCapitalize="none"
        spellCheck={false}
        maxLength={24}
        required
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\s/g, ""))}
        placeholder={isEn ? "Nickname" : "昵称"}
        className={inputClass + " np-latin pl-11 pr-24"}
      />
      {status != null && (
        <span
          className={`absolute right-4 top-1/2 -translate-y-1/2 text-xs font-black ${status ? "text-[#0be08b]" : "text-[#ff7aa8]"}`}
        >
          {status
            ? isEn
              ? "Available"
              : "可以使用"
            : isEn
              ? "Taken"
              : "已被占用"}
        </span>
      )}
    </label>
  );
}

interface FormProps {
  busy: boolean;
  run: (task: () => Promise<void>) => void;
  onAuthenticated: () => void;
  inputRef: RefObject<HTMLInputElement | null>;
  onSwitch: () => void;
}

export function PasswordLogin({
  busy,
  run,
  onAuthenticated,
  inputRef,
  onSwitch,
}: FormProps) {
  const { isEn } = useLanguage();
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      await api.passwordLogin(nickname.trim(), password);
      onAuthenticated();
    });
  };
  return (
    <form onSubmit={submit} className="mt-6 space-y-3">
      <NicknameInput
        value={nickname}
        onChange={setNickname}
        inputRef={inputRef}
        autoComplete="username"
      />
      <PasswordInput
        value={password}
        onChange={setPassword}
        autoComplete="current-password"
        label={isEn ? "Password" : "密码"}
      />
      <button
        type="submit"
        disabled={
          busy ||
          !NICK.test(nickname.trim().toLowerCase()) ||
          password.length === 0
        }
        className={primaryClass}
      >
        {isEn ? "Sign in" : "登录"}
      </button>
      <p className="pt-1 text-center text-sm text-blue-100/70">
        {isEn ? "New here? " : "还没有账号？"}
        <button
          type="button"
          onClick={onSwitch}
          className="cursor-pointer font-black text-[#59d2ff] hover:text-white"
        >
          {isEn ? "Create an account" : "注册一个"}
        </button>
      </p>
    </form>
  );
}

export function PasswordSignup({
  busy,
  run,
  onAuthenticated,
  inputRef,
  onSwitch,
}: FormProps) {
  const { isEn } = useLanguage();
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [adult, setAdult] = useState(false);
  const [free, setFree] = useState<boolean | null>(null);
  const key = nickname.trim().toLowerCase();

  useEffect(() => {
    if (!NICK.test(key)) {
      setFree(null);
      return;
    }
    const t = window.setTimeout(() => {
      api
        .username(key)
        .then((r) => setFree(r.available))
        .catch(() => setFree(null));
    }, 350);
    return () => window.clearTimeout(t);
  }, [key]);

  const nickBad = nickname.length > 0 && !NICK.test(key);
  const pwBad = password.length > 0 && !pwOk(password, key);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      await api.passwordSignup(nickname.trim(), password);
      onAuthenticated();
    });
  };

  return (
    <form onSubmit={submit} className="mt-6 space-y-3">
      <NicknameInput
        value={nickname}
        onChange={setNickname}
        inputRef={inputRef}
        autoComplete="username"
        status={free}
      />
      <p
        className={`-mt-1 px-1 text-xs ${nickBad ? "text-[#ff8fb3]" : "text-blue-200/50"}`}
      >
        {isEn
          ? "3–24 lowercase letters, numbers or _. Shown on leaderboards and used to sign in."
          : "3–24 位小写字母、数字或下划线，会显示在排行榜上，也用来登录。"}
      </p>
      <PasswordInput
        value={password}
        onChange={setPassword}
        autoComplete="new-password"
        label={isEn ? "Password" : "设置密码"}
      />
      <p
        className={`-mt-1 px-1 text-xs ${pwBad ? "text-[#ff8fb3]" : "text-blue-200/50"}`}
      >
        {isEn
          ? "At least 8 characters, different from your nickname."
          : "至少 8 位，不能和昵称相同。"}
      </p>
      <p className="flex gap-2 rounded-2xl border border-[#ffb547]/30 bg-[#ffb547]/10 p-3 text-xs leading-relaxed text-[#ffd79a]">
        <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        {isEn
          ? "This account has no email, so a forgotten password cannot be reset. Choose “Email code” if you want a recoverable account."
          : "这种账号不绑定邮箱，忘记密码后无法找回。需要可找回的账号，请改用「邮箱验证码」。"}
      </p>
      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 text-sm text-blue-100/85">
        <input
          type="checkbox"
          checked={adult}
          onChange={(e) => setAdult(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[#0be08b]"
        />
        <span>
          {isEn
            ? "I am 18 or older and agree to the"
            : "我已年满 18 周岁，并同意"}{" "}
          <a
            href="/privacy/"
            target="_blank"
            rel="noopener"
            className="font-bold text-[#59d2ff] underline underline-offset-2"
          >
            {isEn ? "Privacy Notice" : "隐私说明"}
          </a>
        </span>
      </label>
      <p className="flex items-center gap-1.5 text-xs text-[#ffe44d]/90">
        <ShieldCheck className="h-3.5 w-3.5" />{" "}
        {isEn ? "New accounts get 10 game points." : "新账号赠送 10 游戏积分。"}
      </p>
      <button
        type="submit"
        disabled={
          busy ||
          !adult ||
          !NICK.test(key) ||
          free === false ||
          !pwOk(password, key)
        }
        className={primaryClass}
      >
        {isEn ? "Create account and play" : "注册并开始游戏"}
      </button>
      <p className="pt-1 text-center text-sm text-blue-100/70">
        {isEn ? "Already have an account? " : "已有账号？"}
        <button
          type="button"
          onClick={onSwitch}
          className="cursor-pointer font-black text-[#59d2ff] hover:text-white"
        >
          {isEn ? "Sign in" : "去登录"}
        </button>
      </p>
    </form>
  );
}
