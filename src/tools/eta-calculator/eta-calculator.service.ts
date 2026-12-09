import { formatDuration } from 'date-fns';

export function formatMsDuration(duration: number) {
  if (!Number.isFinite(duration) || Number.isNaN(duration) || duration < 0) {
    return '';
  }

  if (duration === 0) {
    return '0 seconds';
  }

  const flooredDuration = Math.floor(duration);
  if (flooredDuration === 0) {
    return 'less than a second';
  }

  const ms = flooredDuration % 1000;
  const totalSecs = Math.floor(flooredDuration / 1000);
  const secs = totalSecs % 60;
  const totalMins = Math.floor(totalSecs / 60);
  const mins = totalMins % 60;
  const hrs = Math.floor(totalMins / 60);

  const formatted = formatDuration({
    hours: hrs,
    minutes: mins,
    seconds: secs,
  });

  if (!formatted) {
    return `${ms} ms`;
  }

  return formatted + (ms > 0 ? ` ${ms} ms` : '');
}
