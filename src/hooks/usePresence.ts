import { useCallback, useEffect, useRef } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@auth';

type PresenceStatus = 'online' | 'away' | 'offline' | 'lunch' | 'meeting';

/** Chat availability is independent of employee attendance or working hours. */
export function usePresence(enabled = false) {
  const { userProfile } = useAuth();
  const profileRef = useRef(userProfile);
  useEffect(() => { profileRef.current = userProfile; }, [userProfile]);

  const updateStatus = useCallback(async (status: PresenceStatus, isManual = false) => {
    const profile = profileRef.current;
    if (!profile?.uid) return;
    try {
      await updateDoc(doc(db, 'profiles', profile.uid), {
        presenceStatus: status, isManualStatus: isManual, lastSeen: Date.now(),
      });
    } catch (error) {
      console.error('Error updating chat presence:', error);
    }
  }, []);

  const manualSetStatus = useCallback((status: PresenceStatus) => updateStatus(status, true), [updateStatus]);

  useEffect(() => {
    if (!enabled || !userProfile?.uid) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onActivity = () => {
      if (timer) clearTimeout(timer);
      const profile = profileRef.current;
      if (profile?.isManualStatus) return;
      if (profile?.presenceStatus !== 'online') void updateStatus('online');
      timer = setTimeout(() => {
        if (!profileRef.current?.isManualStatus) void updateStatus('away');
      }, 5 * 60 * 1000);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') onActivity();
      else if (!profileRef.current?.isManualStatus) void updateStatus('away');
    };
    const onClose = () => { void updateStatus('offline'); };
    onActivity();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pointerdown', onActivity);
    window.addEventListener('keydown', onActivity);
    window.addEventListener('beforeunload', onClose);
    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointerdown', onActivity);
      window.removeEventListener('keydown', onActivity);
      window.removeEventListener('beforeunload', onClose);
    };
  }, [enabled, userProfile?.uid, updateStatus]);

  return { updateStatus, manualSetStatus };
}
