// ============================================================
// js/api.js — ตัวช่วยเรียก REST API ของ backend
// ============================================================
const API_BASE = '/api';

async function apiRequest(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' },
    ...options,
  });

  let data = null;
  try { data = await res.json(); } catch (e) { /* ไม่มี body เช่นกรณี export ไฟล์ */ }

  if (!res.ok) {
    const message = (data && data.message) || `เกิดข้อผิดพลาด (HTTP ${res.status})`;
    throw new Error(message);
  }
  return data;
}

const Api = {
  getConfig: () => apiRequest('/config'),
  getDashboardSummary: () => apiRequest('/dashboard/summary'),

  getAssets: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null));
    return apiRequest(`/assets?${qs.toString()}`);
  },
  getAsset: (id) => apiRequest(`/assets/${id}`),
  createAsset: (payload) => apiRequest('/assets', { method: 'POST', body: JSON.stringify(payload) }),
  updateAsset: (id, payload) => apiRequest(`/assets/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteAsset: (id, changedBy) => apiRequest(`/assets/${id}`, { method: 'DELETE', body: JSON.stringify({ changed_by: changedBy }) }),

  getCategories: () => apiRequest('/categories'),
  getStatuses: () => apiRequest('/statuses'),
  getDepartments: () => apiRequest('/departments'),

  importExcel: (formData) => apiRequest('/import', { method: 'POST', body: formData }),
};

// แสดง Toast แจ้งเตือนแบบง่าย (ใช้ Bootstrap Toast)
function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  if (!container) { alert(message); return; }

  const icons = { success: 'bi-check-circle-fill', error: 'bi-x-circle-fill', warning: 'bi-exclamation-triangle-fill' };
  const colors = { success: '#16a34a', error: '#dc2626', warning: '#ca8a04' };

  const toastEl = document.createElement('div');
  toastEl.className = 'toast align-items-center border-0 shadow-sm mb-2';
  toastEl.setAttribute('role', 'alert');
  toastEl.style.background = '#fff';
  toastEl.innerHTML = `
    <div class="d-flex">
      <div class="toast-body d-flex align-items-center gap-2" style="color:${colors[type] || colors.success}">
        <i class="bi ${icons[type] || icons.success}"></i>
        <span style="color:#1a2333">${message}</span>
      </div>
      <button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast"></button>
    </div>`;
  container.appendChild(toastEl);
  const toast = new bootstrap.Toast(toastEl, { delay: 3500 });
  toast.show();
  toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
}

// ฟอร์แมตวันที่เป็น dd/mm/yyyy (ค.ศ.)
function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (isNaN(d)) return '-';
  return d.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function formatMoney(num) {
  if (num == null) return '-';
  return Number(num).toLocaleString('th-TH', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}
