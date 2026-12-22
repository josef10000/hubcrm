import { useEffect } from 'react';
import { signOut, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { idleKey, idleEvent, idleDeadline, readInterval } from '../security15';

export function useSessionGuard(user: User | null, approved: boolean) {
  useEffect(() => {
    if (!user || !approved) return;
    const uid = user.uid;
    const key = 'hub.security.login:' + uid;
    const login = user.metadata.lastSignInTime;
    let canceled = false;
    async function record(current: User) {
      if (!login) return;
      try {
        if (localStorage.getItem(key) === login) return;
        const token = await current.getIdToken();
        if (canceled || auth.currentUser?.uid !== uid) return;
        const response = await fetch('/api/system_handler?action=my-access', {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + token },
          signal: AbortSignal.timeout(12000),
        });
        if (response.ok && (await response.json()).recorded === true) localStorage.setItem(key, login);
      } catch {
        /* A missing history service never blocks sign-in. */
      }
    }
    void record(user);
    return () => {
      canceled = true;
    };
  }, [user, approved]);

  useEffect(() => {
    if (!user) return;
    const uid = user.uid;
    const stamp = 'hub.security.activity:' + uid;
    const signIn = Date.parse(user.metadata.lastSignInTime || '') || 0;
    let minutes = readInterval(uid);
    let last = 0;
    let timer = 0,
      closing = false,
      ended = false;
    const latest = () => {
      try {
        const raw = Number(localStorage.getItem(stamp));
        if (Number.isFinite(raw)) last = Math.max(last, raw, signIn);
      } catch {
        /* memory only */
      }
      return last;
    };
    function persist(now: number) {
      last = now;
      try {
        localStorage.setItem(stamp, String(now));
      } catch {
        /* memory only */
      }
    }
    function check() {
      window.clearTimeout(timer);
      if (ended || !minutes || closing || auth.currentUser?.uid !== uid) return;
      const remaining = idleDeadline(minutes, latest(), Date.now());
      if (remaining > 0) {
        timer = window.setTimeout(check, remaining);
        return;
      }
      closing = true;
      void signOut(auth).catch(() => {
        closing = false;
        if (!ended) timer = window.setTimeout(check, 3000);
      });
    }
    function touch(e: Event) {
      if (!minutes || closing || !e.isTrusted) return;
      const now = Date.now();
      if (now - last < 3000 && last <= now) return;
      if (!idleDeadline(minutes, latest(), now)) {
        check();
        return;
      }
      persist(now);
      check();
    }
    function configure() {
      minutes = readInterval(uid);
      if (minutes) persist(Date.now());
      check();
    }
    function storage(e: StorageEvent) {
      if (e.key === idleKey(uid)) {
        minutes = readInterval(uid);
        check();
      }
      if (e.key === stamp) check();
    }
    const actions = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'pointermove'];
    if (minutes && !latest()) persist(Date.now());
    check();
    for (const name of actions) window.addEventListener(name, touch, { passive: true, capture: true });
    window.addEventListener(idleEvent, configure);
    window.addEventListener('storage', storage);
    window.addEventListener('pageshow', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      ended = true;
      window.clearTimeout(timer);
      for (const name of actions) window.removeEventListener(name, touch, true);
      window.removeEventListener(idleEvent, configure);
      window.removeEventListener('storage', storage);
      window.removeEventListener('pageshow', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, [user]);
}
