// The filters above the findings on /work: one severity and one kind of code.
//
// Every finding is on the page without this script, and the filters stay
// hidden. A link to one finding (#t3-013) always shows it: when a filter hides
// it, the filters go back to All.

export function initWorkFilter(doc = globalThis.document, view = globalThis.window) {
  const root = doc?.querySelector('[data-findings]');
  const form = root?.querySelector('[data-filters]');
  if (!form) return null;

  const rows = [...root.querySelectorAll('[data-severity][data-domain]')];
  const count = root.querySelector('[data-filter-count]');
  const none = root.querySelector('[data-filter-none]');
  const chosen = (name) => form.querySelector(`input[name="${name}"]:checked`)?.value ?? 'all';

  function apply() {
    const severity = chosen('severity');
    const domain = chosen('domain');
    let shown = 0;
    for (const row of rows) {
      const fits = (severity === 'all' || row.dataset.severity === severity) && (domain === 'all' || row.dataset.domain === domain);
      row.hidden = !fits;
      if (fits) shown += 1;
    }
    count.textContent = `Showing ${shown} of ${rows.length} published findings.`;
    none.hidden = shown > 0;
  }

  function showLinked() {
    const id = decodeURIComponent(view?.location.hash.slice(1) ?? '');
    const row = rows.find((entry) => entry.id === id);
    if (!row?.hidden) return;
    form.reset();
    apply();
    row.scrollIntoView();
  }

  // Before the page glides to a finding (motion.mjs), the filters let it show.
  function onLink(event) {
    const id = event.target instanceof Element ? event.target.closest('a[href^="#"]')?.getAttribute('href').slice(1) : '';
    if (!id || !rows.some((row) => row.id === id && row.hidden)) return;
    form.reset();
    apply();
  }

  form.addEventListener('change', apply);
  doc.addEventListener?.('click', onLink, { capture: true });
  form.addEventListener('submit', (event) => event.preventDefault());
  view?.addEventListener('hashchange', showLinked);
  // A browser can restore an earlier choice when the reader comes back.
  apply();
  showLinked();
  return { apply };
}

if (typeof document !== 'undefined') initWorkFilter();
