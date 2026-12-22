// SCPm is a 0-1 ratio; a value that lands exactly on 0 or 1 reads cleaner
// without trailing zeros ("1" vs "1.00"). Shared between the SCPm detail
// card and the Project Overview card, which both display this ratio.
export function formatUnitScore(value: number, decimals = 2): string {
  const rounded = Number(value.toFixed(decimals));
  return rounded === 0 || rounded === 1 ? String(rounded) : value.toFixed(decimals);
}
