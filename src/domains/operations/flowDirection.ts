export function direction(
  local: string | null,
  cloud: string | null,
  last: string | null,
) {
  if (local === cloud) return "equal";
  if (local === null || (local === last && cloud !== null)) return "pull";
  if (cloud === null || cloud === last) return "push";
  return "conflict";
}
