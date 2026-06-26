// ── STATE ──
let anggota = JSON.parse(localStorage.getItem('pramuka_anggota') || '[]');
let settings = JSON.parse(localStorage.getItem('pramuka_settings') || '{}');
let modalCurrentId = null;

// ── INIT ──
document.addEventListener('DOMContentLoaded', () => {
  setCurrentDate();
  initNav();
  initForm();
  initSearch();
  loadSettings();
  renderAll();
});

function setCurrentDate() {
  const el = document.getElementById('currentDate');
  if (el) {
    const now = new Date();
    el.textContent = now.toLocaleDateString('id-ID', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
  }
  const td = document.getElementById('tanggalDaftar');
  if (td) td.value = new Date().toISOString().split('T')[0];
}

function generateNTA() {
  const year = new Date().getFullYear();
  const existing = anggota.map(a => a.nta).filter(n => n && n.startsWith(`PRK-${year}-`));
  const maxSeq = existing.reduce((max, n) => {
    const seq = parseInt(n.split('-')[2] || '0', 10);
    return seq > max ? seq : max;
  }, 0);
  const next = String(maxSeq + 1).padStart(4, '0');
  return `PRK-${year}-${next}`;
}

// ── NAVIGATION ──
function initNav() {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      const page = item.dataset.page;
      navigate(page);
      // tutup sidebar di mobile
      document.getElementById('sidebar').classList.remove('open');
    });
  });

  document.getElementById('menuToggle').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });
}

function navigate(page) {
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

  const nav = document.querySelector(`[data-page="${page}"]`);
  const pg  = document.getElementById(`page-${page}`);
  if (nav) nav.classList.add('active');
  if (pg)  pg.classList.add('active');

  const titles = {
    dashboard: 'Dashboard',
    registrasi: 'Registrasi Anggota',
    'data-anggota': 'Data Anggota',
    laporan: 'Laporan & Statistik',
    pengaturan: 'Pengaturan',
  };
  document.getElementById('pageTitle').textContent = titles[page] || page;

  if (page === 'data-anggota') renderTable();
  if (page === 'laporan') renderLaporan();
  if (page === 'dashboard') renderDashboard();
}

// ── FORM REGISTRASI ──
function initForm() {
  document.getElementById('registrasiForm').addEventListener('submit', e => {
    e.preventDefault();
    simpanAnggota();
  });
  document.getElementById('btnReset').addEventListener('click', () => {
    document.getElementById('registrasiForm').reset();
    document.getElementById('tanggalDaftar').value = new Date().toISOString().split('T')[0];
    document.getElementById('nta').value = generateNTA();
    showToast('Formulir direset', 'success');
  });
  document.getElementById('btnRegenNTA')?.addEventListener('click', () => {
    document.getElementById('nta').value = generateNTA();
    showToast('Nomor anggota di-generate ulang', 'success');
  });
  // generate NTA saat halaman registrasi pertama dibuka
  document.getElementById('nta').value = generateNTA();
}

function simpanAnggota() {
  const nama   = v('nama');
  const nta    = v('nta');
  const tempat = v('tempatLahir');
  const tgl    = v('tanggalLahir');
  const jk     = v('jenisKelamin');
  const gol    = v('golongan');

  if (!nama || !tempat || !tgl || !jk || !gol) {
    showToast('Lengkapi field yang wajib diisi!', 'error');
    return;
  }

  const baru = {
    id: Date.now().toString(),
    nama, nta,
    tempatLahir: tempat,
    tanggalLahir: tgl,
    jenisKelamin: jk,
    golongan: gol,
    sekolah:  v('sekolah'),
    noHP:     v('noHP'),
    email:    v('email'),
    gudep:    v('gudep'),
    kecakapan:v('kecakapan'),
    tanggalDaftar: v('tanggalDaftar') || new Date().toISOString().split('T')[0],
    alamat:   v('alamat'),
    catatan:  v('catatan'),
  };

  anggota.unshift(baru);
  simpanStorage();
  renderAll();

  document.getElementById('registrasiForm').reset();
  document.getElementById('tanggalDaftar').value = new Date().toISOString().split('T')[0];
  document.getElementById('nta').value = generateNTA();
  showToast(`✓ ${nama} berhasil didaftarkan!`, 'success');
  navigate('data-anggota');
}

function v(id) {
  return (document.getElementById(id)?.value || '').trim();
}

// ── RENDER ──
function renderAll() {
  renderDashboard();
  renderTable();
  renderLaporan();
}

