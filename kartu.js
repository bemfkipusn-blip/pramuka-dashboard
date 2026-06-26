// ── STATE ──
const kartuState = {
  tema: 'hijau',
  anggota: null,
  logoKiri: null,
  logoKanan: null,
  foto: null,
  ttdImg: null,
};

// ── PRELOAD PETA INDONESIA ──
// Blank map (silhouette hijau gelap on white)
const _petaBlank = new Image();
_petaBlank.crossOrigin = 'anonymous';
_petaBlank.src = 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f8/Indonesia_blank_map.svg/960px-Indonesia_blank_map.svg.png';
_petaBlank.onload = () => { kartuState._petaBlankOk = true; };
_petaBlank.onerror = () => { kartuState._petaBlankOk = false; };

// Flag map (merah putih)
const _petaFlag = new Image();
_petaFlag.crossOrigin = 'anonymous';
_petaFlag.src = 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Flag_map_of_Indonesia.svg/960px-Flag_map_of_Indonesia.svg.png';
_petaFlag.onload = () => { kartuState._petaFlagOk = true; };
_petaFlag.onerror = () => { kartuState._petaFlagOk = false; };

// KTP standar 85.6 × 54 mm @ 300dpi → 1011 × 638px
// Tampilan layar: skala ke 800 × 505 (rasio tetap)
const KW = 800, KH = 505; // 800/505 = 1.584 ≈ KTP ratio ✓

const defaultLogoKiri = new Image();
defaultLogoKiri.crossOrigin = 'anonymous';
defaultLogoKiri.src = 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d7/Gerakan_Pramuka_Indonesia.svg/120px-Gerakan_Pramuka_Indonesia.svg.png';
defaultLogoKiri.onload = () => { kartuState.logoKiri = defaultLogoKiri; };

const defaultLogoKanan = new Image();
defaultLogoKanan.crossOrigin = 'anonymous';
defaultLogoKanan.src = 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/83/Coat_of_arms_of_Indonesia.svg/120px-Coat_of_arms_of_Indonesia.svg.png';
defaultLogoKanan.onload = () => { kartuState.logoKanan = defaultLogoKanan; };

// ── TEMA ──
const TEMAS = {
  hijau: {
    bg1:'#1b5e20', bg2:'#2e7d32', bg3:'#388e3c',
    accent:'#ffeb3b', accentDark:'#f9a825',
    text:'#ffffff', textDark:'#1b5e20',
    cardBg:'#e8f5e9', stripe:'#a5d6a7',
    fieldLine:'rgba(255,255,255,0.35)',
    backHeader:'#1b5e20', backAccent:'#ffeb3b',
  },
  merah: {
    bg1:'#b71c1c', bg2:'#c62828', bg3:'#d32f2f',
    accent:'#fff9c4', accentDark:'#ffeb3b',
    text:'#ffffff', textDark:'#b71c1c',
    cardBg:'#ffebee', stripe:'#ef9a9a',
    fieldLine:'rgba(255,255,255,0.35)',
    backHeader:'#b71c1c', backAccent:'#ffeb3b',
  },
  biru: {
    bg1:'#0d47a1', bg2:'#1565c0', bg3:'#1976d2',
    accent:'#ffd740', accentDark:'#ffab00',
    text:'#ffffff', textDark:'#0d47a1',
    cardBg:'#e3f2fd', stripe:'#90caf9',
    fieldLine:'rgba(255,255,255,0.35)',
    backHeader:'#0d47a1', backAccent:'#ffd740',
  },
  emas: {
    bg1:'#3e2000', bg2:'#5d3a00', bg3:'#7a4f00',
    accent:'#f9a825', accentDark:'#ff8f00',
    text:'#fff8e1', textDark:'#3e2000',
    cardBg:'#fff8e1', stripe:'#ffe082',
    fieldLine:'rgba(249,168,37,0.4)',
    backHeader:'#3e2000', backAccent:'#f9a825',
  },
};

// ── BUKA / TUTUP ──
function bukaKartu() {
  if (!modalCurrentId) return;
  const a = anggota.find(x => x.id === modalCurrentId);
  if (!a) return;
  kartuState.anggota = a;
  if (settings.namaKwartir)   setKartuInput('kopNamaKwartir', settings.namaKwartir);
  if (settings.alamatKwartir) setKartuInput('kopAlamat', settings.alamatKwartir);
  document.getElementById('kartuOverlay').classList.add('open');
  closeModal();
  setTimeout(renderKartu, 250);
}

function tutupKartu() {
  document.getElementById('kartuOverlay').classList.remove('open');
}

function setKartuInput(id, val) {
  const el = document.getElementById(id);
  if (el && !el.value) el.value = val;
}

document.getElementById('kartuOverlay')?.addEventListener('click', e => {
  if (e.target === document.getElementById('kartuOverlay')) tutupKartu();
});

