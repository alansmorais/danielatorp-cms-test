/**
 * Lightweight browser adapter for static HTML websites (e.g. danielatorp.com)
 * Reads the unified Apps Script CMS JSON endpoint (?api=json) and renders:
 *   1. Upcoming dates list
 *   2. Dynamic workshop catalog cards
 *   3. Dynamic workshop detail modal/drawer for CMS-added workshops
 *
 * Usage on danielatorp.com (when ready to roll out):
 *   <script src="multi-site-adapter.js"></script>
 *   <script>
 *     DanielaCmsAdapter.init({
 *       apiUrl: 'https://script.google.com/macros/s/<YOUR_V2_DEPLOYMENT_ID>/exec?api=json',
 *       brand: 'EN',
 *       datesContainerId: 'dynamic-dates-list',
 *       catalogContainerId: 'cms-workshops-grid'
 *     });
 *   </script>
 */
(function (global) {
  async function fetchBrandWorkshops(apiUrl, brand) {
    const res = await fetch(apiUrl);
    if (!res.ok) throw new Error('CMS fetch failed: ' + res.status);
    const data = await res.json();
    const upper = String(brand || 'EN').toUpperCase();
    const dates = Array.isArray(data[upper]) ? data[upper] : [];
    const workshops = data.workshops && Array.isArray(data.workshops[upper])
      ? data.workshops[upper]
      : [];
    return { dates, workshops };
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderCatalogCards(container, workshops, onOpenDetail) {
    if (!container || !workshops.length) return;
    const html = workshops.map(function (w, idx) {
      const img = w.imageUrl
        ? `<img src="${escapeHtml(w.imageUrl)}" alt="${escapeHtml(w.title)}" style="width:100%;height:200px;object-fit:cover;display:block;">`
        : '';
      return `
        <article class="cms-workshop-card" style="border:1px solid #eee;border-radius:8px;overflow:hidden;background:#fff;display:flex;flex-direction:column;justify-content:space-between;">
          <div>
            ${img}
            <div style="padding:18px;">
              ${w.tag ? `<div style="font-size:11px;text-transform:uppercase;color:#ee5a7a;font-weight:600;margin-bottom:6px;">${escapeHtml(w.tag)}</div>` : ''}
              <h3 style="margin:0 0 8px 0;font-size:18px;">${escapeHtml(w.title)}</h3>
              ${w.date ? `<p style="margin:0 0 6px 0;font-size:13px;color:#ee5a7a;">📅 ${escapeHtml(w.date)}</p>` : ''}
              ${w.location ? `<p style="margin:0 0 8px 0;font-size:13px;color:#666;">📍 ${escapeHtml(w.location)}</p>` : ''}
              <p style="margin:0;font-size:13.5px;color:#555;line-height:1.5;">${escapeHtml(w.shortDescription || w.subtitle || '')}</p>
            </div>
          </div>
          <div style="padding:14px 18px;border-top:1px solid #f0f0f0;display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:13px;">${escapeHtml(w.price || '')}</strong>
            <button type="button" data-cms-idx="${idx}" style="border:1px solid #ee5a7a;color:#ee5a7a;background:#fff;padding:7px 14px;border-radius:4px;cursor:pointer;">Details</button>
          </div>
        </article>
      `;
    }).join('');

    container.innerHTML = html;
    container.querySelectorAll('[data-cms-idx]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const w = workshops[Number(btn.getAttribute('data-cms-idx'))];
        if (w && typeof onOpenDetail === 'function') onOpenDetail(w);
      });
    });
  }

  global.DanielaCmsAdapter = {
    fetchBrandWorkshops: fetchBrandWorkshops,
    renderCatalogCards: renderCatalogCards,
    async init(options) {
      const result = await fetchBrandWorkshops(options.apiUrl, options.brand);
      if (options.catalogContainerId) {
        const el = document.getElementById(options.catalogContainerId);
        renderCatalogCards(el, result.workshops, options.onOpenDetail);
      }
      return result;
    }
  };
})(window);
