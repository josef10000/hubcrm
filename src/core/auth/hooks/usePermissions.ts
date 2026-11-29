import { useAuth } from '@auth/contexts/AuthContext';
import { defaultRoles, type AppPermission } from '@/constants/permissions';
import { isLegacyClientProfile } from '../../../../shared/access';

const OWNER_EMAIL = 'jfs102019@hotmail.com';
const ALL_PERMISSIONS = defaultRoles.find(role => role.id === 'ROLE_ADMIN')?.permissions ?? [];
const EMPTY_PERMISSIONS: AppPermission[] = [];
const DEFAULT_PERMISSIONS: AppPermission[] = ['VIEW_DASHBOARD'];

export function usePermissions() {
  const { user, userProfile, loading } = useAuth();
  let permissions = EMPTY_PERMISSIONS;

  const isInternal = user && userProfile?.uid === user.uid && userProfile.orgId &&
    userProfile.orgId !== 'pending' && !isLegacyClientProfile(userProfile);

  if (isInternal) {
    if (user.email === OWNER_EMAIL) {
      permissions = ALL_PERMISSIONS;
    } else if (Array.isArray(userProfile.permissions) && userProfile.permissions.length > 0) {
      permissions = userProfile.permissions as AppPermission[];
    } else {
      // AuthProvider já resolve cargos personalizados antes de liberar a rota.
      // O cargo padrão mantém compatibilidade com os perfis antigos sem cargo separado.
      const role = userProfile.role;
      const identifier = userProfile.roleId || (typeof role === 'string' ? role : role?.id);
      const defaultRole = defaultRoles.find(option => option.id === identifier || option.name === identifier);
      permissions = defaultRole?.permissions ?? DEFAULT_PERMISSIONS;
    }
  }

  const hasPermission = (permission: AppPermission) => permissions.includes(permission);
  const hasAnyPermission = (required: AppPermission[]) => required.some(hasPermission);
  const hasAllPermissions = (required: AppPermission[]) => Boolean(isInternal) && required.every(hasPermission);

  return { permissions, hasPermission, hasAnyPermission, hasAllPermissions, isLoadingPermissions: loading };
}
