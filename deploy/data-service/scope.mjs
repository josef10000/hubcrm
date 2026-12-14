export function moduleScope(args) {
  if (args.length === 0) return null;
  const [org, collection] = args;
  if (args.length !== 2 || !/^[a-zA-Z0-9_:@%-]{1,200}$/.test(org) ||
      !/^[A-Za-z][A-Za-z0-9_-]{0,159}$/.test(collection)) throw new Error('invalid organization or collection');
  return 'organizations/' + org + '/' + collection;
}
export function inScope(path, scope) {
  return typeof path === 'string' && (!scope || path.startsWith(scope + '/')) &&
    path.split('/').length % 2 === 0 && path.split('/').every(part=>part && part!=='.' && part!=='..');
}
