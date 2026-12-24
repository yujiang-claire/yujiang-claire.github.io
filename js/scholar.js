(() => {
  const stats = document.getElementById('scholar-stats');
  const profile = new URL(stats.href).searchParams.get('user');
  const fields = stats.querySelectorAll('[data-stat]');
  const date = stats.querySelector('time');
  const formatter = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
  });
  const snapshot = 'assets/scholar.json';
  // A separate data branch lets the scheduled refresh work without rebuilding Pages.
  const feed = 'https://raw.githubusercontent.com/yujiang-claire/yujiang-claire.github.io/scholar-data/scholar.json';
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

  function display(data) {
    if (data?.profile !== profile || !/^\d{4}-\d{2}-\d{2}$/.test(data.asOf) ||
        !Number.isFinite(Date.parse(data.asOf)) || data.asOf < date.dateTime) return;
    const counts = Array.from(fields, field => data[field.dataset.stat]);
    if (!counts.every(n => Number.isSafeInteger(n) && n >= 0) ||
        !data.citations || Math.max(data.hIndex ** 2, data.i10Index * 10) > data.citations) return;

    fields.forEach((field, index) => {
      field.textContent = counts[index].toLocaleString('en-US');
    });
    date.dateTime = data.asOf;
    date.textContent = formatter.format(new Date(data.asOf));
    stats.hidden = false;
  }

  async function read(url) {
    try {
      const response = await fetch(url, { cache: 'no-cache', referrerPolicy: 'no-referrer' });
      if (response.ok) display(await response.json());
    } catch {
      // A missing feed or an offline browser should never clear the previous reading.
    }
  }

  async function refresh() {
    if (local || stats.hidden) await read(snapshot);
    if (!local) await read(feed);
  }
  refresh();
  setInterval(() => {
    if (!document.hidden) refresh();
  }, 15 * 60 * 1000);
})();
