import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { useAccount } from './AccountContext';
import { api, AVATAR_KEYS, avatarUrl, errorText } from './api';

const NICK = /^[a-z0-9_]{3,24}$/;

interface Props {
  open: boolean;
  onClose: () => void;
}

/** Inline panel on the account page: rename (once a day, checked on the server) and pick a Plai avatar. */
export function ProfileEditor({ open, onClose }: Props) {
  const { isEn } = useLanguage();
  const { user, notifyProfileChanged } = useAccount();
  const [nickname, setNickname] = useState(user?.nickname ?? '');
  const [avatar, setAvatar] = useState(user?.avatarKey ?? AVATAR_KEYS[0]);
  const [free, setFree] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !user) return;
    setNickname(user.nickname);
    setAvatar(user.avatarKey);
    setError('');
    setFree(null);
  }, [open, user]);

  const key = nickname.trim().toLowerCase();
  const nameChanged = !!user && nickname.trim() !== user.nickname;
  const avatarChanged = !!user && avatar !== user.avatarKey;

  // Debounced availability check; your own current name always counts as free.
  useEffect(() => {
    if (!open || !nameChanged || !NICK.test(key) || key === user?.nickname.toLowerCase()) {
      setFree(null);
      return;
    }
    const t = window.setTimeout(() => {
      api.username(key).then((r) => setFree(r.available)).catch(() => setFree(null));
    }, 350);
    return () => window.clearTimeout(t);
  }, [key, nameChanged, open, user?.nickname]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!nameChanged && !avatarChanged) return onClose();
    setBusy(true);
    setError('');
    try {
      await api.updateProfile({
        ...(nameChanged ? { nickname: nickname.trim() } : {}),
        ...(avatarChanged ? { avatarKey: avatar } : {}),
      });
      await notifyProfileChanged();
      onClose();
    } catch (err) {
      setError(errorText(err, isEn));
    } finally {
      setBusy(false);
    }
  }

  const nameInvalid = nameChanged && !NICK.test(key);
  const canSave = !busy && (nameChanged || avatarChanged) && !nameInvalid && free !== false;

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.form
          onSubmit={save}
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden"
        >
          <div className="mt-6 rounded-[26px] border border-white/12 bg-[#081234]/80 p-5 backdrop-blur-xl sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-black">{isEn ? 'Edit profile' : '编辑资料'}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={isEn ? 'Close' : '关闭'}
                className="grid h-9 w-9 cursor-pointer place-items-center rounded-xl border border-white/15 text-blue-100 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <label className="mt-5 block text-sm font-bold text-blue-100/80" htmlFor="np-edit-nickname">
              {isEn ? 'Nickname' : '昵称'}
            </label>
            <input
              id="np-edit-nickname"
              autoComplete="nickname"
              maxLength={24}
              value={nickname}
              onChange={(e) => setNickname(e.target.value.replace(/\s/g, ''))}
              className="np-latin mt-2 w-full rounded-xl border border-white/15 bg-[#060f2d] px-4 py-3 text-lg font-black text-white outline-none focus:border-[#0be08b] sm:max-w-sm"
            />
            <p className="mt-2 min-h-5 text-xs text-blue-100/60" aria-live="polite">
              {nameInvalid
                ? isEn
                  ? 'Use 3–24 lowercase letters, numbers or underscores.'
                  : '3–24 位，只能用小写字母、数字和下划线。'
                : free === false
                  ? isEn
                    ? 'That nickname is taken.'
                    : '这个昵称已经有人用了。'
                  : free === true
                    ? isEn
                      ? 'Available.'
                      : '可以使用。'
                    : isEn
                      ? 'Shown on leaderboards. You can change it once every 24 hours.'
                      : '会显示在排行榜上，每 24 小时可以改一次。'}
            </p>

            <p className="mt-4 text-sm font-bold text-blue-100/80">{isEn ? 'Avatar' : '头像'}</p>
            <div role="radiogroup" aria-label={isEn ? 'Choose avatar' : '选择头像'} className="mt-3 grid grid-cols-5 gap-2.5 sm:grid-cols-10">
              {AVATAR_KEYS.map((k) => {
                const on = k === avatar;
                return (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={k.replace('plai-avatar-', isEn ? 'Avatar ' : '头像 ')}
                    onClick={() => setAvatar(k)}
                    className={`relative aspect-square cursor-pointer overflow-hidden rounded-2xl border-2 transition ${
                      on ? 'border-[#0be08b] shadow-[0_0_0_3px_rgba(11,224,139,0.25)]' : 'border-white/10 hover:border-white/40'
                    }`}
                  >
                    <img src={avatarUrl(k)} alt="" width={64} height={64} loading="lazy" className="h-full w-full object-cover" />
                    {on && (
                      <span className="absolute bottom-1 right-1 grid h-5 w-5 place-items-center rounded-full bg-[#0be08b] text-[#051030]">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={!canSave}
                className="cursor-pointer rounded-xl bg-[#0be08b] px-5 py-2.5 text-sm font-black text-[#051030] disabled:cursor-default disabled:opacity-50"
              >
                {busy ? (isEn ? 'Saving…' : '保存中…') : isEn ? 'Save' : '保存'}
              </button>
              <button type="button" onClick={onClose} className="cursor-pointer px-3 py-2.5 text-sm font-bold text-blue-100/70 hover:text-white">
                {isEn ? 'Cancel' : '取消'}
              </button>
              <p role="alert" className="text-sm font-bold text-[#ff8fb3]">
                {error}
              </p>
            </div>
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
