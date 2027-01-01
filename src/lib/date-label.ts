export function dateLabel(date: string): string {
  const complete = date.length === 4 ? date + '-01-01' : date.length === 7 ? date + '-01' : date;
  return new Intl.DateTimeFormat('id-ID', {
    year: 'numeric',
    month: date.length >= 7 ? 'long' : undefined,
    day: date.length === 10 ? 'numeric' : undefined,
    timeZone: 'UTC',
  }).format(new Date(complete + 'T00:00:00Z'));
}
