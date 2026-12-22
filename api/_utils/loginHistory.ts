type Entry = { at: number; provider: string; browser: string; platform: string };
export function loginEntry(authTime: number, signInProvider: string, ua: string): Entry {
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /Firefox|FxiOS/.test(ua)
      ? 'Firefox'
      : /Chrome|CriOS/.test(ua)
        ? 'Chrome'
        : /Safari/.test(ua)
          ? 'Safari'
          : 'Outro navegador';
  const platform = /Android/.test(ua)
    ? 'Android'
    : /iPhone|iPad/.test(ua)
      ? 'iOS'
      : /Windows/.test(ua)
        ? 'Windows'
        : /Macintosh/.test(ua)
          ? 'Mac'
          : /Linux/.test(ua)
            ? 'Linux'
            : 'Outro sistema';
  const provider =
    signInProvider === 'google.com' ? 'Google' : signInProvider === 'password' ? 'Senha' : 'Outro provedor';
  return { at: authTime * 1000, browser, platform, provider };
}
export function appendLogin(entries: Entry[], entry: Entry) {
  if (entries.some((e) => e.at === entry.at && e.provider === entry.provider)) return entries;
  return [...entries, entry].sort((a, b) => b.at - a.at).slice(0, 12);
}
