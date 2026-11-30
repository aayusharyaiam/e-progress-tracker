export function pageScrollPercent(scrollTop: number, scrollHeight: number, viewportHeight: number): number | null {
  const available = scrollHeight - viewportHeight;
  if (available <= 1) return null;
  return Math.round(Math.min(1, Math.max(0, scrollTop / available)) * 100);
}
