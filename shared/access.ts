function isLegacyClientRole(value: unknown): boolean {
  return typeof value === 'string' && /^client[_ ]admin$/i.test(value.trim());
}

/** Recognizes legacy customer memberships regardless of the stored role format. */
export function isLegacyClientProfile(profile: { role?: unknown; roleId?: unknown; clientId?: unknown } | null | undefined): boolean {
  if (!profile) return false;
  if (Boolean(profile.clientId) || isLegacyClientRole(profile.roleId) || isLegacyClientRole(profile.role)) return true;

  const role = profile.role;
  if (typeof role !== 'object' || role === null) return false;
  return ('id' in role && isLegacyClientRole(role.id)) || ('name' in role && isLegacyClientRole(role.name));
}
