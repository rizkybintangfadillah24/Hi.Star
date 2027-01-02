// Baca data publik saat build saja. Pengunjung tidak perlu terhubung ke API.
const login = 'rizkybintangfadillah24';
const featured = ['Hi.Star', 'IMBob-project', 'Nasgor88'];
export function parseActivity(calendar, profile, repos) {
  if (profile.login !== login || !Number.isInteger(profile.public_repos) || !Array.isArray(repos))
    throw Error('Profil GitHub tidak lengkap');
  const counts = new Map();
  for (const [, id, value] of calendar.matchAll(
    /<tool-tip\b[^>]*\bfor="(contribution-day-component-[\d-]+)"[^>]*>\s*(No|[\d,]+) contributions? on /gi,
  )) {
    counts.set(id, value.toLowerCase() === 'no' ? 0 : Number(value.replaceAll(',', '')));
  }
  const days = [];
  for (const [tag] of calendar.matchAll(/<td\b[^>]+data-date="[^"]+"[^>]*>/g)) {
    const date = tag.match(/data-date="([\d-]+)"/)?.[1];
    const id = tag.match(/\bid="([^"]+)"/)?.[1];
    const count = counts.get(id);
    if (!date || !Number.isSafeInteger(count)) throw Error('Jumlah kontribusi tidak tersedia');
    days.push({ date, count });
  }
  days.sort((a, b) => a.date.localeCompare(b.date));
  // Hanya tanggal nyata, tanpa mengisi tanggal kosong akibat perubahan markup GitHub.
  if (
    days.length < 365 ||
    days.length > 371 ||
    days.some(
      ({ date }, i) =>
        !Number.isFinite(Date.parse(date)) ||
        (i && Date.parse(date) - Date.parse(days[i - 1].date) !== 86400000),
    )
  )
    throw Error('Rentang kalender GitHub tidak lengkap');
  const year = days.slice(-365);
  return {
    login,
    publicRepos: profile.public_repos,
    start: year[0].date,
    end: year.at(-1).date,
    counts: year.map((d) => d.count),
    repos: featured.flatMap((name) => {
      const match = repos.find(
        (r) => r.name === name && !r.private && !r.fork && r.owner.login === login,
      );
      return match ? [{ name, language: match.language || '' }] : [];
    }),
  };
}

export async function getActivity(backup, refresh) {
  if (!refresh || process.env.HISTAR_OFFLINE === '1') return backup;
  try {
    const signal = AbortSignal.timeout(9600);
    async function get(url, html = false) {
      const r = await fetch(url, { signal, headers: { 'User-Agent': 'Hi.Star-static-build' } });
      if (!r.ok) throw Error('GitHub HTTP ' + r.status);
      return html ? r.text() : r.json();
    }
    const api = 'https://api.github.com/users/' + login;
    const [calendar, profile, repos] = await Promise.all([
      get('https://github.com/users/' + login + '/contributions', true),
      get(api),
      get(api + '/repos?per_page=100&sort=pushed'),
    ]);
    const current = parseActivity(calendar, profile, repos);
    if (current.end < backup.end) throw Error('Data GitHub lebih lama dari salinan lokal');
    return current;
  } catch (e) {
    console.warn('Aktivitas GitHub memakai salinan tanggal ' + backup.end + ' (' + e.message + ').');
    return backup;
  }
}