function renderDashboard() {
  const total = anggota.length;
  const siaga = anggota.filter(a => a.golongan === 'Siaga').length;
  const penggalang = anggota.filter(a => a.golongan === 'Penggalang').length;
  const penegak = anggota.filter(a => a.golongan === 'Penegak').length;

  setText('stat-total', total);
  setText('stat-siaga', siaga);
  setText('stat-penggalang', penggalang);
  setText('stat-penegak', penegak);

  // recent 5
  const tbody = document.getElementById('recent-members');
  if (!tbody) return;
  if (anggota.length === 0) {
    tbody.innerHTML = '<tr><td colspan="3" class="empty-msg">Belum ada data</td></tr>';
  } else {
    tbody.innerHTML = anggota.slice(0, 5).map(a => `
      <tr>
        <td>${esc(a.nama)}</td>
        <td><span class="badge badge-${a.golongan.toLowerCase()}">${esc(a.golongan)}</span></td>
        <td>${formatTgl(a.tanggalDaftar)}</td>
      </tr>`).join('');
  }

  drawPieChart();
}

function renderTable(filter = '') {
  const search = (document.getElementById('searchInput')?.value || '').toLowerCase();
  const fGol   = document.getElementById('filterGolongan')?.value || '';
  const fJK    = document.getElementById('filterKelamin')?.value || '';

  const filtered = anggota.filter(a => {
    const matchSearch = !search ||
      a.nama.toLowerCase().includes(search) ||
      a.nta.toLowerCase().includes(search) ||
      a.golongan.toLowerCase().includes(search) ||
      (a.sekolah || '').toLowerCase().includes(search);
    const matchGol = !fGol || a.golongan === fGol;
    const matchJK  = !fJK  || a.jenisKelamin === fJK;
    return matchSearch && matchGol && matchJK;
  });

  setText('showCount', filtered.length);
  setText('totalCount', anggota.length);

  const tbody = document.getElementById('anggotaBody');
  if (!tbody) return;

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="9" class="empty-msg">Tidak ada data yang cocok</td></tr>';
    return;
  }

  tbody.innerHTML = filtered.map((a, i) => `
    <tr>
      <td>${i + 1}</td>
      <td><code>${esc(a.nta)}</code></td>
      <td><strong>${esc(a.nama)}</strong></td>
      <td><span class="badge badge-${a.golongan.toLowerCase()}">${esc(a.golongan)}</span></td>
      <td>${a.jenisKelamin === 'Laki-laki' ? '♂' : '♀'}</td>
      <td>${esc(a.sekolah || '-')}</td>
      <td>${esc(a.gudep || '-')}</td>
      <td>${formatTgl(a.tanggalDaftar)}</td>
      <td>
        <button class="action-btn view" onclick="lihatDetail('${a.id}')" title="Lihat Detail">
          <i class="fas fa-eye"></i>
        </button>
        <button class="action-btn kartu" onclick="bukaKartuDariTabel('${a.id}')" title="Kartu Anggota">
          <i class="fas fa-id-card"></i>
        </button>
        <button class="action-btn del" onclick="hapusAnggota('${a.id}')" title="Hapus">
          <i class="fas fa-trash"></i>
        </button>
      </td>
    </tr>`).join('');
}

function renderLaporan() {
  const total = anggota.length;
  const laki  = anggota.filter(a => a.jenisKelamin === 'Laki-laki').length;
  const pere  = anggota.filter(a => a.jenisKelamin === 'Perempuan').length;
  const sekolahSet = new Set(anggota.map(a => a.sekolah).filter(Boolean));

  setText('lap-total', total);
  setText('lap-laki', laki);
  setText('lap-perempuan', pere);
  setText('lap-sekolah', sekolahSet.size);

  const golongans = ['Siaga','Penggalang','Penegak','Pandega','Pembina'];
  const lapGol = document.getElementById('lapGolongan');
  if (lapGol) {
    if (total === 0) {
      lapGol.innerHTML = '<tr><td colspan="3" class="empty-msg">Belum ada data</td></tr>';
    } else {
      lapGol.innerHTML = golongans.map(g => {
        const n = anggota.filter(a => a.golongan === g).length;
        const pct = total ? Math.round(n / total * 100) : 0;
        return `<tr>
          <td><span class="badge badge-${g.toLowerCase()}">${g}</span></td>
          <td><strong>${n}</strong></td>
          <td>
            <div style="display:flex;align-items:center;gap:8px">
              <div style="flex:1;height:8px;background:#eee;border-radius:4px;overflow:hidden">
                <div style="width:${pct}%;height:100%;background:var(--primary);border-radius:4px"></div>
              </div>
              ${pct}%
            </div>
          </td>
        </tr>`;
      }).join('');
    }
  }

  const lapSek = document.getElementById('lapSekolah');
  if (lapSek) {
    const sekolahCount = {};
    anggota.forEach(a => {
      if (a.sekolah) sekolahCount[a.sekolah] = (sekolahCount[a.sekolah] || 0) + 1;
    });
    const sorted = Object.entries(sekolahCount).sort((a,b) => b[1]-a[1]);
    if (sorted.length === 0) {
      lapSek.innerHTML = '<tr><td colspan="2" class="empty-msg">Belum ada data</td></tr>';
    } else {
      lapSek.innerHTML = sorted.map(([s, n]) =>
        `<tr><td>${esc(s)}</td><td><strong>${n}</strong></td></tr>`
      ).join('');
    }
  }
}

