/** Compare civil dates in the Hub's business timezone, including today and day 15. */
export function isComboNearRenewal(client: { comboRenewalDate?: string; isCombo?: boolean }, now = new Date()) {
  const date = client.comboRenewalDate;
  if (client.isCombo === false || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const renewal = Date.parse(date);
  if (!Number.isFinite(renewal) || new Date(renewal).toISOString().slice(0, 10) !== date) return false;
  const today = now.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
  const days = (renewal - Date.parse(today)) / 86400000;
  return days >= 0 && days <= 15;
}
