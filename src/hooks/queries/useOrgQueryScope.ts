import { useAuth } from '@auth/contexts/AuthContext';
import { isLegacyClientProfile } from '../../../shared/access';
import type { AppPermission } from '@/constants/permissions';

export function useOrgQueryScope() {
  const { user, userProfile: profile } = useAuth();
  const internal = Boolean(user && profile?.uid === user.uid && profile.orgId !== 'pending' && !isLegacyClientProfile(profile));
  const orgId = internal ? profile?.orgId : undefined;
  const uid = internal ? user?.uid : undefined;
  const owner = internal && user?.emailVerified === true && user.email === 'jfs102019@hotmail.com';
  const can = (permission: AppPermission) => Boolean(owner || (internal && profile?.permissions?.includes(permission)));
  return { orgId, uid, can, isOwner: owner };
}
