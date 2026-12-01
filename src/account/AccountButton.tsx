import { LogIn } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { AppLink } from '../router/RouterContext';
import { useAccount } from './AccountContext';
import { avatarUrl } from './api';

export function AccountButton() {
  const { status, user, balance, openLogin } = useAccount();
  const { isEn } = useLanguage();

  if (status === 'loading') {
    return <span aria-hidden="true" className="h-9 w-9 animate-pulse rounded-xl bg-white/10 sm:h-10 sm:w-24" />;
  }

  if (status === 'guest' || !user) {
    return (
      <button
        type="button"
        onClick={openLogin}
        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#0be08b]/55 bg-[#0be08b]/12 px-2.5 text-xs font-extrabold text-[#a8f5d5] transition hover:bg-[#0be08b]/25 hover:text-white sm:h-10 sm:px-3"
      >
        <LogIn className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">{isEn ? 'Sign in' : '登录'}</span>
      </button>
    );
  }

  return (
    <AppLink
      href="/account/"
      aria-label={isEn ? `Account: ${user.nickname}` : `我的账号：${user.nickname}`}
      className="group inline-flex h-9 items-center gap-2 rounded-xl border border-white/18 bg-[#081234]/75 pl-1 pr-1 text-xs font-extrabold text-blue-50 backdrop-blur-md transition hover:border-[#ffe44d]/70 sm:h-10 sm:pr-3"
    >
      <img
        src={avatarUrl(user.avatarKey)}
        alt=""
        width={32}
        height={32}
        className="h-7 w-7 rounded-lg object-cover ring-2 ring-[#0be08b]/60 sm:h-8 sm:w-8"
      />
      <span className="hidden max-w-[7rem] truncate sm:inline">{user.nickname}</span>
      {balance !== null && (
        <span className="np-latin hidden items-center gap-1 rounded-md bg-[#ffe44d]/15 px-1.5 py-0.5 text-[11px] text-[#ffe44d] md:inline-flex">
          <img src="/play/assets/newcoin.svg" alt="" width={12} height={12} className="h-3 w-3" />
          {balance}
        </span>
      )}
    </AppLink>
  );
}
