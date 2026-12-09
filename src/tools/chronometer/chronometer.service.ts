export function formatMs(msTotal: number) {
  const safeMsTotal = Number.isFinite(msTotal) ? Math.max(0, Math.floor(msTotal)) : 0;
  const ms = safeMsTotal % 1000;
  const secs = ((safeMsTotal - ms) / 1000) % 60;
  const mins = (((safeMsTotal - ms) / 1000 - secs) / 60) % 60;
  const hrs = (((safeMsTotal - ms) / 1000 - secs) / 60 - mins) / 60;
  const hrsString = hrs > 0 ? `${hrs.toString().padStart(2, '0')}:` : '';

  return `${hrsString}${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms
    .toString()
    .padStart(3, '0')}`;
}
