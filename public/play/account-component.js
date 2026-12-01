/* NewPlay v2 account bridge.
   Keeps the original window.NewPlayAccount API (open / openClaim / close / configure)
   and the newplay:account-* events, but the login UI lives in the parent site.
   Protocol (same origin only):
     game -> site   {np:'account', type:'open', mode:'login'|'manage'}
     site -> game   {np:'account', type:'changed'|'closed'|'deleted'}            */
(() => {
  'use strict';
  const AVATAR = /^plai-avatar-(00[1-9]|0[12][0-9]|030)$/;
  const avatarUrl = (key) => '/play/assets/game-avatars/' + (AVATAR.test(key) ? key : 'plai-avatar-001') + '.webp';
  const embedded = (() => {
    try { return window.parent !== window && window.parent.location.origin === location.origin; } catch { return false; }
  })();
  document.documentElement.classList.toggle('np-embedded', embedded);

  let adapter = null;
  let nav = null;
  let currentUser = null;
  let claim = null;
  let opened = false;
  let popup = null;

  const emit = (name, detail) =>
    document.dispatchEvent(detail ? new CustomEvent(name, { detail }) : new Event(name));

  function syncIdentity() {
    const pending = nav?.snapshot().phase === 'pending';
    for (const t of document.querySelectorAll('[data-account-open]')) {
      t.setAttribute('aria-busy', String(pending));
      t.setAttribute('aria-label', currentUser ? 'Game account: ' + currentUser.nickname : 'Sign in');
      const label = t.querySelector('span:not(.np-avatar)');
      if (label) label.textContent = currentUser ? currentUser.nickname : t.dataset.accountLabel || '登录';
      let icon = t.querySelector('.np-avatar');
      if (currentUser) {
        if (!icon) {
          icon = document.createElement('span');
          icon.className = 'np-avatar';
          t.prepend(icon);
        }
        icon.style.backgroundImage = 'url("' + avatarUrl(currentUser.avatarKey) + '")';
        t.classList.add('has-avatar');
      } else {
        icon?.remove();
        t.classList.remove('has-avatar');
      }
    }
  }

  async function readSession() {
    if (!adapter?.session) return null;
    if (nav) {
      const s = await nav.refresh();
      currentUser = s.phase === 'authenticated' ? s.user : null;
    } else {
      const s = await adapter.session();
      currentUser = s?.authenticated ? s.user : null;
    }
    syncIdentity();
    return currentUser;
  }

  function settleClosed() {
    if (!opened) return;
    opened = false;
    const c = claim;
    claim = null;
    c?.onCancel();
    emit('newplay:account-close');
  }

  async function onChanged() {
    const before = currentUser;
    try { await readSession(); } catch { /* keep previous view; game shows its own retry */ }
    if (currentUser && (!before || before.viewerScope !== currentUser.viewerScope)) {
      emit('newplay:account-ready', { nickname: currentUser.nickname });
      if (claim) {
        const c = claim;
        claim = null;
        opened = false;
        try { c.onAuthenticated(await adapter.session()); } catch { c.onCancel(); }
        emit('newplay:account-close');
        return;
      }
    } else if (!currentUser && before) {
      emit('newplay:account-cleared');
    }
    settleClosed();
  }

  function open(mode = 'login') {
    if (opened) return;
    opened = true;
    emit('newplay:account-open');
    const target = currentUser ? 'manage' : mode;
    if (embedded) {
      window.parent.postMessage({ np: 'account', type: 'open', mode: target }, location.origin);
      return;
    }
    popup = window.open('/account/?from=game', '_blank');
    if (!popup) settleClosed();
  }

  function openClaim(onAuthenticated, onCancel) {
    if (typeof onAuthenticated !== 'function' || typeof onCancel !== 'function') return false;
    if (opened || currentUser || claim) return false;
    claim = { onAuthenticated, onCancel };
    open('login');
    return opened;
  }

  function close() {
    if (embedded && opened) window.parent.postMessage({ np: 'account', type: 'close' }, location.origin);
    settleClosed();
  }

  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.source !== window.parent) return;
    const m = e.data;
    if (!m || m.np !== 'account') return;
    if (m.type === 'changed') void onChanged();
    else if (m.type === 'closed') settleClosed();
    else if (m.type === 'deleted') {
      currentUser = null;
      syncIdentity();
      emit('newplay:account-deleted');
      settleClosed();
    }
  });

  // Standalone page: the login happens in another tab; re-check when we get focus back.
  window.addEventListener('focus', () => {
    if (!embedded && opened) void onChanged();
  });
  window.addEventListener('newplay:peer-logout', () => {
    currentUser = null;
    syncIdentity();
    emit('newplay:account-cleared');
  });

  document.addEventListener('click', (e) => {
    const t = e.target instanceof Element ? e.target.closest('[data-account-open]') : null;
    if (!t) return;
    e.preventDefault();
    open(t.dataset.accountMode || 'login');
  });

  // When the parent focuses the iframe, hand focus to the game's own input surface so
  // keyboard controls work without an extra click (2048 listens only inside .play-area).
  if (embedded) {
    const focusGame = () => {
      const active = document.activeElement;
      if (active && active !== document.body && active !== document.documentElement) return;
      const target = document.querySelector('#board[tabindex], #jump-canvas, canvas[tabindex], .play-area [tabindex="0"]');
      target?.focus({ preventScroll: true });
    };
    window.addEventListener('focus', focusGame);
    window.addEventListener('message', (e) => {
      if (e.origin === location.origin && e.source === window.parent && e.data?.np === 'focus') focusGame();
    });
  }

  // Links that leave the game should navigate the whole site, not the iframe.
  if (embedded) {
    document.addEventListener('click', (e) => {
      const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
      if (!a || a.target) return;
      const url = new URL(a.href, location.href);
      if (url.origin === location.origin && !url.pathname.startsWith('/play/')) a.target = '_top';
    }, true);
  }

  window.NewPlayAccount = Object.freeze({
    open,
    openClaim,
    close,
    configure(value) {
      adapter = value;
      if (!adapter?.session) return;
      if (window.NewPlayNavigationVisual) {
        nav = window.NewPlayNavigationVisual.controller({
          session: () => adapter.session(),
          onChange(s) {
            currentUser = s.phase === 'authenticated' ? s.user : null;
            syncIdentity();
          },
        });
        void nav.refresh();
      } else {
        adapter.session().then((s) => {
          currentUser = s?.authenticated ? s.user : null;
          syncIdentity();
        }).catch(() => {});
      }
    },
  });
})();
