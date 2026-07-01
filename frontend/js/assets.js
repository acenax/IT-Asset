// ============================================================
// js/assets.js
// ============================================================
let categories = [];
let statuses = [];
let departments = [];
let currentPage = 1;
let currentFilters = {};
let assetModal, detailModal, deleteModal;
let pendingDeleteId = null;

document.addEventListener('DOMContentLoaded', async () => {
  renderLayout('รายการทรัพย์สิน', 'จัดการทรัพย์สิน IT ทั้งหมดในองค์กร');
  document.getElementById('pageBody').innerHTML = document.getElementById('pageTemplate').innerHTML;

  assetModal = new bootstrap.Modal(document.getElementById('assetModal'));
  detailModal = new bootstrap.Modal(document.getElementById('detailModal'));
  deleteModal = new bootstrap.Modal(document.getElementById('deleteModal'));

  await loadLookups();
  bindEvents();
  await loadAssets();

  // ถ้ามาจาก Dashboard พร้อม ?open=ID ให้เปิดรายละเอียดทันที
  const openId = new URLSearchParams(location.search).get('open');
  if (openId) openDetail(openId);
});

async function loadLookups() {
  try {
    [categories, statuses, departments] = await Promise.all([
      Api.getCategories(), Api.getStatuses(), Api.getDepartments(),
    ]);

    const catOptions = categories.map(c => `<option value="${c.id}">${c.name_th}</option>`).join('');
    document.getElementById('fCategory').insertAdjacentHTML('beforeend', catOptions);
    document.getElementById('fFormCategory').innerHTML = catOptions;

    const statusOptions = statuses.map(s => `<option value="${s.id}">${s.name_th}</option>`).join('');
    document.getElementById('fStatus').insertAdjacentHTML('beforeend', statusOptions);
    document.getElementById('fFormStatus').innerHTML = statusOptions;

    document.getElementById('fDepartment').insertAdjacentHTML('beforeend',
      departments.map(d => `<option value="${d.id}">${d.name_th}</option>`).join(''));
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function bindEvents() {
  document.getElementById('btnAdd').addEventListener('click', () => openForm());
  document.getElementById('assetForm').addEventListener('submit', handleSubmitAsset);

  let searchTimer;
  document.getElementById('fSearch').addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { currentPage = 1; loadAssets(); }, 350);
  });
  document.getElementById('fCategory').addEventListener('change', () => { currentPage = 1; loadAssets(); });
  document.getElementById('fStatus').addEventListener('change', () => { currentPage = 1; loadAssets(); });

  document.getElementById('btnConfirmDelete').addEventListener('click', handleConfirmDelete);
}

async function loadAssets() {
  const tbody = document.getElementById('assetTableBody');
  tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-4">กำลังโหลดข้อมูล...</td></tr>`;

  currentFilters = {
    search: document.getElementById('fSearch').value.trim(),
    category_id: document.getElementById('fCategory').value,
    status_id: document.getElementById('fStatus').value,
    page: currentPage,
    limit: 15,
  };

  try {
    const res = await Api.getAssets(currentFilters);
    renderTable(res.data);
    renderPagination(res);
  } catch (err) {
    showToast(err.message, 'error');
    tbody.innerHTML = `<tr><td colspan="8" class="text-center text-danger py-4">โหลดข้อมูลไม่สำเร็จ</td></tr>`;
  }
}

// ตรวจจับคำใน Remark เพื่อแสดง flag สี (สอดคล้องกับข้อมูลเดิมใน Excel เช่น "ขายแล้ว", "บริจาค")
function renderRemark(remark) {
  if (!remark) return '<span class="text-muted small">-</span>';
  const soldWords = ['ขายแล้ว', 'บริจาค'];
  const isFlag = soldWords.some(w => remark.includes(w));
  const cls = isFlag ? 'sold' : 'note';
  return `<span class="remark-flag ${cls}">${remark}</span>`;
}