// ── TEMA ──
function pilihTema(tema) {
  kartuState.tema = tema;
  document.querySelectorAll('.tema-card').forEach(c => c.classList.remove('active'));
  document.querySelector(`[data-tema="${tema}"]`)?.classList.add('active');
  renderKartu();
}

// ── UPLOAD GAMBAR ──
function loadLogo(sisi, input) {
  const file = input.files[0]; if (!file) return;
  readImg(file, (img, src) => {
    if (sisi === 'kiri') { kartuState.logoKiri = img; document.getElementById('prevLogoKiri').src = src; }
    else                 { kartuState.logoKanan = img; document.getElementById('prevLogoKanan').src = src; }
    renderKartu();
  });
}

function loadFoto(input) {
  const file = input.files[0]; if (!file) return;
  readImg(file, (img, src) => {
    kartuState.foto = img;
    document.getElementById('prevFoto').innerHTML = `<img src="${src}" />`;
    renderKartu();
  });
}

function loadTTD(input) {
  const file = input.files[0]; if (!file) return;
  readImg(file, (img, src) => {
    kartuState.ttdImg = img;
    const el = document.getElementById('prevTTD');
    el.src = src; el.style.display = 'block';
    renderKartu();
  });
}

function readImg(file, cb) {
  const r = new FileReader();
  r.onload = e => {
    const img = new Image();
    img.onload = () => cb(img, e.target.result);
    img.src = e.target.result;
  };
  r.readAsDataURL(file);
}

// ── RENDER UTAMA ──
function renderKartu() {
  const canvas = document.getElementById('kanvasKartu');
  const ctx    = canvas.getContext('2d');
  const GAP    = 44;  // jarak antar kartu
  const LABEL  = 22;  // tinggi label atas/bawah
  const PAD    = 16;  // padding kiri-kanan canvas

  const CW = canvas.width  = KW + PAD * 2;
  const CH = canvas.height = LABEL + KH + GAP + KH + LABEL + 8;

  const t = TEMAS[kartuState.tema];
  const a = kartuState.anggota;

  // Background canvas
  ctx.fillStyle = '#ececec';
  ctx.fillRect(0, 0, CW, CH);

  // ─ Label DEPAN ─
  drawLabel(ctx, CW/2, LABEL - 5, '✦  SISI DEPAN  ✦');

  // ─ Kartu Depan ─
  ctx.save();
  ctx.translate(PAD, LABEL);
  drawDepan(ctx, t, a, KW, KH);
  ctx.restore();

  // ─ Garis potong ─
  const midY = LABEL + KH + GAP/2;
  ctx.save();
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = '#aaaaaa';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(20, midY); ctx.lineTo(CW - 20, midY); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#aaa'; ctx.font = '11px Segoe UI'; ctx.textAlign = 'center';
  ctx.fillText('✂', CW/2, midY + 4);

  // ─ Label BELAKANG ─
  drawLabel(ctx, CW/2, LABEL + KH + GAP + 14, '✦  SISI BELAKANG  ✦');

  // ─ Kartu Belakang ─
  ctx.save();
  ctx.translate(PAD, LABEL + KH + GAP);
  drawBelakang(ctx, t, a, KW, KH);
  ctx.restore();
}

function drawLabel(ctx, x, y, text) {
  ctx.fillStyle = '#888';
  ctx.font = 'bold 10px Segoe UI';
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
}

