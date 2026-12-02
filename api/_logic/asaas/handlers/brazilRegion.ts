const BRAZIL_STATE_CENTROIDS: Record<string, { name: string; lat: number; lon: number }> = {
  AC: { name: 'Brasil · AC', lat: -9.02, lon: -70.81 },
  AL: { name: 'Brasil · AL', lat: -9.57, lon: -36.78 },
  AP: { name: 'Brasil · AP', lat: 1.41, lon: -51.77 },
  AM: { name: 'Brasil · AM', lat: -3.47, lon: -65.10 },
  BA: { name: 'Brasil · BA', lat: -12.57, lon: -41.70 },
  CE: { name: 'Brasil · CE', lat: -5.20, lon: -39.53 },
  DF: { name: 'Brasil · DF', lat: -15.79, lon: -47.88 },
  ES: { name: 'Brasil · ES', lat: -19.19, lon: -40.34 },
  GO: { name: 'Brasil · GO', lat: -15.83, lon: -49.84 },
  MA: { name: 'Brasil · MA', lat: -5.42, lon: -45.44 },
  MT: { name: 'Brasil · MT', lat: -12.64, lon: -55.42 },
  MS: { name: 'Brasil · MS', lat: -20.51, lon: -54.54 },
  MG: { name: 'Brasil · MG', lat: -18.51, lon: -44.55 },
  PA: { name: 'Brasil · PA', lat: -3.79, lon: -52.48 },
  PB: { name: 'Brasil · PB', lat: -7.24, lon: -36.78 },
  PR: { name: 'Brasil · PR', lat: -24.89, lon: -51.55 },
  PE: { name: 'Brasil · PE', lat: -8.38, lon: -37.86 },
  PI: { name: 'Brasil · PI', lat: -7.72, lon: -42.73 },
  RJ: { name: 'Brasil · RJ', lat: -22.25, lon: -42.66 },
  RN: { name: 'Brasil · RN', lat: -5.81, lon: -36.59 },
  RS: { name: 'Brasil · RS', lat: -30.00, lon: -53.20 },
  RO: { name: 'Brasil · RO', lat: -10.83, lon: -63.34 },
  RR: { name: 'Brasil · RR', lat: 2.05, lon: -61.40 },
  SC: { name: 'Brasil · SC', lat: -27.33, lon: -50.44 },
  SP: { name: 'Brasil · SP', lat: -22.19, lon: -48.79 },
  SE: { name: 'Brasil · SE', lat: -10.57, lon: -37.45 },
  TO: { name: 'Brasil · TO', lat: -10.25, lon: -48.25 },
};

const STATE_NAMES: Record<string, string> = {
  acre: 'AC', alagoas: 'AL', amapá: 'AP', amapa: 'AP', amazonas: 'AM', bahia: 'BA', ceará: 'CE', ceara: 'CE',
  'distrito federal': 'DF', 'espírito santo': 'ES', 'espirito santo': 'ES', goiás: 'GO', goias: 'GO', maranhão: 'MA', maranhao: 'MA',
  'mato grosso': 'MT', 'mato grosso do sul': 'MS', 'minas gerais': 'MG', pará: 'PA', para: 'PA', paraíba: 'PB', paraiba: 'PB',
  paraná: 'PR', parana: 'PR', pernambuco: 'PE', piauí: 'PI', piaui: 'PI', 'rio de janeiro': 'RJ', 'rio grande do norte': 'RN',
  'rio grande do sul': 'RS', rondônia: 'RO', rondonia: 'RO', roraima: 'RR', 'santa catarina': 'SC', 'são paulo': 'SP', 'sao paulo': 'SP',
  sergipe: 'SE', tocantins: 'TO',
};

export function getBrazilStateRegion(value: unknown) {
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim().toLocaleLowerCase('pt-BR');
  const code = normalized.length === 2 ? normalized.toUpperCase() : STATE_NAMES[normalized];
  if (!code) return undefined;
  return BRAZIL_STATE_CENTROIDS[code];
}