function renderTable(rows) {
  const tbody = document.getElementById('assetTableBody');
  const emptyEl = document.getElementById('tableEmptyState');

  if (!rows.length) {
    tbody.innerHTML = '';
    emptyEl.innerHTML = `<div class="empty-state"><i class="bi bi-inbox"></i>ไม่พบทรัพย์สินที่ตรงกับเงื่อนไขการค้นหา</div>`;
    return;
  }
  emptyEl.innerHTML = '';

  tbody.innerHTML = rows.map(a => `
    <tr style="cursor:pointer" onclick="openDetail(${a.id})">
      <td><span class="asset-code-chip">${a.asset_code}</span></td>
      <td>
        <div class="d-flex align-items-center gap-2">
          <span class="category-icon"><i class="bi ${a.category_icon}"></i></span>
          <div class="min-w-0">
            <div class="asset-name-primary text-truncate" style="max-width:260px">${a.asset_name}</div>
            <div class="asset-name-secondary">${a.category_name}</div>
          </div>
        </div>
      </td>
      <td><span class="status-badge ${a.badge_class}"><span class="dot"></span>${a.status_name}</span></td>
      <td>${a.user_name || '<span class="text-muted small">-</span>'}</td>
      <td class="small">${formatDate(a.purchase_date)}</td>
      <td class="small">${formatDate(a.usage_date)}</td>
      <td>${renderRemark(a.remark)}</td>
      <td onclick="event.stopPropagation()">
        <div class="d-flex gap-1">
          <button class="btn btn-outline-secondary btn-icon-sm" onclick="openForm(${a.id})" title="แก้ไข"><i class="bi bi-pencil"></i></button>
          <button class="btn btn-outline-danger btn-icon-sm" onclick="openDeleteConfirm(${a.id}, '${(a.asset_name || '').replace(/'/g, "\\'")}')" title="ลบ"><i class="bi bi-trash"></i></button>
        </div>
      </td>
    </tr>
  `).join('');
}

function renderPagination(res) {
  document.getElementById('paginationInfo').textContent =
    `แสดง ${res.data.length} จาก ${res.total} รายการ (หน้า ${res.page}/${res.total_pages || 1})`;

  const btnWrap = document.getElementById('paginationButtons');
  const prevDisabled = res.page <= 1 ? 'disabled' : '';
  const nextDisabled = res.page >= res.total_pages ? 'disabled' : '';
  btnWrap.innerHTML = `
    <button class="btn btn-outline-secondary btn-sm" ${prevDisabled} onclick="changePage(${res.page - 1})"><i class="bi bi-chevron-left"></i></button>
    <button class="btn btn-outline-secondary btn-sm" ${nextDisabled} onclick="changePage(${res.page + 1})"><i class="bi bi-chevron-right"></i></button>
  `;
}

function changePage(p) {
  currentPage = p;
  loadAssets();
}

// ============================================================
// เพิ่ม / แก้ไข
// ============================================================
function openForm(id = null) {
  document.getElementById('assetForm').reset();
  document.getElementById('fId').value = '';
  document.getElementById('assetModalTitle').textContent = id ? 'แก้ไขข้อมูลทรัพย์สิน' : 'เพิ่มทรัพย์สินใหม่';

  if (id) {
    Api.getAsset(id).then(a => {
      document.getElementById('fId').value = a.id;
      document.getElementById('fAssetCode').value = a.asset_code || '';
      document.getElementById('fAssetName').value = a.asset_name || '';
      document.getElementById('fFormCategory').value = a.category_id || '';
      document.getElementById('fFormStatus').value = a.status_id || '';
      document.getElementById('fBrand').value = a.brand || '';
      document.getElementById('fModel').value = a.model || '';
      document.getElementById('fSerial').value = a.serial_number || '';
      document.getElementById('fPurchaseDate').value = a.purchase_date || '';
      document.getElementById('fUsageDate').value = a.usage_date || '';
      document.getElementById('fPrice').value = a.purchase_price || '';
      document.getElementById('fVendor').value = a.vendor || '';
      document.getElementById('fWarranty').value = a.warranty_expire || '';
      document.getElementById('fUserName').value = a.user_name || '';
      document.getElementById('fDepartment').value = a.department_id || '';
      document.getElementById('fLocation').value = a.location || '';
      document.getElementById('fLicenseKey').value = a.license_key || '';
      document.getElementById('fLicenseExpire').value = a.license_expire || '';
      document.getElementById('fRemark').value = a.remark || '';
      assetModal.show();
    }).catch(err => showToast(err.message, 'error'));
  } else {
    assetModal.show();
  }
}

