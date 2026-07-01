// ============================================================
// js/dashboard.js
// ============================================================
document.addEventListener('DOMContentLoaded', async () => {
  renderLayout('Dashboard', 'ภาพรวมทรัพย์สิน IT ทั้งหมดในองค์กร');
  document.getElementById('pageBody').innerHTML = document.getElementById('pageTemplate').innerHTML;

  try {
    const data = await Api.getDashboardSummary();
    renderStatCards(data);
    renderStatusChart(data.byStatus);
    renderCategoryChart(data.byCategory);
    renderRecentList(data.recent);
    renderWarrantyList(data.warrantyAlerts);
  } catch (err) {
    showToast(err.message, 'error');
  }
});

function renderStatCards(data) {
  document.getElementById('statTotal').textContent = data.total.toLocaleString();
  const activeCount = (data.byStatus.find(s => s.code === 'ACTIVE') || {}).count || 0;
  const repairCount = (data.byStatus.find(s => s.code === 'REPAIR') || {}).count || 0;
  const damagedCount = (data.byStatus.find(s => s.code === 'DAMAGED') || {}).count || 0;
  document.getElementById('statActive').textContent = Number(activeCount).toLocaleString();
  document.getElementById('statIssue').textContent = (Number(repairCount) + Number(damagedCount)).toLocaleString();
  document.getElementById('statValue').textContent = formatMoney(data.total_value);
}

function renderStatusChart(byStatus) {
  const ctx = document.getElementById('statusChart');
  const labels = byStatus.map(s => s.name_th);
  const counts = byStatus.map(s => s.count);
  const colors = byStatus.map(s => s.color_hex);

  new Chart(ctx, {
    type: 'doughnut',
    data: { labels, datasets: [{ data: counts, backgroundColor: colors, borderWidth: 0 }] },
    options: {
      cutout: '68%',
      plugins: { legend: { display: false } },
    },
  });

  const legend = document.getElementById('statusLegend');
  legend.innerHTML = byStatus.map(s => `
    <div class="d-flex align-items-center justify-content-between">
      <div class="d-flex align-items-center gap-2">
        <span style="width:10px;height:10px;border-radius:50%;background:${s.color_hex};display:inline-block"></span>
        <span class="small">${s.name_th}</span>
      </div>
      <span class="fw-semibold small">${s.count}</span>
    </div>
  `).join('');
}

function renderCategoryChart(byCategory) {
  const ctx = document.getElementById('categoryChart');
  const labels = byCategory.map(c => c.name_th);
  const counts = byCategory.map(c => c.count);

  new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        data: counts,
        backgroundColor: '#0e9394',
        borderRadius: 6,
        maxBarThickness: 38,
      }],
    },
    options: {
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#eef1f4' } },
        x: { grid: { display: false } },
      },
    },
  });
}

function renderRecentList(recent) {
  const el = document.getElementById('recentList');
  if (!recent.length) {
    el.innerHTML = `<div class="empty-state py-4"><i class="bi bi-inbox"></i>ยังไม่มีรายการทรัพย์สิน</div>`;
    return;
  }
  el.innerHTML = recent.map(r => `
    <a href="assets.html?open=${r.id}" class="d-flex align-items-center justify-content-between py-2" style="border-bottom:1px solid var(--border)">
      <div class="min-w-0">
        <div class="asset-name-primary text-truncate" style="max-width:320px">${r.asset_name}</div>
        <div class="asset-name-secondary">${r.category_name} · <span class="font-mono">${r.asset_code}</span> ${r.user_name ? ' · ' + r.user_name : ''}</div>
      </div>
      <span class="status-badge ${r.badge_class}"><span class="dot"></span>${r.status_name}</span>
    </a>
  `).join('');
}

function renderWarrantyList(alerts) {
  const el = document.getElementById('warrantyList');
  if (!alerts.length) {
    el.innerHTML = `<div class="empty-state py-3"><i class="bi bi-shield-check"></i>ไม่มีรายการที่ประกันใกล้หมดอายุ</div>`;
    return;
  }
  el.innerHTML = alerts.map(a => `
    <div class="d-flex align-items-center justify-content-between p-2" style="background:var(--status-repair-bg); border-radius:8px">
      <div>
        <div class="fw-semibold small">${a.asset_name}</div>
        <div class="asset-name-secondary font-mono">${a.asset_code}</div>
      </div>
      <span class="small fw-semibold" style="color:var(--status-repair)">${formatDate(a.warranty_expire)}</span>
    </div>
  `).join('');
}