// ═══════════════════════════════════
//  KARTU DEPAN
// ═══════════════════════════════════
function drawDepan(ctx, t, a, W, H) {
  clipRR(ctx, 0, 0, W, H, 18);

  // ── BACKGROUND: bersih, dua zona warna ──
  // Zona atas (header area): warna solid bg1
  // Zona bawah: gradient ringan bg2→bg3, lebih terang di bawah
  const bgTop = ctx.createLinearGradient(0, 0, 0, H * 0.55);
  bgTop.addColorStop(0, t.bg1);
  bgTop.addColorStop(1, t.bg2);
  ctx.fillStyle = bgTop;
  ctx.fillRect(0, 0, W, H);

  // Overlay terang di bawah untuk kontras ringan
  const bgBot = ctx.createLinearGradient(0, H * 0.45, 0, H);
  bgBot.addColorStop(0, 'rgba(0,0,0,0)');
  bgBot.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = bgBot;
  ctx.fillRect(0, 0, W, H);

  // ── AKSENT VERTIKAL KIRI (seperti belakang, tapi tipis) ──
  ctx.fillStyle = t.accent;
  ctx.fillRect(0, 0, 4, H);

  // ── HEADER / KOP ──
  const HH = 84;
  // Garis bawah header
  ctx.fillStyle = t.accent;
  ctx.fillRect(0, HH, W, 3);

  // Separator header area subtle
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.fillRect(0, 0, W, HH);

  // Logo kiri
  const LS = 58, LP = 12;
  if (kartuState.logoKiri) {
    drawImgFit(ctx, kartuState.logoKiri, LP, (HH - LS) / 2, LS, LS);
  }
  // Logo kanan
  if (kartuState.logoKanan) {
    drawImgFit(ctx, kartuState.logoKanan, W - LP - LS, (HH - LS) / 2, LS, LS);
  }

  // KOP teks tengah
  const namaOrg     = gv('kopNamaOrg')     || 'GERAKAN PRAMUKA INDONESIA';
  const namaKwartir = gv('kopNamaKwartir') || '';
  const alamatKop   = gv('kopAlamat')      || '';

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 14px Segoe UI';
  ctx.fillText(namaOrg.toUpperCase(), W / 2, 24);

  if (namaKwartir) {
    ctx.font = 'bold 11px Segoe UI';
    ctx.fillText(namaKwartir.toUpperCase(), W / 2, 41);
  }
  if (alamatKop) {
    ctx.globalAlpha = 0.75;
    ctx.font = '9px Segoe UI';
    ctx.fillText(alamatKop, W / 2, namaKwartir ? 58 : 46);
    ctx.globalAlpha = 1;
  }

  // ── JUDUL KARTU ──
  ctx.fillStyle = t.accent;
  ctx.font = 'bold 13px Segoe UI';
  ctx.textAlign = 'center';
  ctx.fillText('KARTU TANDA ANGGOTA PRAMUKA', W / 2, HH + 20);

  // Garis aksen tipis bawah judul
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = t.accent;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 175, HH + 24);
  ctx.lineTo(W / 2 + 175, HH + 24);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // ── AREA FOTO ──
  const FW = 112, FH = 140;
  const FX = 18, FY = HH + 30;

  // Shadow foto
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  roundRectFill(ctx, FX + 3, FY + 3, FW, FH, 8);

  if (kartuState.foto) {
    clipRR(ctx, FX, FY, FW, FH, 8, () => ctx.drawImage(kartuState.foto, FX, FY, FW, FH));
  } else {
    // Foto placeholder professional
    roundRectFill(ctx, FX, FY, FW, FH, 8, 'rgba(255,255,255,0.08)');
    // Icon silhouette
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.beginPath();
    ctx.arc(FX + FW/2, FY + FH*0.35, FH * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.ellipse(FX + FW/2, FY + FH*0.82, FH*0.22, FH*0.15, 0, 0, Math.PI*2);
    ctx.fill();
    // Label
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = 'bold 9px Segoe UI';
    ctx.textAlign = 'center';
    ctx.fillText('P A S F O T O', FX + FW/2, FY + FH - 10);
  }
  // Border foto warna accent
  ctx.strokeStyle = t.accent;
  ctx.lineWidth = 2;
  roundRectStroke(ctx, FX, FY, FW, FH, 8);

  // ── DATA FIELDS ──
  const DX  = FX + FW + 18;
  const DW  = W - DX - 16;
  const DY  = HH + 28;
  const LH  = 35;

  const fields = [
    { lbl:'NAMA',     val: a?.nama,     bold: true },
    { lbl:'NTA',      val: a?.nta },
    { lbl:'TTL',      val: a ? `${a.tempatLahir}, ${fmtTgl(a.tanggalLahir)}` : '-' },
    { lbl:'GOLONGAN', val: a?.golongan },
    { lbl:'GUDEP',    val: a?.gudep || '-' },
    { lbl:'BERLAKU',  val: `s/d 31 Des ${new Date().getFullYear() + 2}` },
  ];

  fields.forEach((f, i) => {
    const fy = DY + i * LH;

    // Label kecil
    ctx.save();
    ctx.fillStyle = t.accent;
    ctx.font = 'bold 9.5px Segoe UI';
    ctx.textAlign = 'left';
    ctx.globalAlpha = 0.9;
    ctx.fillText(f.lbl, DX, fy + 11);
    ctx.restore();

    // Garis pemisah
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(DX, fy + 14, DW, 0.8);
    ctx.restore();

    // Nilai
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.font = f.bold ? 'bold 14px Segoe UI' : '12px Segoe UI';
    ctx.textAlign = 'left';
    ctx.fillText(truncCtx(ctx, f.val || '-', DW), DX, fy + 27);
    ctx.restore();
  });

  // ── BADGE GOLONGAN ──
  if (a?.golongan) {
    const bw = 94, bh = 22;
    const bx = W - bw - 12, by = H - 34;
    roundRectFill(ctx, bx, by, bw, bh, 11, t.accent);
    ctx.fillStyle = t.textDark;
    ctx.font = 'bold 10px Segoe UI';
    ctx.textAlign = 'center';
    ctx.fillText(a.golongan.toUpperCase(), bx + bw/2, by + 15);
  }

  // ── FOOTER ──
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(0, H - 22, W, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '8.5px Segoe UI';
  ctx.textAlign = 'center';
  ctx.fillText('Kartu ini milik Gerakan Pramuka Indonesia · Harap kembalikan jika ditemukan', W/2, H - 8);
}

// ═══════════════════════════════════
//  PETA INDONESIA (koordinat geografis nyata)
// ═══════════════════════════════════
const PULAU_INDONESIA = [
  // Sumatra
  [[95.3,5.5],[96.5,4.9],[97.8,4.1],[99.2,3.0],[100.6,1.8],[102.0,0.3],[103.2,-1.2],
   [104.5,-2.7],[105.8,-3.9],[106.8,-5.0],[106.2,-5.8],[105.0,-4.8],[103.6,-3.2],
   [102.1,-1.6],[100.5,0.1],[98.8,1.8],[97.2,3.5],[95.8,4.9]],
  // Jawa
  [[105.1,-5.7],[106.5,-6.0],[107.6,-7.0],[108.8,-7.3],[110.0,-7.5],[111.2,-7.6],
   [112.4,-7.8],[113.6,-8.0],[114.5,-8.1],[114.9,-8.3],[115.5,-8.2],[114.7,-8.8],
   [113.1,-8.6],[111.4,-8.3],[109.8,-8.1],[108.2,-7.8],[106.8,-7.2],[105.2,-6.5]],
  // Kalimantan
  [[108.2,-4.1],[109.4,-3.3],[110.8,-2.3],[112.1,-1.2],[113.5,-0.1],[114.6,1.0],
   [115.5,2.2],[116.3,3.3],[116.8,3.9],[117.3,4.3],[118.6,4.2],[117.4,3.7],
   [116.3,2.6],[115.2,1.2],[113.8,-0.3],[112.3,-1.6],[110.8,-2.9],[109.2,-3.7],[108.3,-4.1]],
  // Sulawesi (semenanjung utara)
  [[120.0,-0.4],[121.0,0.3],[121.8,0.9],[122.8,1.3],[123.8,1.0],[124.5,0.2],
   [124.2,-0.6],[123.5,-1.2],[122.6,-2.0],[122.4,-3.0],[121.6,-4.4],[120.8,-4.8],
   [120.4,-4.1],[120.9,-3.2],[121.4,-2.1],[120.7,-1.2],[120.0,-0.4]],
  // Papua (separuh barat)
  [[130.6,-1.3],[131.5,-0.8],[132.8,-0.4],[134.2,0.1],[135.5,-0.3],[136.8,-1.2],
   [138.0,-2.1],[139.1,-3.1],[140.0,-3.7],[141.0,-4.4],[140.4,-5.8],[139.1,-7.1],
   [137.4,-8.0],[135.5,-8.5],[133.5,-8.3],[131.8,-7.2],[130.8,-5.2],[130.4,-3.0]],
  // Bali
  [[114.6,-8.1],[115.0,-8.0],[115.6,-8.3],[115.7,-8.7],[115.1,-8.9],[114.5,-8.5]],
  // Lombok
  [[115.8,-8.3],[116.4,-8.2],[116.7,-8.5],[116.5,-8.9],[115.9,-8.8]],
  // Sumbawa
  [[116.8,-8.4],[117.8,-8.0],[118.7,-8.2],[119.2,-8.6],[118.6,-9.0],[117.1,-9.1],[116.5,-8.8]],
  // Flores
  [[119.9,-8.5],[121.2,-8.3],[122.3,-8.5],[122.9,-8.9],[122.0,-9.1],[120.3,-9.1],[119.5,-8.8]],
  // Timor (bagian barat)
  [[123.5,-9.2],[124.8,-8.9],[126.2,-9.2],[127.0,-9.6],[126.1,-10.0],[124.0,-9.9],[123.3,-9.5]],
  // Halmahera
  [[127.6,-0.9],[128.3,0.4],[128.8,1.5],[128.4,0.1],[127.8,-1.3]],
  // Seram
  [[128.0,-3.0],[129.6,-2.8],[130.7,-3.2],[129.5,-3.9],[128.2,-3.6]],
  // Madura
  [[112.8,-7.0],[113.5,-6.9],[114.0,-7.1],[113.5,-7.4],[112.8,-7.2]],
];

function drawPetaIndonesia(ctx, t, W, H) {
  ctx.save();

  // ── Gradasi laut ──
  const seaGrad = ctx.createLinearGradient(0, 0, W, H);
  seaGrad.addColorStop(0, 'rgba(190,225,255,0.22)');
  seaGrad.addColorStop(0.5, 'rgba(210,235,255,0.14)');
  seaGrad.addColorStop(1, 'rgba(170,215,250,0.10)');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, 0, W, H);

  // ── Grid koordinat ──
  ctx.strokeStyle = 'rgba(170,205,235,0.30)';
  ctx.lineWidth = 0.5;
  ctx.setLineDash([4, 6]);
  for (let i = 0; i <= 5; i++) {
    const x = W * 0.04 + (W * 0.92) * i / 5;
    ctx.beginPath(); ctx.moveTo(x, H * 0.06); ctx.lineTo(x, H * 0.92); ctx.stroke();
  }
  for (let i = 0; i <= 3; i++) {
    const y = H * 0.10 + (H * 0.75) * i / 3;
    ctx.beginPath(); ctx.moveTo(W * 0.04, y); ctx.lineTo(W * 0.96, y); ctx.stroke();
  }
  ctx.setLineDash([]);

  // ── Gambar peta dari Wikimedia Commons ──
  const imgPad = { x: W * 0.05, y: H * 0.12 };
  const imgMaxW = W - imgPad.x * 2;
  const imgMaxH = H - imgPad.y * 2;

  // Coba pakai flag map (merah putih) terlebih dulu
  const useFlag = kartuState._petaFlagOk && _petaFlag.complete && _petaFlag.naturalWidth > 0;
  const useBlank = kartuState._petaBlankOk && _petaBlank.complete && _petaBlank.naturalWidth > 0;

  if (useFlag || useBlank) {
    const src = useFlag ? _petaFlag : _petaBlank;

    const ratio = src.naturalWidth / src.naturalHeight;
    const drawW = Math.min(imgMaxW, imgMaxH * ratio);
    const drawH = drawW / ratio;
    const drawX = (W - drawW) / 2;
    const drawY = (H - drawH) / 2 + H * 0.02;

    // ── Bayangan peta ──
    ctx.globalAlpha = 0.06;
    ctx.filter = 'blur(4px)';
    ctx.drawImage(src, drawX + 4, drawY + 4, drawW, drawH);
    ctx.filter = 'none';

    // ── Peta dengan multiply: white bg jadi transparan, island tetap terlihat ──
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = useFlag ? 0.22 : 0.20;
    ctx.drawImage(src, drawX, drawY, drawW, drawH);
    ctx.globalCompositeOperation = 'source-over';

    // ── Overlay warna tema di atas peta (efek tint) ──
    // Gambar peta lagi dengan blend color-burn ringan
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = t.bg2;
    ctx.fillRect(drawX, drawY, drawW, drawH);
    ctx.globalCompositeOperation = 'source-over';

  } else {
    // ── Fallback: polygon sederhana jika gambar gagal load ──
    _drawPetaPolygon(ctx, t, W, H);
  }

  // ── Titik kota ──
  const KOTA = [
    [0.135, 0.62, 'JKT'],  // Jakarta
    [0.395, 0.69, 'SBY'],  // Surabaya
    [0.487, 0.73, 'DPS'],  // Bali/Denpasar
    [0.744, 0.47, 'MKS'],  // Makassar
    [0.880, 0.54, 'JYP'],  // Jayapura
  ];
  ctx.globalAlpha = 0.55;
  KOTA.forEach(([rx, ry, lbl]) => {
    const cx = W * rx, cy = H * ry;
    ctx.fillStyle = t.accent;
    ctx.beginPath(); ctx.arc(cx, cy, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = t.bg1; ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.fillStyle = t.bg1;
    ctx.font = 'bold 7px Segoe UI';
    ctx.textAlign = 'center';
    ctx.fillText(lbl, cx, cy - 5);
  });

  // ── Watermark teks "NUSANTARA" ──
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = t.bg1;
  ctx.font = 'bold 24px Segoe UI';
  ctx.textAlign = 'center';
  ctx.fillText('N U S A N T A R A', W / 2, H / 2 + 10);

  // ── Keterangan peta kecil ──
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = t.bg1;
  ctx.font = '7px Segoe UI';
  ctx.textAlign = 'right';
  ctx.fillText('Peta: Wikimedia Commons / CC-BY-SA', W - 10, H - 4);

  ctx.globalAlpha = 1;
  ctx.restore();
}

// Fallback polygon jika gambar tidak bisa dimuat
function _drawPetaPolygon(ctx, t, W, H) {
  const pts = [
    [[95.3,5.5],[97.8,4.1],[100.6,1.8],[103.2,-1.2],[105.8,-3.9],[106.2,-5.8],[103.6,-3.2],[100.5,0.1],[97.2,3.5]],
    [[105.1,-5.7],[107.6,-7.0],[110.0,-7.5],[112.4,-7.8],[114.5,-8.1],[115.5,-8.2],[114.7,-8.8],[111.4,-8.3],[108.2,-7.8],[105.2,-6.5]],
    [[108.2,-4.1],[111.0,-2.3],[113.5,-0.1],[115.5,2.2],[116.8,3.9],[118.6,4.2],[116.3,2.6],[113.8,-0.3],[110.8,-2.9]],
    [[120.0,-0.4],[122.8,1.3],[124.5,0.2],[123.5,-1.2],[121.6,-4.4],[120.8,-4.8],[121.4,-2.1]],
    [[130.6,-1.3],[134.2,0.1],[138.0,-2.1],[141.0,-4.4],[140.4,-5.8],[137.4,-8.0],[133.5,-8.3],[130.8,-5.2]],
  ];
  const lonMin=94,lonMax=142,latMax=7,latMin=-11.5;
  const px=W*0.04,py=H*0.08,mW=W-px*2,mH=H-py*2;
  const toXY=(lon,lat)=>[px+(lon-lonMin)/(lonMax-lonMin)*mW, py+(latMax-lat)/(latMax-latMin)*mH];
  pts.forEach(island => {
    ctx.beginPath();
    island.forEach(([lo,la],i) => { const [x,y]=toXY(lo,la); i===0?ctx.moveTo(x,y):ctx.lineTo(x,y); });
    ctx.closePath();
    ctx.globalAlpha=0.18; ctx.fillStyle=t.bg2; ctx.fill();
    ctx.globalAlpha=0.30; ctx.strokeStyle=t.bg1; ctx.lineWidth=0.8; ctx.stroke();
  });
}

// ═══════════════════════════════════
//  KARTU BELAKANG
// ═══════════════════════════════════
function drawBelakang(ctx, t, a, W, H) {
  // ── KALKULASI LAYOUT (semua angka terverifikasi tidak overlap) ──
  // H = 505
  const FTR   = 22;               // footer height
  const HDR   = 36;               // header height
  const ACC   = 3;                 // accent line
  const PAD_L = 44;               // kiri — lebih ke kanan agar seimbang visual
  const PAD_R = 28;               // kanan
  const COL_GAP = 24;             // gap antar kolom
  const colW  = Math.floor((W - PAD_L - COL_GAP - PAD_R) / 2); // 360px
  const col2X = PAD_L + colW + COL_GAP;                          // 412

  // Data rows: 6 baris × LH=32 = 192px
  const LH       = 36;
  // Peta flag map: drawH≈220, drawY=(H-220)/2+H*0.02 ≈153
  // Tengah peta ≈263. Center data di atas peta:
  const PETA_Y   = Math.round((H - 220) / 2 + H * 0.02); // ≈153
  const PETA_H   = 220;
  const DATA_H   = 6 * LH; // 216px
  const DATA_TOP = Math.max(HDR + ACC + 8, Math.round(PETA_Y + (PETA_H - DATA_H) / 2)); // ≈167
  const DATA_BTM = DATA_TOP + DATA_H;

  // TTD section (bottom-up dari footer):
  // name text y=471, box bottom=457, box top=417, label=410
  const TTD_H  = 40;
  const TTD_NM_Y = H - FTR - 12;              // 471  — nama/tanda di sini
  const TTD_Y  = TTD_NM_Y - TTD_H - 14;       // 417  — top box
  const TTD_W  = 190;                           // lebar tiap box

  // Dua TTD centered: total = 2×190 + 30gap = 410, startX = (800-410)/2 = 195
  const TTD_GAP = 30;
  const TTD_X1  = Math.floor((W - 2*TTD_W - TTD_GAP) / 2);       // 195
  const TTD_X2  = TTD_X1 + TTD_W + TTD_GAP;                        // 415

  // Divider between data and TTD (halfway)
  const DIV_Y = Math.floor((DATA_BTM + TTD_Y - 12) / 2);

  // ── RENDER ──
  clipRR(ctx, 0, 0, W, H, 18);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
  drawPetaIndonesia(ctx, t, W, H);

  // Header (tanpa strip kiri — simetris kiri-kanan)
  ctx.fillStyle = t.bg1; ctx.fillRect(0, 0, W, HDR);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px Segoe UI'; ctx.textAlign = 'center';
  ctx.fillText('KARTU TANDA ANGGOTA PRAMUKA — DATA ANGGOTA', W/2, HDR/2 + 5);
  ctx.fillStyle = t.accent; ctx.fillRect(0, HDR, W, ACC);

  // ── DATA DUA KOLOM ──
  const drawField = (lbl, val, fx, fy, fw, bold = false) => {
    ctx.fillStyle = t.bg1;
    ctx.font = 'bold 10.5px Segoe UI'; ctx.textAlign = 'left';
    ctx.fillText(lbl.toUpperCase(), fx, fy + 11);

    ctx.fillStyle = '#111';
    ctx.font = bold ? 'bold 14px Segoe UI' : '13px Segoe UI';
    ctx.fillText(truncCtx(ctx, val || '-', fw), fx, fy + 25);

    ctx.strokeStyle = 'rgba(180,180,180,0.45)'; ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(fx, fy + 30); ctx.lineTo(fx + fw, fy + 30);
    ctx.stroke();
  };

  [
    { lbl:'Nama Lengkap', val: a?.nama,              bold: true },
    { lbl:'NTA',          val: a?.nta },
    { lbl:'Jenis Kelamin',val: a?.jenisKelamin },
    { lbl:'Tempat Lahir', val: a?.tempatLahir },
    { lbl:'Tanggal Lahir',val: fmtTgl(a?.tanggalLahir) },
    { lbl:'Golongan',     val: a?.golongan },
  ].forEach((f, i) => drawField(f.lbl, f.val, PAD_L, DATA_TOP + i*LH, colW, f.bold));

  [
    { lbl:'Gugus Depan',  val: a?.gudep },
    { lbl:'Kecakapan',    val: a?.kecakapan },
    { lbl:'Sekolah',      val: a?.sekolah },
    { lbl:'No. HP',       val: a?.noHP },
    { lbl:'Tgl Bergabung',val: fmtTgl(a?.tanggalDaftar) },
    { lbl:'Alamat',       val: a?.alamat },
  ].forEach((f, i) => drawField(f.lbl, f.val, col2X, DATA_TOP + i*LH, colW));

  // Divider horizontal tipis sebelum TTD
  ctx.strokeStyle = 'rgba(180,180,180,0.4)'; ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(PAD_L, DIV_Y); ctx.lineTo(W - PAD_R, DIV_Y);
  ctx.stroke();

  // ── TANDA TANGAN — tanpa kotak, tanpa garis tengah ──
  const jabatan    = gv('ttdJabatan') || 'Ketua Mabigus';
  const namaTTD    = gv('ttdNama')    || '';
  const nmAnggota  = String(a && a.nama ? a.nama : '');

  // Jarak lebih lebar — 2 kolom simetris dengan gap 80px
  const TTDG   = 80;
  const TTD_A  = Math.floor((W - 2*TTD_W - TTDG) / 2); // X kiri
  const TTD_B  = TTD_A + TTD_W + TTDG;                   // X kanan

  const TTD_BOTTOM = TTD_Y + TTD_H; // garis bawah area TTD
  const TTD_NAME_Y = TTD_BOTTOM + 16; // nama di bawah garis

  // ── Gambar tiap TTD ──
  function drawTTD(tx, judulLbl, namaBawah, withImg) {
    const cx = tx + TTD_W / 2;

    // Judul di atas area
    ctx.save();
    ctx.fillStyle = t.bg1;
    ctx.font = 'bold 11px Segoe UI';
    ctx.textAlign = 'center';
    ctx.globalAlpha = 1;
    ctx.fillText(judulLbl, cx, TTD_Y - 8);
    ctx.restore();

    // Gambar TTD image jika tersedia
    if (withImg && kartuState.ttdImg) {
      ctx.save();
      ctx.globalAlpha = 0.88;
      drawImgFit(ctx, kartuState.ttdImg, tx + 5, TTD_Y + 2, TTD_W - 10, TTD_H - 6);
      ctx.restore();
    }

    // Garis bawah area TTD (pengganti kotak)
    ctx.save();
    ctx.strokeStyle = t.bg2;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.moveTo(tx, TTD_BOTTOM);
    ctx.lineTo(tx + TTD_W, TTD_BOTTOM);
    ctx.stroke();
    ctx.restore();

    // Nama di bawah garis
    ctx.save();
    ctx.textAlign = 'center';
    ctx.globalAlpha = 1;
    if (namaBawah) {
      ctx.fillStyle = '#1a1a1a';
      ctx.font = 'bold 10.5px Segoe UI';
      ctx.fillText(truncCtx(ctx, namaBawah, TTD_W), cx, TTD_NAME_Y);
    } else {
      ctx.fillStyle = '#bbbbbb';
      ctx.font = '10px Segoe UI';
      ctx.fillText('( ________________________ )', cx, TTD_NAME_Y);
    }
    ctx.restore();
  }

  drawTTD(TTD_A, 'Tanda Tangan Anggota', nmAnggota, false);
  drawTTD(TTD_B, jabatan, namaTTD, true);

  // ── FOOTER ──
  ctx.fillStyle = t.bg1; ctx.fillRect(0, H - FTR, W, FTR);
  ctx.fillStyle = t.accent;
  ctx.font = 'bold 9px Segoe UI'; ctx.textAlign = 'center';
  ctx.fillText('GERAKAN PRAMUKA INDONESIA  ·  Dibentuk 14 Agustus 1961  ·  www.pramuka.id', W/2, H - FTR/2 + 4);
}

// ═══════════════════════════════════
//  HELPERS
// ═══════════════════════════════════
function clipRR(ctx, x, y, w, h, r, drawFn) {
  ctx.save();
  rrPath(ctx, x, y, w, h, r);
  ctx.clip();
  if (drawFn) { drawFn(); ctx.restore(); }
}

function rrPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x+r, y);
  ctx.lineTo(x+w-r, y); ctx.quadraticCurveTo(x+w, y, x+w, y+r);
  ctx.lineTo(x+w, y+h-r); ctx.quadraticCurveTo(x+w, y+h, x+w-r, y+h);
  ctx.lineTo(x+r, y+h); ctx.quadraticCurveTo(x, y+h, x, y+h-r);
  ctx.lineTo(x, y+r); ctx.quadraticCurveTo(x, y, x+r, y);
  ctx.closePath();
}

