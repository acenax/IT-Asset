// ============================================================
// js/import.js
// ============================================================
document.addEventListener('DOMContentLoaded', async () => {
  renderLayout('นำเข้า / ส่งออก Excel', 'ย้ายข้อมูลจากไฟล์ Excel เดิมเข้าสู่ระบบ');
  document.getElementById('pageBody').innerHTML = document.getElementById('pageTemplate').innerHTML;

  try {
    const [categories, statuses] = await Promise.all([Api.getCategories(), Api.getStatuses()]);
    document.getElementById('importCategory').innerHTML =
      '<option value="">- เลือกหมวดหมู่ -</option>' +
      categories.map(c => `<option value="${c.id}">${c.name_th}</option>`).join('');
    document.getElementById('importStatus').innerHTML =
      '<option value="">- เลือกสถานะ -</option>' +
      statuses.map(s => `<option value="${s.id}">${s.name_th}</option>`).join('');
  } catch (err) {
    showToast(err.message, 'error');
  }

  document.getElementById('importForm').addEventListener('submit', handleImport);
});

async function handleImport(e) {
  e.preventDefault();
  const fileInput = document.getElementById('importFile');
  const categoryId = document.getElementById('importCategory').value;
  const statusId = document.getElementById('importStatus').value;

  if (!fileInput.files.length) return showToast('กรุณาเลือกไฟล์ Excel', 'warning');

  const formData = new FormData();
  formData.append('file', fileInput.files[0]);
  formData.append('category_id', categoryId);
  formData.append('default_status_id', statusId);

  const btn = document.getElementById('btnImport');
  btn.disabled = true;
  btn.innerHTML = `<span class="spinner-border spinner-border-sm"></span> กำลังนำเข้าข้อมูล...`;
  document.getElementById('importResult').innerHTML = '';

  try {
    const res = await Api.importExcel(formData);
    showToast(res.message);

    const errorsHtml = res.errors && res.errors.length
      ? `<div class="mt-2" style="max-height:200px; overflow-y:auto">
           ${res.errors.map(e => `<div class="small text-muted">• ${e}</div>`).join('')}
         </div>` : '';

    document.getElementById('importResult').innerHTML = `
      <div class="p-3" style="background:var(--status-active-bg); border-radius:10px">
        <div class="d-flex align-items-center gap-2 fw-semibold" style="color:var(--status-active)">
          <i class="bi bi-check-circle-fill"></i> นำเข้าสำเร็จ ${res.successCount} รายการ
          ${res.skipCount ? ` · ข้าม ${res.skipCount} รายการ` : ''}
        </div>
        ${errorsHtml}
      </div>`;

    document.getElementById('importForm').reset();
  } catch (err) {
    showToast(err.message, 'error');
    document.getElementById('importResult').innerHTML = `
      <div class="p-3" style="background:var(--status-damaged-bg); border-radius:10px; color:var(--status-damaged)">
        <i class="bi bi-x-circle-fill"></i> ${err.message}
      </div>`;
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="bi bi-upload"></i> เริ่มนำเข้าข้อมูล';
  }
}