async function handleSubmitAsset(e) {
  e.preventDefault();
  const id = document.getElementById('fId').value;
  const payload = {
    asset_code: document.getElementById('fAssetCode').value.trim(),
    asset_name: document.getElementById('fAssetName').value.trim(),
    category_id: document.getElementById('fFormCategory').value,
    status_id: document.getElementById('fFormStatus').value,
    brand: document.getElementById('fBrand').value.trim(),
    model: document.getElementById('fModel').value.trim(),
    serial_number: document.getElementById('fSerial').value.trim(),
    purchase_date: document.getElementById('fPurchaseDate').value || null,
    usage_date: document.getElementById('fUsageDate').value || null,
    purchase_price: document.getElementById('fPrice').value || 0,
    vendor: document.getElementById('fVendor').value.trim(),
    warranty_expire: document.getElementById('fWarranty').value || null,
    user_name: document.getElementById('fUserName').value.trim(),
    department_id: document.getElementById('fDepartment').value || null,
    location: document.getElementById('fLocation').value.trim(),
    license_key: document.getElementById('fLicenseKey').value.trim(),
    license_expire: document.getElementById('fLicenseExpire').value || null,
    remark: document.getElementById('fRemark').value.trim(),
  };

  const btn = document.getElementById('btnSaveAsset');
  btn.disabled = true;
  btn.innerHTML = `<span class="spinner-border spinner-border-sm"></span> กำลังบันทึก...`;

  try {
    if (id) {
      await Api.updateAsset(id, payload);
      showToast('แก้ไขข้อมูลทรัพย์สินสำเร็จ');
    } else {
      await Api.createAsset(payload);
      showToast('เพิ่มทรัพย์สินสำเร็จ');
    }
    assetModal.hide();
    loadAssets();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = 'บันทึกข้อมูล';
  }
}

// ============================================================
// รายละเอียด / ประวัติ
// ============================================================
async function openDetail(id) {
  try {
    const a = await Api.getAsset(id);
    const statusInfo = statuses.find(s => s.id === a.status_id) || {};

    const historyHtml = a.history.length ? a.history.map(h => `
      <div class="d-flex gap-2 py-2" style="border-bottom:1px solid var(--border)">
        <i class="bi bi-clock-history text-muted mt-1"></i>
        <div>
          <div class="small">${h.new_value || h.action_type}</div>
          <div class="text-muted" style="font-size:11.5px">${new Date(h.changed_at).toLocaleString('th-TH')} · โดย ${h.changed_by}</div>
        </div>
      </div>
    `).join('') : '<div class="text-muted small py-2">ยังไม่มีประวัติ</div>';

    document.getElementById('detailModalBody').innerHTML = `
      <div class="d-flex justify-content-between align-items-start mb-3">
        <div>
          <div class="asset-code-chip mb-2">${a.asset_code}</div>
          <h5 class="fw-bold mb-0">${a.asset_name}</h5>
          <div class="text-muted small">${a.category_name}${a.brand ? ' · ' + a.brand : ''}${a.model ? ' ' + a.model : ''}</div>
        </div>
        <span class="status-badge ${a.badge_class}"><span class="dot"></span>${a.status_name}</span>
      </div>

      <div class="row g-3 mb-3">
        <div class="col-6 col-md-4"><div class="text-muted small">Serial Number</div><div class="fw-semibold small font-mono">${a.serial_number || '-'}</div></div>
        <div class="col-6 col-md-4"><div class="text-muted small">วันที่ซื้อ</div><div class="fw-semibold small">${formatDate(a.purchase_date)}</div></div>
        <div class="col-6 col-md-4"><div class="text-muted small">วันที่ใช้งาน</div><div class="fw-semibold small">${formatDate(a.usage_date)}</div></div>
        <div class="col-6 col-md-4"><div class="text-muted small">ราคาซื้อ</div><div class="fw-semibold small">${formatMoney(a.purchase_price)} บาท</div></div>
        <div class="col-6 col-md-4"><div class="text-muted small">วันหมดประกัน</div><div class="fw-semibold small">${formatDate(a.warranty_expire)}</div></div>
        <div class="col-6 col-md-4"><div class="text-muted small">ผู้ขาย</div><div class="fw-semibold small">${a.vendor || '-'}</div></div>
        <div class="col-6 col-md-4"><div class="text-muted small">User</div><div class="fw-semibold small">${a.user_name || '-'}</div></div>
        <div class="col-6 col-md-4"><div class="text-muted small">แผนก</div><div class="fw-semibold small">${a.department_name || '-'}</div></div>
        <div class="col-6 col-md-4"><div class="text-muted small">สถานที่</div><div class="fw-semibold small">${a.location || '-'}</div></div>
      </div>

      ${a.remark ? `<div class="mb-3"><div class="text-muted small mb-1">Remark</div>${renderRemark(a.remark)}</div>` : ''}

      <div class="section-label">ประวัติการเปลี่ยนแปลง</div>
      <div>${historyHtml}</div>
    `;
    detailModal.show();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ============================================================
// ลบ
// ============================================================
function openDeleteConfirm(id, name) {
  pendingDeleteId = id;
  document.getElementById('deleteAssetName').textContent = name;
  deleteModal.show();
}

async function handleConfirmDelete() {
  if (!pendingDeleteId) return;
  try {
    await Api.deleteAsset(pendingDeleteId);
    showToast('ลบทรัพย์สินสำเร็จ');
    deleteModal.hide();
    loadAssets();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    pendingDeleteId = null;
  }
}
