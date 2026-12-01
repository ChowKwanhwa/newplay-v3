import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, type SessionUser } from './api';
import { AccountModal } from './AccountModal';
import { useRouter } from '../router/RouterContext';

type Status = 'loading' | 'guest' | 'user';
type BridgeMessage = { np: 'account'; type: 'changed' | 'closed' | 'deleted' };

interface AccountValue {
  status: Status;
  user: SessionUser | null;
  balance: number | null;
  refresh: () => Promise<void>;
  openLogin: () => void;
  logout: () => Promise<void>;
  notifyDeleted: () => void;
  /** Re-read the session after a nickname/avatar change and tell open games and tabs. */
  notifyProfileChanged: () => Promise<void>;
}

const AccountContext = createContext<AccountValue>({
  status: 'loading',
  user: null,
  balance: null,
  refresh: async () => {},
  openLogin: () => {},
  logout: async () => {},
  notifyDeleted: () => {},
  notifyProfileChanged: async () => {},
});

const CHANNEL = 'newplay-account';

/** Posts a bridge message to every same-origin game iframe on the page. */
function tellFrames(type: BridgeMessage['type']) {
  for (const frame of document.querySelectorAll<HTMLIFrameElement>('iframe[data-np-game]')) {
    frame.contentWindow?.postMessage({ np: 'account', type } satisfies BridgeMessage, window.location.origin);
  }
}

export function AccountProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<SessionUser | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const channel = useRef<BroadcastChannel | null>(null);
  const { navigate } = useRouter();

  const refresh = useCallback(async () => {
    try {
      const s = await api.session();
      if (s.authenticated && s.user) {
        setUser(s.user);
        setStatus('user');
        api.coins().then((c) => setBalance(c.balance)).catch(() => setBalance(null));
      } else {
        setUser(null);
        setBalance(null);
        setStatus('guest');
      }
    } catch {
      // Keep the previous state on network errors; a guest view is the safe default on first load.
      setStatus((prev) => (prev === 'loading' ? 'guest' : prev));
    }
  }, []);

  const broadcast = useCallback((type: BridgeMessage['type']) => {
    tellFrames(type);
    channel.current?.postMessage(type);
  }, []);

  useEffect(() => {
    void refresh();
    if (typeof BroadcastChannel === 'undefined') return;
    const bc = new BroadcastChannel(CHANNEL);
    channel.current = bc;
    bc.onmessage = (e) => {
      void refresh();
      if (e.data === 'changed' || e.data === 'deleted') tellFrames(e.data);
    };
    return () => {
      bc.close();
      channel.current = null;
    };
  }, [refresh]);

  // Game iframes ask the site to open the login / account UI.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      const m = e.data;
      if (!m || m.np !== 'account') return;
      const fromGame = [...document.querySelectorAll<HTMLIFrameElement>('iframe[data-np-game]')].some(
        (f) => f.contentWindow === e.source,
      );
      if (!fromGame) return;
      if (m.type === 'open') {
        if (m.mode === 'manage' && status === 'user') {
          tellFrames('closed');
          navigate('/account/');
          return;
        }
        setModalOpen(true);
      } else if (m.type === 'close') {
        setModalOpen(false);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [status, navigate]);

  // Points change while playing; refresh the balance when a game tab regains focus.
  useEffect(() => {
    const onFocus = () => {
      if (status === 'user') api.coins().then((c) => setBalance(c.balance)).catch(() => {});
    };
    window.addEventListener('focus', onFocus);
    const timer = window.setInterval(onFocus, 30000);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.clearInterval(timer);
    };
  }, [status]);

  const onAuthenticated = useCallback(async () => {
    setModalOpen(false);
    await refresh();
    broadcast('changed');
  }, [refresh, broadcast]);

  const onDismiss = useCallback(() => {
    setModalOpen(false);
    tellFrames('closed');
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      await refresh();
      broadcast('changed');
    }
  }, [refresh, broadcast]);

  const notifyDeleted = useCallback(() => {
    setUser(null);
    setBalance(null);
    setStatus('guest');
    broadcast('deleted');
  }, [broadcast]);

  const notifyProfileChanged = useCallback(async () => {
    await refresh();
    broadcast('changed');
  }, [refresh, broadcast]);

  const value = useMemo<AccountValue>(
    () => ({ status, user, balance, refresh, openLogin: () => setModalOpen(true), logout, notifyDeleted, notifyProfileChanged }),
    [status, user, balance, refresh, logout, notifyDeleted, notifyProfileChanged],
  );

  return (
    <AccountContext.Provider value={value}>
      {children}
      <AccountModal open={modalOpen} onClose={onDismiss} onAuthenticated={onAuthenticated} />
    </AccountContext.Provider>
  );
}

export function useAccount() {
  return useContext(AccountContext);
}
