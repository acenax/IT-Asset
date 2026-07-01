// ============================================================
// js/layout.js — สร้าง Sidebar และ Topbar ที่ใช้ร่วมกันทุกหน้า
// ============================================================
const NAV_ITEMS = [
  { section: 'ภาพรวม', items: [
    { href: 'index.html', icon: 'bi-grid-1x2-fill', label: 'Dashboard' },
  ]},
  { section: 'จัดการทรัพย์สิน', items: [
    { href: 'assets.html', icon: 'bi-hdd-stack-fill', label: 'รายการทรัพย์สิน' },
    { href: 'import.html', icon: 'bi-file-earmark-arrow-up-fill', label: 'นำเข้า / ส่งออก Excel' },
  ]},
];

function renderLayout(pageTitle, pageSub) {
  const current = location.pathname.split('/').pop() || 'index.html';

  const navHtml = NAV_ITEMS.map(group => `
    <div class="nav-section-label">${group.section}</div>
    ${group.items.map(item => `
      <a class="nav-link ${item.href === current ? 'active' : ''}" href="${item.href}">
        <i class="bi ${item.icon}"></i> ${item.label}
      </a>
    `).join('')}
  `).join('');

  document.getElementById('layoutRoot').insertAdjacentHTML('afterbegin', `
    <div class="sidebar-overlay" id="sidebarOverlay"></div>
    <aside class="sidebar" id="sidebar">
      <div class="sidebar-brand">
        <div class="logo-mark">IT</div>
        <div class="brand-text">
          <strong id="companyNameSidebar">ระบบจัดการทรัพย์สิน IT</strong>
          <span>IT Asset Management</span>
        </div>
      </div>
      <nav class="sidebar-nav">${navHtml}</nav>
      <div class="sidebar-footer">© ${new Date().getFullYear()} · IT Asset Management System</div>
    </aside>

    <div class="main-content">
      <header class="topbar">
        <div class="d-flex align-items-center gap-2">
          <button class="sidebar-toggle-btn" id="sidebarToggleBtn"><i class="bi bi-list"></i></button>
          <div>
            <h1>${pageTitle}</h1>
            ${pageSub ? `<div class="topbar-sub">${pageSub}</div>` : ''}
          </div>
        </div>
        <div class="d-flex align-items-center gap-2">
          <span class="text-muted small d-none d-md-inline" id="topbarDate"></span>
        </div>
      </header>
      <div class="page-body" id="pageBody"></div>
    </div>
  `);

  document.getElementById('topbarDate').textContent = new Date().toLocaleDateString('th-TH', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  document.getElementById('sidebarToggleBtn').addEventListener('click', () => {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('show');
  });
  overlay.addEventListener('click', () => {
    sidebar.classList.remove('open');
    overlay.classList.remove('show');
  });

  // ดึงชื่อบริษัทจาก config มาแสดงบน sidebar
  Api.getConfig().then(cfg => {
    if (cfg.companyName) document.getElementById('companyNameSidebar').textContent = cfg.companyName;
  }).catch(() => {});
}