// ── PIE CHART ──
function drawPieChart() {
  const canvas = document.getElementById('pieChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const golongans = ['Siaga','Penggalang','Penegak','Pandega','Pembina'];
  const colors    = ['#1565c0','#2e7d32','#e65100','#880e4f','#4527a0'];
  const counts    = golongans.map(g => anggota.filter(a => a.golongan === g).length);
  const total     = counts.reduce((s,n) => s+n, 0);

  const legend = document.getElementById('chartLegend');
  if (legend) legend.innerHTML = '';

  if (total === 0) {
    ctx.fillStyle = '#e0e0e0';
    ctx.beginPath();
    ctx.arc(W/2, H/2, Math.min(W,H)/2 - 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#999';
    ctx.textAlign = 'center';
    ctx.font = '13px Segoe UI';
    ctx.fillText('Belum ada data', W/2, H/2 + 5);
    return;
  }

  let startAngle = -Math.PI / 2;
  const cx = W/2, cy = H/2, r = Math.min(W,H)/2 - 10;

  counts.forEach((n, i) => {
    if (n === 0) return;
    const slice = (n / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, startAngle, startAngle + slice);
    ctx.closePath();
    ctx.fillStyle = colors[i];
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (legend) {
      const pct = Math.round(n / total * 100);
      legend.innerHTML += `
        <div class="legend-item">
          <div class="legend-dot" style="background:${colors[i]}"></div>
          <span>${golongans[i]}: <strong>${n}</strong> (${pct}%)</span>
        </div>`;
    }
    startAngle += slice;
  });
}

// ── SEARCH & FILTER ──
function initSearch() {
  document.getElementById('searchInput')?.addEventListener('input', () => renderTable());
  document.getElementById('filterGolongan')?.addEventListener('change', () => renderTable());
  document.getElementById('filterKelamin')?.addEventListener('change', () => renderTable());
}

// ── DETAIL MODAL ──
function lihatDetail(id) {
  const a = anggota.find(x => x.id === id);
  if (!a) return;
  modalCurrentId = id;

  document.getElementById('modalTitle').textContent = a.nama;
  document.getElementById('modalBody').innerHTML = `
    <div class="detail-grid">
      <div class="detail-item">
        <label>NTA / No. Anggota</label>
        <span>${esc(a.nta)}</span>
      </div>
      <div class="detail-item">
        <label>Golongan</label>
        <span><span class="badge badge-${a.golongan.toLowerCase()}">${esc(a.golongan)}</span></span>
      </div>
      <div class="detail-item">
        <label>Tempat, Tanggal Lahir</label>
        <span>${esc(a.tempatLahir)}, ${formatTgl(a.tanggalLahir)}</span>
      </div>
      <div class="detail-item">
        <label>Jenis Kelamin</label>
        <span>${esc(a.jenisKelamin)}</span>
      </div>
      <div class="detail-item">
        <label>Tingkat Kecakapan</label>
        <span>${esc(a.kecakapan || '-')}</span>
      </div>
      <div class="detail-item">
        <label>Gugus Depan</label>
        <span>${esc(a.gudep || '-')}</span>
      </div>
      <div class="detail-item">
        <label>Sekolah / Instansi</label>
        <span>${esc(a.sekolah || '-')}</span>
      </div>
      <div class="detail-item">
        <label>No. HP / WA</label>
        <span>${esc(a.noHP || '-')}</span>
      </div>
      <div class="detail-item">
        <label>Email</label>
        <span>${esc(a.email || '-')}</span>
      </div>
      <div class="detail-item">
        <label>Tanggal Bergabung</label>
        <span>${formatTgl(a.tanggalDaftar)}</span>
      </div>
      <div class="detail-item full">
        <label>Alamat</label>
        <span>${esc(a.alamat || '-')}</span>
      </div>
      <div class="detail-item full">
        <label>Catatan</label>
        <span>${esc(a.catatan || '-')}</span>
      </div>
    </div>`;

  document.getElementById('modalOverlay').classList.add('open');
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
  modalCurrentId = null;
}

function bukaKartuDariTabel(id) {
  modalCurrentId = id;
  bukaKartu();
}

function hapusFromModal() {
  if (!modalCurrentId) return;
  hapusAnggota(modalCurrentId);
  closeModal();
}

document.getElementById('modalOverlay')?.addEventListener('click', e => {
  if (e.target === document.getElementById('modalOverlay')) closeModal();
});

// ── HAPUS ──
function hapusAnggota(id) {
  if (!confirm('Hapus anggota ini dari data?')) return;
  anggota = anggota.filter(a => a.id !== id);
  simpanStorage();
  renderAll();
  showToast('Anggota berhasil dihapus', 'success');
}

function clearAllData() {
  if (!confirm('HAPUS SEMUA DATA ANGGOTA?\nTindakan ini tidak bisa dibatalkan!')) return;
  anggota = [];
  simpanStorage();
  renderAll();
  showToast('Semua data telah dihapus', 'error');
}

// ── EXPORT / IMPORT ──
function exportCSV() {
  if (anggota.length === 0) { showToast('Tidak ada data untuk diekspor', 'error'); return; }

  const headers = ['No','NTA','Nama','Golongan','Jenis Kelamin','Tempat Lahir','Tanggal Lahir',
    'Sekolah','Gudep','Kecakapan','No HP','Email','Tanggal Daftar','Alamat','Catatan'];
  const rows = anggota.map((a, i) => [
    i+1, a.nta, a.nama, a.golongan, a.jenisKelamin, a.tempatLahir, a.tanggalLahir,
    a.sekolah, a.gudep, a.kecakapan, a.noHP, a.email, a.tanggalDaftar, a.alamat, a.catatan
  ].map(c => `"${(c||'').toString().replace(/"/g,'""')}"`));

  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  downloadFile('data-anggota-pramuka.csv', csv, 'text/csv;charset=utf-8;');
  showToast('File CSV berhasil diunduh', 'success');
}

function exportJSON() {
  if (anggota.length === 0) { showToast('Tidak ada data untuk diekspor', 'error'); return; }
  const data = JSON.stringify({ anggota, settings, exportedAt: new Date().toISOString() }, null, 2);
  downloadFile('backup-pramuka.json', data, 'application/json');
  showToast('Backup JSON berhasil diunduh', 'success');
}

function importJSON() {
  document.getElementById('importFile').click();
}

function handleImport(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const data = JSON.parse(ev.target.result);
      if (data.anggota && Array.isArray(data.anggota)) {
        if (!confirm(`Import ${data.anggota.length} data anggota? Data lama akan ditimpa.`)) return;
        anggota = data.anggota;
        if (data.settings) settings = data.settings;
        simpanStorage();
        renderAll();
        loadSettings();
        showToast(`${anggota.length} data berhasil diimpor`, 'success');
      } else {
        showToast('Format file tidak valid', 'error');
      }
    } catch {
      showToast('Gagal membaca file JSON', 'error');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function printData() {
  window.print();
}

// ── SETTINGS ──
function saveSettings() {
  settings.namaKwartir = v('namaKwartir');
  settings.noGudep     = v('noGudep');
  settings.alamatKwartir = v('alamatKwartir');
  settings.telKwartir  = v('telKwartir');
  localStorage.setItem('pramuka_settings', JSON.stringify(settings));
  showToast('Pengaturan berhasil disimpan', 'success');
}

function loadSettings() {
  if (settings.namaKwartir) setVal('namaKwartir', settings.namaKwartir);
  if (settings.noGudep)     setVal('noGudep', settings.noGudep);
  if (settings.alamatKwartir) setVal('alamatKwartir', settings.alamatKwartir);
  if (settings.telKwartir)  setVal('telKwartir', settings.telKwartir);
}

// ── STORAGE ──
function simpanStorage() {
  localStorage.setItem('pramuka_anggota', JSON.stringify(anggota));
}

// ── TOAST ──
function showToast(msg, type = '') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast show ${type}`;
  setTimeout(() => toast.className = 'toast', 3000);
}

// ── UTILS ──
function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function setVal(id, val) {
  const el = document.getElementById(id);
  if (el) el.value = val;
}

function esc(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;');
}

function formatTgl(str) {
  if (!str) return '-';
  try {
    return new Date(str).toLocaleDateString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric'
    });
  } catch { return str; }
}
