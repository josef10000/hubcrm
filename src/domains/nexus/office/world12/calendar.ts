// All routines use the São Paulo civil day, independently of the viewer's device.
const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  hourCycle: 'h23',
});
const holidays: Record<number, string> = {
  101: 'Ano-Novo',
  421: 'Tiradentes',
  501: 'Dia do Trabalho',
  709: 'Revolução Constitucionalista',
  907: 'Independência',
  1012: 'Nossa Senhora Aparecida',
  1102: 'Finados',
  1115: 'Proclamação da República',
  1120: 'Consciência Negra',
  1225: 'Natal',
};
function easter(year: number) {
  const a = year % 19,
    b = Math.floor(year / 100),
    c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  return Date.UTC(year, Math.floor(n / 31) - 1, (n % 31) + 1);
}
export function calendar(now: number) {
  const fields = Object.fromEntries(clock.formatToParts(now).map((p) => [p.type, Number(p.value)]));
  const { year, month, day, hour } = fields;
  const date = Date.UTC(year, month - 1, day);
  const offset = (date - easter(year)) / 86400000;
  const holiday =
    holidays[month * 100 + day] ?? (offset === -2 ? 'Sexta-feira Santa' : offset === 0 ? 'Páscoa' : undefined);
  const season =
    month === 12 && day === 31
      ? 'Réveillon'
      : (holiday ??
        (offset >= -50 && offset <= -46
          ? 'Carnaval'
          : month === 6
            ? 'Festa Junina'
            : month === 12
              ? 'Natal'
              : undefined));
  const off = !!holiday || [0, 6].includes(new Date(date).getUTCDay()) || season === 'Carnaval';
  const band =
    hour < 5 || hour >= 23
      ? 'night'
      : hour < 7
        ? 'dawn'
        : hour < 9
          ? 'arrival'
          : hour < 12
            ? 'morning'
            : hour < 14
              ? 'lunch'
              : hour < 18
                ? 'afternoon'
                : hour < 20
                  ? 'evening'
                  : 'late';
  const popular = {
    night: ['servers', 'observatory', 'nap', 'reception', 'garage', 'warehouse'],
    dawn: ['track', 'gym', 'cafe', 'metro', 'garden', 'warehouse'],
    arrival: ['reception', 'metro', 'cafe', 'parking', 'garage'],
    morning: ['bay', 'team-office', 'innovation', 'newsroom', 'studio', 'warehouse'],
    lunch: ['dining', 'shop', 'trucks', 'cafe', 'market', 'plaza'],
    afternoon: ['meeting', 'bay', 'atelier', 'library', 'innovation', 'cafe'],
    evening: ['gym', 'track', 'metro', 'bowling', 'dining', 'sport'],
    late: ['cinema', 'music', 'openCinema', 'game', 'arena', 'observatory'],
  }[band];
  return {
    hour,
    off,
    season,
    holiday,
    band,
    popular:
      off && hour >= 7 && hour < 18 && band !== 'lunch'
        ? ['lake', 'petpark', 'market', 'garden', 'game', 'beach', 'cinema', 'music']
        : popular,
  };
}