function roundRectFill(ctx, x, y, w, h, r, color) {
  if (color) ctx.fillStyle = color;
  rrPath(ctx, x, y, w, h, r); ctx.fill();
}

function roundRectStroke(ctx, x, y, w, h, r) {
  rrPath(ctx, x, y, w, h, r); ctx.stroke();
}

function deko(ctx, cx, cy, r, alpha = 0.07) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI*2); ctx.fill();
  ctx.restore();
}

function stripes(ctx, W, H) {
  ctx.save();
  ctx.globalAlpha = 0.055;
  ctx.fillStyle = '#ffffff';
  for (let i = -H; i < W+H; i += 28) {
    ctx.beginPath();
    ctx.moveTo(i,0); ctx.lineTo(i+16,0);
    ctx.lineTo(i+16+H, H); ctx.lineTo(i+H, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawImgFit(ctx, img, x, y, w, h) {
  const r = Math.min(w/img.width, h/img.height);
  const iw = img.width*r, ih = img.height*r;
  ctx.drawImage(img, x+(w-iw)/2, y+(h-ih)/2, iw, ih);
}

function truncCtx(ctx, text, maxW) {
  if (!text) return '-';
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t+'…').width > maxW) t = t.slice(0,-1);
  return t+'…';
}

function fmtTgl(str) {
  if (!str) return '-';
  try { return new Date(str).toLocaleDateString('id-ID',{day:'2-digit',month:'long',year:'numeric'}); }
  catch { return str; }
}

function gv(id) {
  return (document.getElementById(id)?.value||'').trim();
}

// ── DOWNLOAD ──
function downloadKartu(format) {
  renderKartu();
  const canvas = document.getElementById('kanvasKartu');
  const mime = format==='png' ? 'image/png' : 'image/jpeg';
  const ext  = format==='png' ? 'png' : 'jpg';
  const nama = (kartuState.anggota?.nama||'anggota').replace(/\s+/g,'_');
  const link = document.createElement('a');
  link.download = `kartu_pramuka_${nama}.${ext}`;
  link.href = canvas.toDataURL(mime, 0.95);
  link.click();
  showToast(`Kartu berhasil diunduh (${format.toUpperCase()})`, 'success');
}

function downloadKartuTerpisah(sisi) {
  // Download hanya sisi depan atau belakang saja dengan ukuran KTP murni
  const offscreen = document.createElement('canvas');
  offscreen.width = KW; offscreen.height = KH;
  const ctx2 = offscreen.getContext('2d');
  const t = TEMAS[kartuState.tema];
  const a = kartuState.anggota;

  if (sisi === 'depan') {
    clipRR(ctx2, 0, 0, KW, KH, 18);
    drawDepan(ctx2, t, a, KW, KH);
  } else {
    clipRR(ctx2, 0, 0, KW, KH, 18);
    drawBelakang(ctx2, t, a, KW, KH);
  }

  const nama = (a?.nama||'anggota').replace(/\s+/g,'_');
  const link = document.createElement('a');
  link.download = `kartu_${sisi}_${nama}.png`;
  link.href = offscreen.toDataURL('image/png', 1.0);
  link.click();
  showToast(`Kartu ${sisi} diunduh!`, 'success');
}

function cetakKartu() {
  renderKartu();
  const dataURL = document.getElementById('kanvasKartu').toDataURL('image/png');
  const win = window.open('', '_blank');
  win.document.write(`<!DOCTYPE html><html><head><title>Cetak Kartu Anggota</title>
  <style>
    @page { size: A4; margin: 10mm; }
    body { margin:0; background:#fff; font-family:sans-serif; }
    .wrap { display:flex; flex-direction:column; align-items:center; gap:16px; padding:16px; }
    img { width: 148mm; height: auto; border-radius:8px; box-shadow:0 2px 8px rgba(0,0,0,.15); }
    .note { font-size:10px; color:#999; margin-top:4px; }
    @media print { .note{display:none} img{box-shadow:none} }
  </style></head><body>
  <div class="wrap">
    <img src="${dataURL}" />
    <p class="note">Gunakan gunting mengikuti garis putus-putus</p>
  </div>
  <script>window.onload=()=>window.print();<\/script>
  </body></html>`);
  win.document.close();
}
