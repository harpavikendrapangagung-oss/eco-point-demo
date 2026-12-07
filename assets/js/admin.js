(function () {
  'use strict';
  const KEY = 'ecopoint-admin-demo-v1';
  const AUTH_KEY = 'ecopoint-admin-demo-auth';
  const DEMO_ADMIN = { username: 'admin', password: 'admin123' };
  const DAY_MS = 24 * 60 * 60 * 1000;
  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));

  const DEFAULT_TEMPLATES = [
    { id: 't1', title: 'Ecobrick Botol 600 ml', desc: 'Kumpulkan 2 botol plastik bersih dan padatkan menjadi ecobrick.', target: 2, reward: 20, icon: 'bi-recycle', active: true },
    { id: 't2', title: 'Kantong Plastik Bekas', desc: 'Kumpulkan kantong plastik bekas untuk daur ulang kelas.', target: 3, reward: 35, icon: 'bi-bag', active: true },
    { id: 't3', title: 'Botol Minum Sekali Pakai', desc: 'Ubah botol minum bekas menjadi ecobrick yang rapi.', target: 2, reward: 25, icon: 'bi-cup-straws', active: true },
    { id: 't4', title: 'Sampah Kertas Kelas', desc: 'Pilah kertas bekas dan serahkan ke bank sampah sekolah.', target: 4, reward: 40, icon: 'bi-file-earmark-richtext', active: true },
    { id: 't5', title: 'Ecobrick Gelas Plastik', desc: 'Isi gelas plastik dengan plastik kering hingga padat.', target: 3, reward: 30, icon: 'bi-droplet', active: true },
    { id: 't6', title: 'Bersihkan Area Kelas', desc: 'Bantu bersihkan area kelas dari sampah plastik.', target: 2, reward: 18, icon: 'bi-stars', active: true }
  ];

  let state = load();
  let memoryAuth = false;
  if (!localStorage.getItem(KEY)) save();

  function isAuthed() {
    try {
      return sessionStorage.getItem(AUTH_KEY) === '1';
    } catch (error) {
      return memoryAuth;
    }
  }

  function setAuthed(value) {
    memoryAuth = Boolean(value);
    try {
      if (value) sessionStorage.setItem(AUTH_KEY, '1');
      else sessionStorage.removeItem(AUTH_KEY);
    } catch (error) {}
  }

  function uid(prefix) {
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function esc(value) {
    return String(value === undefined || value === null ? '' : value).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[c]);
  }

  function parseDate(value) {
    if (!value) return null;
    const date = new Date(String(value).replace(' ', 'T'));
    return isNaN(date.getTime()) ? null : date;
  }

  function fmtDate(value) {
    const date = parseDate(value);
    if (!date) return '-';
    return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
  }

  function initials(name) {
    return String(name || 'EP').split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join('').toUpperCase();
  }

  function hoursAgo(hours) {
    return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
  }

  function daysFromNow(days) {
    return new Date(Date.now() + days * DAY_MS).toISOString();
  }

  function daysLeft(value) {
    const date = parseDate(value);
    if (!date) return 0;
    return Math.max(0, Math.ceil((date.getTime() - Date.now()) / DAY_MS));
  }

  function evidence(label, color) {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480">' +
      '<rect width="640" height="480" fill="' + color + '"/>' +
      '<circle cx="320" cy="205" r="92" fill="rgba(255,255,255,.18)"/>' +
      '<path d="M260 210c35 8 62 30 78 64 5 11 17 8 22-2 8-16 8-35 0-51-13-26-38-45-68-51-10 20-21 29-32 40Z" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<text x="320" y="350" text-anchor="middle" font-family="Arial, sans-serif" font-size="30" font-weight="700" fill="#fff">' + label + '</text>' +
      '<text x="320" y="382" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" fill="rgba(255,255,255,.8)">Bukti demo ecobrick</text>' +
      '</svg>';
    return {
      name: label.toLowerCase().replace(/\s+/g, '-') + '.svg',
      type: 'image/svg+xml',
      url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    };
  }

  function makeMedia(label, color) {
    return evidence(label, color);
  }

  function seed() {
    const templates = DEFAULT_TEMPLATES.map((template) => ({ ...template }));
    const users = [
      { id: 'u1', name: 'Budi Santoso', absen: '01', kelas: 'X', jurusan: 'RPL', nisn: '12345678', username: 'budi', password: '123456', points: 125, role: 'user' },
      { id: 'u2', name: 'Siti Aminah', absen: '02', kelas: 'X', jurusan: 'TKJ', nisn: '23456789', username: 'siti', password: '123456', points: 120, role: 'user' },
      { id: 'u3', name: 'Raka Pratama', absen: '03', kelas: 'XI', jurusan: 'DKV', nisn: '34567890', username: 'raka', password: '123456', points: 60, role: 'user' }
    ];
    const quests = [
      {
        id: 'q1', template: { ...templates[0] }, status: 'submitted', progress: 2,
        media: [makeMedia('Ecobrick Botol', '#1f9d72'), makeMedia('Bukti Padat', '#2f80ed')],
        claimant: 'siti', createdAt: hoursAgo(50), claimedAt: hoursAgo(48), dueAt: daysFromNow(5),
        submittedAt: hoursAgo(2), approvedAt: null, deductedAt: null, deductedBy: null, note: ''
      },
      {
        id: 'q2', template: { ...templates[1] }, status: 'submitted', progress: 3,
        media: [makeMedia('Kantong Plastik', '#8b5cf6'), makeMedia('Hasil Pilah', '#f59e0b')],
        claimant: 'budi', createdAt: hoursAgo(30), claimedAt: hoursAgo(28), dueAt: daysFromNow(5),
        submittedAt: hoursAgo(1), approvedAt: null, deductedAt: null, deductedBy: null, note: ''
      },
      {
        id: 'q3', template: { ...templates[4] }, status: 'claimed', progress: 1,
        media: [makeMedia('Gelas Plastik', '#0ea5e9')],
        claimant: 'raka', createdAt: hoursAgo(20), claimedAt: hoursAgo(18), dueAt: daysFromNow(4),
        submittedAt: null, approvedAt: null, deductedAt: null, deductedBy: null, note: ''
      },
      {
        id: 'q4', template: { ...templates[3] }, status: 'approved', progress: 4,
        media: [makeMedia('Kertas Kelas', '#16a34a'), makeMedia('Bank Sampah', '#0d9488')],
        claimant: 'budi', createdAt: hoursAgo(80), claimedAt: hoursAgo(76), dueAt: daysFromNow(2),
        submittedAt: hoursAgo(30), approvedAt: hoursAgo(24), deductedAt: null, deductedBy: null, note: 'Kepadatan bagus, lanjutkan.'
      },
      {
        id: 'q5', template: { ...templates[2] }, status: 'available', progress: 0,
        media: [], claimant: null, createdAt: hoursAgo(6), claimedAt: null, dueAt: null,
        submittedAt: null, approvedAt: null, deductedAt: null, deductedBy: null, note: ''
      },
      {
        id: 'q6', template: { ...templates[5] }, status: 'available', progress: 0,
        media: [], claimant: null, createdAt: hoursAgo(4), claimedAt: null, dueAt: null,
        submittedAt: null, approvedAt: null, deductedAt: null, deductedBy: null, note: ''
      }
    ];
    const logs = [
      { id: 'l1', userId: 'u1', delta: 40, note: 'Quest Sampah Kertas Kelas disetujui', source: 'approval', createdAt: hoursAgo(24) },
      { id: 'l2', userId: 'u2', delta: 30, note: 'Hadiah quest minggu lalu', source: 'approval', createdAt: hoursAgo(40) },
      { id: 'l3', userId: 'u1', delta: 20, note: 'Bonus kebersihan kelas', source: 'admin', createdAt: hoursAgo(60) },
      { id: 'l4', userId: 'u3', delta: 60, note: 'Poin awal siswa', source: 'admin', createdAt: hoursAgo(90) },
      { id: 'l5', userId: 'u2', delta: 90, note: 'Poin awal siswa', source: 'admin', createdAt: hoursAgo(90) }
    ];
    return { users, quests, logs, templates, settings: { quest_min: 3, quest_max: 5 } };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.quests)) {
          if (!Array.isArray(parsed.logs)) parsed.logs = [];
          if (!Array.isArray(parsed.templates) || !parsed.templates.length) parsed.templates = DEFAULT_TEMPLATES.map((template) => ({ ...template }));
          if (!parsed.settings) parsed.settings = { quest_min: 3, quest_max: 5 };
          parsed.quests.forEach((quest) => {
            if (!Array.isArray(quest.media)) quest.media = [];
            if (!quest.template) quest.template = { ...DEFAULT_TEMPLATES[0] };
          });
          return parsed;
        }
      }
    } catch (error) {}
    return seed();
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (error) {
      toast('Penyimpanan browser penuh. Data demo mungkin tidak tersimpan.', 'error');
    }
  }

  function addPoints(user, delta) {
    if (!user) return;
    user.points = Math.max(0, Number(user.points || 0) + Number(delta || 0));
  }

  function addLog(userId, delta, note, source) {
    state.logs.unshift({
      id: uid('l'), userId: userId, delta: Number(delta), note: note,
      source: source || 'admin', createdAt: new Date().toISOString()
    });
  }

  function toast(message, type) {
    const stack = $('#toastStack');
    if (!stack) return;
    const item = document.createElement('div');
    item.className = 'toast-item' + (type === 'error' ? ' is-error' : '');
    item.innerHTML = '<i class="bi ' + (type === 'error' ? 'bi-exclamation-circle' : 'bi-check-circle') + '"></i><span class="small fw-semibold">' + esc(message) + '</span>';
    stack.appendChild(item);
    window.setTimeout(() => {
      item.style.opacity = '0';
      item.style.transform = 'translateX(20px)';
      item.style.transition = 'all .3s ease';
      window.setTimeout(() => item.remove(), 320);
    }, 3200);
  }

  function showError(node, message) {
    if (!node) return;
    node.textContent = message;
    node.classList.remove('d-none');
  }

  function clearError(node) {
    if (!node) return;
    node.textContent = '';
    node.classList.add('d-none');
  }

  function currentRoute() {
    const hash = (location.hash || '#dashboard').replace(/^#/, '');
    const parts = hash.split('/');
    return { section: parts[0] || 'dashboard', id: parts[1] || null };
  }

  function statusBadge(status) {
    const labels = {
      available: 'Tersedia', claimed: 'Berjalan', submitted: 'Menunggu ACC',
      approved: 'Disetujui', rejected: 'Ditolak', expired: 'Kedaluwarsa'
    };
    return '<span class="status-badge status-' + esc(status) + '">' + esc(labels[status] || status) + '</span>';
  }

  function rewardBadge(points) {
    return '<span class="detail-reward"><img class="coin coin-sm" src="assets/img/ecopoint.svg" alt=""> +' + esc(points) + ' ECOPOINT</span>';
  }

  function deadlineText(quest) {
    if (quest.status === 'claimed' && quest.dueAt) return 'Sisa ' + daysLeft(quest.dueAt) + ' hari · batas ' + fmtDate(quest.dueAt);
    if (quest.status === 'expired') return 'Kedaluwarsa ' + fmtDate(quest.expiredAt || quest.dueAt) + (quest.deductedAt ? ' · poin dipotong' : '');
    if (quest.status === 'approved') {
      if (quest.deductedAt) return 'Poin dipotong ' + fmtDate(quest.deductedAt);
      return 'Menunggu potong manual · otomatis setelah 48 jam';
    }
    if (quest.deductedAt) return 'Poin dipotong ' + fmtDate(quest.deductedAt);
    return '';
  }

  function deadlineHtml(quest) {
    const text = deadlineText(quest);
    if (!text) return '';
    const danger = quest.status === 'expired' || (quest.status === 'claimed' && daysLeft(quest.dueAt) <= 1);
    return '<div class="deadline-note' + (danger ? ' is-danger' : '') + '"><i class="bi ' + (danger ? 'bi-exclamation-triangle' : 'bi-clock-history') + ' me-1"></i>' + esc(text) + '</div>';
  }

  function mediaTile(media) {
    const isVideo = String(media.type || '').startsWith('video');
    const url = media.url || media.path || 'assets/img/ecopoint.svg';
    const inner = isVideo
      ? '<video src="' + esc(url) + '" controls playsinline></video>'
      : '<img src="' + esc(url) + '" alt="' + esc(media.name) + '">';
    return '<div class="col-6 col-md-4"><div class="media-thumb">' + inner +
      '<span class="media-type">' + (isVideo ? 'VIDEO' : 'FOTO') + '</span></div>' +
      '<div class="media-caption mt-1" title="' + esc(media.name) + '">' + esc(media.name) + '</div></div>';
  }

  function brand() {
    return '<a class="brand" href="#dashboard"><span class="brand-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21c-6-2-8-7-6-12 5 .5 9 3 10 8 .6 3-1.5 3.5-4 4Z"/><path d="M7 10c3 2 5 5 6 10"/></svg></span><span class="brand-text"><strong>EcoPoint</strong><small>Digital Ecobrick</small></span></a>';
  }

  function adminLoginView() {
    return '<div class="auth-wrap"><div class="auth-card">' +
      '<section class="auth-visual">' + brand() +
        '<h2 class="auth-tagline">Area <span>Administrator</span> EcoPoint.</h2>' +
        '<p class="auth-note">Masuk untuk memverifikasi quest, mengelola siswa, dan mengatur ECOPOINT.</p>' +
        '<img class="coin coin-lg" src="assets/img/ecopoint.svg" alt="Koin ECOPOINT">' +
        '<div class="d-flex gap-2 mt-4 flex-wrap"><span class="demo-chip"><i class="bi bi-shield-lock"></i> Panel Admin</span><span class="demo-chip"><i class="bi bi-database-check"></i> Data Simulasi</span></div>' +
      '</section>' +
      '<section class="auth-form">' +
        '<div class="d-flex justify-content-between align-items-start"><div><h1>Login Admin</h1><p class="subtitle">Akses verifikasi dan pengelolaan ECOPOINT.</p></div><img class="coin coin-sm" src="assets/img/ecopoint.svg" alt=""></div>' +
        '<div class="section-divider"></div>' +
        '<form id="adminLoginForm" novalidate>' +
          '<div class="mb-3"><label class="field-label" for="adminUsername">Username</label><div class="input-icon"><i class="bi bi-person"></i><input class="form-control-eco" id="adminUsername" type="text" placeholder="admin" autocomplete="username" required></div></div>' +
          '<div class="mb-3"><label class="field-label" for="adminPassword">Password</label><div class="input-icon"><i class="bi bi-lock"></i><input class="form-control-eco" id="adminPassword" type="password" placeholder="Kata sandi" autocomplete="current-password" required><button class="password-toggle" type="button" id="toggleAdminPassword" aria-label="Tampilkan password" aria-pressed="false"><i class="bi bi-eye"></i></button></div></div>' +
          '<div class="alert alert-danger py-2 small d-none" id="adminLoginError"></div>' +
          '<button class="btn btn-eco w-100" type="submit"><i class="bi bi-box-arrow-in-right me-1"></i> Masuk ke Panel Admin</button>' +
        '</form>' +
        '<div class="text-muted-eco small mt-3">Demo: <strong>admin</strong> / <strong>admin123</strong></div>' +
      '</section>' +
    '</div></div>';
  }

  function nav(active) {
    const links = [
      ['dashboard', 'Dashboard'], ['users', 'Data User'], ['quests', 'Kelola Quest'],
      ['approvals', 'Verifikasi'], ['points', 'ECOPOINT']
    ];
    return '<nav class="admin-nav fade-up">' + links.map((link) =>
      '<a class="' + (active === link[0] ? 'active' : '') + '" href="#' + link[0] + '">' + link[1] + '</a>'
    ).join('') + '</nav>';
  }

  function topbar(section) {
    const titles = {
      dashboard: ['Dashboard Admin', 'Pantau siswa, quest & verifikasi'],
      users: ['Data User', 'Data siswa & history'],
      quests: ['Kelola Quest', 'Quest, hadiah & randomizer'],
      approvals: ['Verifikasi Quest', 'Periksa kepadatan ecobrick'],
      points: ['Kelola ECOPOINT', 'Tambah / kurangi manual']
    };
    const title = titles[section] || titles.dashboard;
    return '<div class="topbar fade-up"><div class="d-flex align-items-center gap-3">' + brand() +
      '<div class="d-none d-md-block ps-3 border-start"><div class="fw-bold small" id="topTitle">' + esc(title[0]) + '</div><div class="text-muted-eco" style="font-size:.72rem" id="topSubtitle">' + esc(title[1]) + '</div></div></div>' +
      '<div class="topbar-actions"><div class="text-end d-none d-sm-block"><div class="fw-bold small" id="topName">Admin EcoPoint</div><div class="text-muted-eco" style="font-size:.7rem" id="topRole">Administrator · Demo</div></div><div class="avatar" id="topInitial">AD</div><button class="icon-btn" type="button" data-bs-toggle="offcanvas" data-bs-target="#appMenu" aria-controls="appMenu" aria-label="Buka menu"><i class="bi bi-list"></i></button></div></div>' +
      '<button class="menu-btn" type="button" data-bs-toggle="offcanvas" data-bs-target="#appMenu" aria-controls="appMenu" aria-label="Buka menu cepat"><i class="bi bi-grid-3x3-gap"></i></button>';
  }

  function menu() {
    return '<div class="offcanvas offcanvas-end offcanvas-eco" tabindex="-1" id="appMenu" aria-labelledby="appMenuLabel"><div class="offcanvas-header"><div><h5 class="offcanvas-title fw-bold" id="appMenuLabel">Menu Admin</h5><span class="text-muted-eco" style="font-size:.74rem">EcoPoint · Area Administrator</span></div><button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Tutup"></button></div><div class="offcanvas-body"><a class="offcanvas-link" href="#dashboard"><i class="bi bi-speedometer2"></i> Dashboard</a><a class="offcanvas-link" href="#users"><i class="bi bi-people"></i> Data User</a><a class="offcanvas-link" href="#quests"><i class="bi bi-list-check"></i> Kelola Quest</a><a class="offcanvas-link" href="#approvals"><i class="bi bi-check2-square"></i> Verifikasi Quest</a><a class="offcanvas-link" href="#points"><i class="bi bi-coin"></i> Kelola ECOPOINT</a><div class="section-divider"></div><a class="offcanvas-link" href="index.html"><i class="bi bi-arrow-left-right"></i> Mode Siswa</a><a class="offcanvas-link is-danger" href="#" data-admin-logout><i class="bi bi-box-arrow-right"></i> Log Out</a></div></div>';
  }

  function dashboardView() {
    const pending = state.quests.filter((quest) => quest.status === 'submitted').sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
    const stats = {
      users: state.users.length,
      active: state.quests.filter((quest) => quest.status === 'claimed').length,
      pending: pending.length,
      points: state.users.reduce((total, user) => total + Number(user.points || 0), 0)
    };
    const recent = pending.slice(0, 4).map((quest) => {
      const user = state.users.find((item) => item.username === quest.claimant);
      return '<a class="list-group-item list-group-item-action bg-transparent border-0 d-flex justify-content-between align-items-center" href="#approvals">' +
        '<span><strong class="d-block">' + esc(quest.template.title) + '</strong><span class="text-muted-eco small">' + esc(user ? user.name : 'Siswa') + ' · ' + esc(quest.progress) + '/' + esc(quest.template.target) + ' ecobrick</span></span>' + statusBadge(quest.status) + '</a>';
    }).join('');
    return '<main class="page-wrap">' + nav('dashboard') +
      '<div class="fade-up"><h1 class="h2 fw-bold mb-1">Dashboard Admin</h1><p class="text-muted-eco">Pantau siswa, quest, dan proses verifikasi ecobrick.</p></div>' +
      '<section class="row g-3 mt-2 stagger">' +
        '<div class="col-6 col-lg-3"><div class="stat-card"><div class="d-flex justify-content-between align-items-start"><div><div class="stat-value">' + esc(stats.users) + '</div><div class="stat-label">Siswa terdaftar</div></div><span class="stat-icon"><i class="bi bi-people"></i></span></div></div></div>' +
        '<div class="col-6 col-lg-3"><div class="stat-card"><div class="d-flex justify-content-between align-items-start"><div><div class="stat-value">' + esc(stats.active) + '</div><div class="stat-label">Quest berjalan</div></div><span class="stat-icon"><i class="bi bi-list-check"></i></span></div></div></div>' +
        '<div class="col-6 col-lg-3"><div class="stat-card"><div class="d-flex justify-content-between align-items-start"><div><div class="stat-value">' + esc(stats.pending) + '</div><div class="stat-label">Menunggu ACC</div></div><span class="stat-icon"><i class="bi bi-hourglass-split"></i></span></div></div></div>' +
        '<div class="col-6 col-lg-3"><div class="stat-card"><div class="d-flex justify-content-between align-items-start"><div><div class="stat-value">' + esc(stats.points) + '</div><div class="stat-label">Total ECOPOINT</div></div><span class="stat-icon"><img class="coin coin-sm" src="assets/img/ecopoint.svg" alt=""></span></div></div></div>' +
      '</section>' +
      '<div class="row g-3 mt-1"><div class="col-lg-7"><div class="soft-card p-3 p-md-4 fade-up" style="--delay:.1s"><div class="d-flex justify-content-between align-items-center"><h5 class="fw-bold mb-0">Verifikasi Terbaru</h5><a class="link-eco small" href="#approvals">Lihat semua</a></div><div class="mt-3" id="recentSubmissions">' +
        (recent ? '<div class="list-group list-group-flush">' + recent + '</div>' : '<div class="empty-state"><i class="bi bi-inbox"></i><p class="text-muted-eco small mb-0">Belum ada quest yang menunggu verifikasi.</p></div>') +
      '</div></div></div><div class="col-lg-5"><div class="soft-card p-3 p-md-4 fade-up" style="--delay:.16s"><h5 class="fw-bold mb-3">Aksi Cepat</h5><div class="d-grid gap-2"><a class="btn btn-eco-outline text-start" href="#users"><i class="bi bi-people me-2"></i> Lihat data & history siswa</a><a class="btn btn-eco-outline text-start" href="#quests"><i class="bi bi-sliders me-2"></i> Atur quest & hadiah</a><a class="btn btn-gold text-start" href="#points"><i class="bi bi-coin me-2"></i> Tambah / kurangi ECOPOINT</a></div></div></div></div>' +
      '</main>';
  }

  function usersView() {
    const rows = state.users.map((user) =>
      '<tr>' +
        '<td><div class="d-flex align-items-center gap-2"><span class="avatar" style="width:36px;height:36px;border-radius:11px">' + esc(initials(user.name)) + '</span><div><div class="fw-bold small">' + esc(user.name) + '</div><div class="text-muted-eco" style="font-size:.7rem">@' + esc(user.username) + '</div></div></div></td>' +
        '<td class="small">' + esc(user.absen) + '</td><td class="small">' + esc(user.kelas) + '</td><td class="small">' + esc(user.jurusan) + '</td><td class="small">' + esc(user.nisn) + '</td>' +
        '<td><span class="point-pill"><img class="coin coin-sm" src="assets/img/ecopoint.svg" alt=""> ' + esc(user.points) + '</span></td>' +
        '<td class="text-nowrap"><button class="btn btn-eco-outline btn-sm" data-history="' + esc(user.id) + '" data-name="' + esc(user.name) + '" data-bs-toggle="modal" data-bs-target="#historyModal">History</button> <a class="btn btn-eco btn-sm" href="#points/' + esc(user.id) + '">Poin</a> <button class="btn btn-gold btn-sm" data-reset="' + esc(user.id) + '" data-name="' + esc(user.name) + '" data-bs-toggle="modal" data-bs-target="#resetModal">Reset Password</button></td>' +
      '</tr>'
    ).join('');
    return '<main class="page-wrap">' + nav('users') +
      '<div class="fade-up"><h1 class="h2 fw-bold mb-1">Data User</h1><p class="text-muted-eco">Admin dapat melihat data siswa, history quest, dan riwayat poin.</p></div>' +
      '<div class="soft-card p-3 p-md-4 mt-4 fade-up" style="--delay:.06s"><div class="table-responsive"><table class="table-eco"><thead><tr><th>Siswa</th><th>Absen</th><th>Kelas</th><th>Jurusan</th><th>NISN</th><th>ECOPOINT</th><th>Aksi</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
      '</main>' +
      '<div class="modal fade modal-eco" id="historyModal" tabindex="-1" aria-hidden="true"><div class="modal-dialog modal-dialog-scrollable"><div class="modal-content"><div class="modal-header"><h5 class="modal-title fw-bold" id="historyTitle">History Siswa</h5><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button></div><div class="modal-body" id="historyContent"></div><div class="modal-footer"><button type="button" class="btn btn-eco-outline" data-bs-dismiss="modal">Tutup</button></div></div></div></div>' +
      '<div class="modal fade modal-eco" id="resetModal" tabindex="-1" aria-hidden="true"><div class="modal-dialog modal-dialog-centered"><div class="modal-content"><form id="resetForm"><div class="modal-header"><h5 class="modal-title fw-bold">Reset Password Siswa</h5><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button></div><div class="modal-body"><input type="hidden" id="resetUserId"><p class="text-muted-eco small mb-3">Password baru untuk <strong id="resetUserName">Siswa</strong>. Minimal 6 karakter.</p><div class="mb-3"><label class="field-label" for="resetPassword">Password Baru</label><input class="form-control-eco" id="resetPassword" type="password" minlength="6" autocomplete="new-password" required></div><div class="mb-3"><label class="field-label" for="resetConfirmPassword">Konfirmasi Password</label><input class="form-control-eco" id="resetConfirmPassword" type="password" minlength="6" autocomplete="new-password" required></div><div class="alert alert-danger py-2 small d-none" id="resetError"></div></div><div class="modal-footer"><button type="button" class="btn btn-eco-outline" data-bs-dismiss="modal">Batal</button><button type="submit" class="btn btn-gold">Simpan Password</button></div></form></div></div></div>';
  }

  function questsView() {
    const settings = state.settings;
    const rows = state.templates.map((template) =>
      '<tr><td><span class="quest-icon"><i class="bi ' + esc(template.icon) + '"></i></span></td>' +
        '<td><div class="fw-bold small">' + esc(template.title) + '</div><div class="text-muted-eco" style="font-size:.7rem">' + esc(template.desc) + '</div></td>' +
        '<td class="small">' + esc(template.target) + ' ecobrick</td>' +
        '<td class="small"><span class="point-pill"><img class="coin coin-sm" src="assets/img/ecopoint.svg" alt=""> ' + esc(template.reward) + '</span></td>' +
        '<td><span class="status-badge ' + (template.active ? 'status-approved' : 'status-rejected') + '">' + (template.active ? 'Aktif' : 'Nonaktif') + '</span></td>' +
        '<td class="text-nowrap"><button class="btn btn-eco-outline btn-sm" data-edit-template="' + esc(template.id) + '" data-bs-toggle="modal" data-bs-target="#templateModal">Edit</button></td></tr>'
    ).join('');
    return '<main class="page-wrap">' + nav('quests') +
      '<div class="d-flex justify-content-between align-items-end gap-3 flex-wrap fade-up"><div><h1 class="h2 fw-bold mb-1">Kelola Quest</h1><p class="text-muted-eco mb-0">Atur judul bahasa Inggris, target ecobrick, hadiah, dan jumlah quest random.</p></div><button class="btn btn-eco btn-sm" id="addTemplateBtn" data-bs-toggle="modal" data-bs-target="#templateModal"><i class="bi bi-plus-circle me-1"></i> Tambah Quest</button></div>' +
      '<div class="row g-3 mt-3"><div class="col-lg-4"><div class="soft-card p-3 p-md-4 fade-up" style="--delay:.06s"><h5 class="fw-bold">Randomizer Quest</h5><p class="text-muted-eco small">Jumlah quest yang ditampilkan antara minimal dan maksimal.</p><form id="questSettingsForm"><div class="row g-2"><div class="col-6"><label class="field-label" for="settingMin">Minimal</label><input class="form-control-eco" type="number" id="settingMin" min="1" max="5" value="' + esc(settings.quest_min) + '"></div><div class="col-6"><label class="field-label" for="settingMax">Maksimal</label><input class="form-control-eco" type="number" id="settingMax" min="1" max="5" value="' + esc(settings.quest_max) + '"></div></div><button class="btn btn-eco-outline w-100 mt-3" type="submit">Simpan Pengaturan</button></form><button class="btn btn-gold w-100 mt-2" id="generatePoolBtn"><i class="bi bi-shuffle me-1"></i> Acak Ulang Pool</button></div></div>' +
      '<div class="col-lg-8"><div class="soft-card p-3 p-md-4 fade-up" style="--delay:.12s"><h5 class="fw-bold mb-3">Template Quest</h5><div class="table-responsive"><table class="table-eco"><thead><tr><th></th><th>Quest</th><th>Target</th><th>Hadiah</th><th>Status</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></div></div></div>' +
      '</main>' +
      '<div class="modal fade modal-eco" id="templateModal" tabindex="-1" aria-hidden="true"><div class="modal-dialog modal-dialog-centered"><div class="modal-content"><form id="templateForm"><div class="modal-header"><h5 class="modal-title fw-bold">Form Template Quest</h5><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button></div><div class="modal-body"><input type="hidden" id="templateId"><div class="mb-3"><label class="field-label" for="templateTitle">Judul (Bahasa Inggris)</label><input class="form-control-eco" id="templateTitle" required></div><div class="mb-3"><label class="field-label" for="templateDesc">Deskripsi</label><textarea class="form-control-eco" id="templateDesc" rows="2" required></textarea></div><div class="row g-3"><div class="col-6"><label class="field-label" for="templateTarget">Target Ecobrick</label><input class="form-control-eco" type="number" id="templateTarget" min="1" value="3"></div><div class="col-6"><label class="field-label" for="templateReward">Hadiah ECOPOINT</label><input class="form-control-eco" type="number" id="templateReward" min="0" value="25"></div></div><div class="mb-3 mt-3"><label class="field-label" for="templateIcon">Icon Bootstrap</label><input class="form-control-eco" id="templateIcon" value="bi-recycle"></div><div class="form-check"><input class="form-check-input" type="checkbox" id="templateActive" checked><label class="form-check-label small fw-semibold" for="templateActive">Aktif digunakan</label></div></div><div class="modal-footer"><button type="button" class="btn btn-eco-outline" data-bs-dismiss="modal">Batal</button><button type="submit" class="btn btn-eco">Simpan</button></div></form></div></div></div>';
  }

  function approvalsView() {
    const submissions = state.quests.filter((quest) => quest.status === 'submitted').sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
    const content = submissions.length
      ? '<div class="row g-3 stagger">' + submissions.map((quest, index) => {
          const user = state.users.find((item) => item.username === quest.claimant);
          return '<div class="col-md-6"><div class="soft-card p-3 fade-up" style="--i:' + index + '"><div class="d-flex justify-content-between align-items-start"><div><h6 class="fw-bold mb-1">' + esc(quest.template.title) + '</h6><span class="text-muted-eco small">' + esc(user ? user.name : 'Siswa') + ' · ' + esc(quest.progress) + '/' + esc(quest.template.target) + ' ecobrick</span></div>' + statusBadge(quest.status) + '</div>' + deadlineHtml(quest) + '<div class="row g-2 mt-3">' + (quest.media.length ? quest.media.map(mediaTile).join('') : '<div class="col-12 text-muted-eco small">Tidak ada file bukti.</div>') + '</div><textarea class="form-control-eco mt-3" rows="2" id="note-' + esc(quest.id) + '" placeholder="Catatan untuk siswa (opsional)"></textarea><div class="d-flex gap-2 mt-3"><button class="btn btn-eco flex-fill" data-approve="' + esc(quest.id) + '"><i class="bi bi-check-lg me-1"></i> Setujui</button><button class="btn btn-eco-outline flex-fill" data-reject="' + esc(quest.id) + '"><i class="bi bi-x-lg me-1"></i> Tolak</button></div></div></div>';
        }).join('') + '</div>'
      : '<div class="empty-state fade-up"><i class="bi bi-check2-square"></i><h6 class="fw-bold mt-2">Semua sudah diverifikasi</h6><p class="text-muted-eco small mb-0">Belum ada quest yang menunggu persetujuan.</p></div>';
    return '<main class="page-wrap">' + nav('approvals') +
      '<div class="d-flex justify-content-between align-items-end gap-3 flex-wrap fade-up"><div><h1 class="h2 fw-bold mb-1">Verifikasi Quest</h1><p class="text-muted-eco mb-0">' + esc(submissions.length) + ' menunggu verifikasi</p></div><span class="demo-chip"><i class="bi bi-shield-check"></i> Cek kepadatan ecobrick</span></div>' +
      '<section class="mt-3">' + content + '</section></main>';
  }

  function pointsView(route) {
    const selected = state.users.find((user) => user.id === route.id) || state.users[0];
    if (!selected) return '<main class="page-wrap">' + nav('points') + '<div class="empty-state mt-4"><i class="bi bi-people"></i><h6 class="fw-bold mt-2">Belum ada siswa</h6><p class="text-muted-eco small mb-0">Tambahkan data siswa terlebih dahulu.</p></div></main>';
    const userOptions = state.users.map((user) =>
      '<option value="' + esc(user.id) + '"' + (user.id === selected.id ? ' selected' : '') + '>' + esc(user.name) + ' · ' + esc(user.kelas) + '</option>'
    ).join('');
    const logs = state.logs.filter((log) => log.userId === selected.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const logHtml = logs.length
      ? logs.map((log) => '<div class="d-flex justify-content-between small border-bottom py-2"><span>' + esc(log.note || 'Perubahan poin') + '<div class="text-muted-eco" style="font-size:.68rem">' + esc(fmtDate(log.createdAt)) + ' · ' + esc(log.source) + '</div></span><strong class="' + (Number(log.delta) >= 0 ? 'text-eco' : 'text-danger') + '">' + (Number(log.delta) >= 0 ? '+' : '') + esc(log.delta) + '</strong></div>').join('')
      : '<p class="text-muted-eco small mb-0">Belum ada perubahan poin untuk siswa ini.</p>';
    const approved = state.quests.filter((quest) => quest.status === 'approved' && !quest.deductedAt);
    const deductOptions = '<option value="">Pilih quest ACC belum dipotong…</option>' + approved.map((quest) => {
      const user = state.users.find((item) => item.username === quest.claimant);
      return '<option value="' + esc(quest.id) + '" data-user="' + esc(user ? user.id : '') + '" data-reward="' + esc(quest.template.reward) + '">' + esc(user ? user.name : 'Siswa') + ' · ' + esc(quest.template.title) + ' · ' + esc(quest.template.reward) + ' EP</option>';
    }).join('');
    return '<main class="page-wrap">' + nav('points') +
      '<div class="fade-up"><h1 class="h2 fw-bold mb-1">Kelola ECOPOINT</h1><p class="text-muted-eco">Perubahan poin dilakukan manual oleh admin. Quest ACC dipotong manual dalam 48 jam atau otomatis oleh sistem.</p></div>' +
      '<div class="row g-3 mt-3"><div class="col-lg-5"><div class="soft-card p-3 p-md-4 fade-up" style="--delay:.06s"><h5 class="fw-bold">Perbarui Poin Siswa</h5><form id="pointForm"><div class="mb-3"><label class="field-label" for="pointUserSelect">Pilih Siswa</label><select class="form-control-eco" id="pointUserSelect">' + userOptions + '</select></div><div class="d-flex align-items-center gap-3 mb-3"><img class="coin coin-lg" src="assets/img/ecopoint.svg" alt=""><div><div class="stat-label">Saldo saat ini</div><div class="stat-value" id="pointBalance">' + esc(selected.points) + '</div></div></div><div class="mb-3"><label class="field-label">Jenis Perubahan</label><div class="d-flex gap-3 flex-wrap"><div class="form-check"><input class="form-check-input" type="radio" name="pointMode" id="modeAdd" value="add" checked><label class="form-check-label small fw-semibold" for="modeAdd">Tambah poin</label></div><div class="form-check"><input class="form-check-input" type="radio" name="pointMode" id="modeMinus" value="minus"><label class="form-check-label small fw-semibold" for="modeMinus">Kurangi poin</label></div></div></div><div class="mb-3"><label class="field-label" for="pointAmount">Jumlah</label><div class="point-stepper"><button type="button" id="pointMinus">−</button><input type="number" id="pointAmount" min="1" value="10"><button type="button" id="pointPlus">+</button></div></div><div class="mb-3"><label class="field-label" for="pointNote">Catatan</label><input class="form-control-eco" id="pointNote" placeholder="Contoh: Hadiah quest disetujui"></div><button class="btn btn-gold w-100" type="submit"><i class="bi bi-coin me-1"></i> Simpan Perubahan</button></form></div></div>' +
      '<div class="col-lg-7"><div class="soft-card p-3 p-md-4 fade-up" style="--delay:.12s"><h5 class="fw-bold mb-3">Riwayat Perubahan Poin</h5><div id="pointLog">' + logHtml + '</div></div></div></div>' +
      '<div class="soft-card p-3 p-md-4 mt-3 fade-up" style="--delay:.2s"><h5 class="fw-bold">Potong Quest yang Disetujui</h5><p class="text-muted-eco small">Pilih quest ACC yang belum dipotong. Sistem memotong otomatis setelah 48 jam.</p><form id="deductForm" class="row g-2 align-items-end"><div class="col-md-6"><label class="field-label" for="deductQuestSelect">Quest ACC belum dipotong</label><select class="form-control-eco" id="deductQuestSelect">' + deductOptions + '</select></div><div class="col-md-2"><div class="stat-label">Hadiah</div><div class="fw-bold" id="deductReward">-</div></div><div class="col-md-4"><label class="field-label" for="deductNote">Catatan</label><input class="form-control-eco" id="deductNote" placeholder="Potongan quest disetujui"></div><div class="col-12"><button class="btn btn-gold" type="submit"><i class="bi bi-scissors me-1"></i> Potong ECOPOINT</button></div></form></div></main>';
  }

  function paintPointUser(user) {
    if (!user) return;
    const balance = $('#pointBalance');
    if (balance) balance.textContent = user.points;
    const logs = state.logs.filter((log) => log.userId === user.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const wrap = $('#pointLog');
    if (!wrap) return;
    wrap.innerHTML = logs.length
      ? logs.map((log) => '<div class="d-flex justify-content-between small border-bottom py-2"><span>' + esc(log.note || 'Perubahan poin') + '<div class="text-muted-eco" style="font-size:.68rem">' + esc(fmtDate(log.createdAt)) + ' · ' + esc(log.source) + '</div></span><strong class="' + (Number(log.delta) >= 0 ? 'text-eco' : 'text-danger') + '">' + (Number(log.delta) >= 0 ? '+' : '') + esc(log.delta) + '</strong></div>').join('')
      : '<p class="text-muted-eco small mb-0">Belum ada perubahan poin untuk siswa ini.</p>';
  }

  function openHistory(userId) {
    const user = state.users.find((item) => item.id === userId);
    const content = $('#historyContent');
    if (!user || !content) return;
    const title = $('#historyTitle');
    if (title) title.textContent = 'History · ' + user.name;
    const quests = state.quests.filter((quest) => quest.claimant === user.username).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const logs = state.logs.filter((log) => log.userId === user.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    content.innerHTML =
      '<h6 class="fw-bold mt-2">Data Siswa</h6>' +
      '<div class="small">Absen ' + esc(user.absen) + ' · Kelas ' + esc(user.kelas) + ' · ' + esc(user.jurusan) + ' · NISN ' + esc(user.nisn) + '</div>' +
      '<div class="section-divider"></div><h6 class="fw-bold">Quest</h6>' +
      (quests.length ? '<div class="timeline">' + quests.map((quest) => '<div class="timeline-item"><div class="d-flex justify-content-between"><span class="small fw-semibold">' + esc(quest.template.title) + '</span>' + statusBadge(quest.status) + '</div><div class="text-muted-eco" style="font-size:.7rem">' + esc(fmtDate(quest.claimedAt || quest.createdAt)) + ' · ' + esc(quest.progress) + '/' + esc(quest.template.target) + ' ecobrick</div></div>').join('') + '</div>' : '<p class="text-muted-eco small">Belum ada quest.</p>') +
      '<div class="section-divider"></div><h6 class="fw-bold">Riwayat Poin</h6>' +
      (logs.length ? logs.map((log) => '<div class="d-flex justify-content-between small border-bottom py-2"><span>' + esc(log.note || 'Perubahan poin') + '<div class="text-muted-eco" style="font-size:.68rem">' + esc(fmtDate(log.createdAt)) + '</div></span><strong class="' + (Number(log.delta) >= 0 ? 'text-eco' : 'text-danger') + '">' + (Number(log.delta) >= 0 ? '+' : '') + esc(log.delta) + '</strong></div>').join('') : '<p class="text-muted-eco small">Belum ada perubahan poin.</p>');
    bootstrap.Modal.getOrCreateInstance($('#historyModal')).show();
  }

  function openTemplate(templateId) {
    const form = $('#templateForm');
    const template = state.templates.find((item) => item.id === templateId);
    if (!form) return;
    if (!template) {
      form.reset();
      $('#templateId').value = '';
      $('#templateActive').checked = true;
      bootstrap.Modal.getOrCreateInstance($('#templateModal')).show();
      return;
    }
    $('#templateId').value = template.id;
    $('#templateTitle').value = template.title;
    $('#templateDesc').value = template.desc;
    $('#templateTarget').value = template.target;
    $('#templateReward').value = template.reward;
    $('#templateIcon').value = template.icon;
    $('#templateActive').checked = Boolean(template.active);
    bootstrap.Modal.getOrCreateInstance($('#templateModal')).show();
  }

  function decideQuest(id, approved) {
    const quest = state.quests.find((item) => item.id === id);
    if (!quest || quest.status !== 'submitted') return;
    const user = state.users.find((item) => item.username === quest.claimant);
    const noteNode = $('#note-' + id);
    const note = noteNode ? noteNode.value.trim() : '';
    quest.note = note;
    if (approved) {
      quest.status = 'approved';
      quest.approvedAt = new Date().toISOString();
      addPoints(user, quest.template.reward);
      addLog(user ? user.id : '', quest.template.reward, 'Quest ' + quest.template.title + ' disetujui', 'approval');
      toast('Quest disetujui. Potong ECOPOINT dalam 48 jam atau sistem yang memotong otomatis.');
    } else {
      quest.status = 'rejected';
      toast('Quest ditolak.');
    }
    save();
    render();
  }

  function render() {
    const app = $('#app');
    if (!app) return;
    if (!isAuthed()) {
      app.innerHTML = adminLoginView();
      return;
    }
    const route = currentRoute();
    const views = {
      dashboard: dashboardView,
      users: usersView,
      quests: questsView,
      approvals: approvalsView,
      points: () => pointsView(route)
    };
    app.innerHTML = topbar(route.section) + (views[route.section] || dashboardView)() + menu();
  }

  document.addEventListener('click', (event) => {
    if (event.target.closest('#toggleAdminPassword')) {
      const input = $('#adminPassword');
      const button = event.target.closest('#toggleAdminPassword');
      if (!input || !button) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.setAttribute('aria-pressed', show ? 'true' : 'false');
      const icon = $('i', button);
      if (icon) icon.className = show ? 'bi bi-eye-slash' : 'bi bi-eye';
      return;
    }
    if (event.target.closest('[data-admin-logout]')) {
      event.preventDefault();
      setAuthed(false);
      location.hash = '#dashboard';
      return render();
    }
    const approve = event.target.closest('[data-approve]');
    if (approve) return decideQuest(approve.getAttribute('data-approve'), true);
    const reject = event.target.closest('[data-reject]');
    if (reject) return decideQuest(reject.getAttribute('data-reject'), false);
    const history = event.target.closest('[data-history]');
    if (history) return openHistory(history.getAttribute('data-history'));
    const reset = event.target.closest('[data-reset]');
    if (reset) {
      $('#resetUserId').value = reset.getAttribute('data-reset');
      const name = $('#resetUserName');
      if (name) name.textContent = reset.getAttribute('data-name');
      clearError($('#resetError'));
      return;
    }
    const edit = event.target.closest('[data-edit-template]');
    if (edit) return openTemplate(edit.getAttribute('data-edit-template'));
    if (event.target.closest('#addTemplateBtn')) return openTemplate(null);
    if (event.target.closest('#generatePoolBtn')) {
      const active = state.templates.filter((template) => template.active);
      if (!active.length) {
        toast('Aktifkan minimal satu template quest.', 'error');
        return;
      }
      state.quests = state.quests.filter((quest) => quest.status !== 'available');
      const max = Math.max(1, Number(state.settings.quest_max) || 5);
      for (let index = 0; index < max; index += 1) {
        const template = active[index % active.length];
        state.quests.push({
          id: uid('q'), template: { ...template }, status: 'available', progress: 0, media: [],
          claimant: null, createdAt: new Date().toISOString(), claimedAt: null, dueAt: null,
          submittedAt: null, approvedAt: null, deductedAt: null, deductedBy: null, note: ''
        });
      }
      save();
      toast('Pool quest berhasil diacak ulang (' + max + ' quest).');
      return render();
    }
    if (event.target.closest('#pointMinus')) {
      const amount = $('#pointAmount');
      if (amount) amount.value = Math.max(1, (Number(amount.value) || 1) - 1);
      return;
    }
    if (event.target.closest('#pointPlus')) {
      const amount = $('#pointAmount');
      if (amount) amount.value = (Number(amount.value) || 0) + 1;
    }
  });

  document.addEventListener('change', (event) => {
    if (event.target.id === 'pointUserSelect') {
      const user = state.users.find((item) => item.id === event.target.value);
      paintPointUser(user);
    }
    if (event.target.id === 'deductQuestSelect') {
      const quest = state.quests.find((item) => item.id === event.target.value);
      const reward = $('#deductReward');
      const select = $('#pointUserSelect');
      if (!quest) {
        if (reward) reward.textContent = '-';
        return;
      }
      const user = state.users.find((item) => item.username === quest.claimant);
      if (reward) reward.textContent = quest.template.reward + ' ECOPOINT';
      if (select && user) {
        select.value = user.id;
        paintPointUser(user);
      }
    }
  });

  document.addEventListener('submit', (event) => {
    if (event.target.id === 'adminLoginForm') {
      event.preventDefault();
      clearError($('#adminLoginError'));
      const username = $('#adminUsername').value.trim();
      const password = $('#adminPassword').value;
      if (username !== DEMO_ADMIN.username || password !== DEMO_ADMIN.password) {
        showError($('#adminLoginError'), 'Username atau password admin salah.');
        toast('Login admin gagal. Gunakan kredensial demo.', 'error');
        return;
      }
      setAuthed(true);
      location.hash = '#dashboard';
      toast('Selamat datang, Admin EcoPoint!');
      return render();
    }
    if (event.target.id === 'templateForm') {
      event.preventDefault();
      const id = $('#templateId').value || uid('t');
      const payload = {
        id: id,
        title: $('#templateTitle').value.trim(),
        desc: $('#templateDesc').value.trim(),
        target: Math.max(1, Number($('#templateTarget').value) || 1),
        reward: Math.max(0, Number($('#templateReward').value) || 0),
        icon: $('#templateIcon').value.trim() || 'bi-recycle',
        active: $('#templateActive').checked
      };
      const existing = state.templates.find((template) => template.id === id);
      if (existing) Object.assign(existing, payload);
      else state.templates.push(payload);
      save();
      toast('Template quest berhasil disimpan.');
      bootstrap.Modal.getOrCreateInstance($('#templateModal')).hide();
      window.setTimeout(render, 220);
      return;
    }
    if (event.target.id === 'questSettingsForm') {
      event.preventDefault();
      const min = Math.max(1, Math.min(5, Number($('#settingMin').value) || 3));
      const max = Math.max(min, Math.min(5, Number($('#settingMax').value) || 5));
      state.settings = { quest_min: min, quest_max: max };
      save();
      toast('Pengaturan random quest disimpan.');
      return render();
    }
    if (event.target.id === 'resetForm') {
      event.preventDefault();
      clearError($('#resetError'));
      const userId = $('#resetUserId').value;
      const password = $('#resetPassword').value;
      const confirm = $('#resetConfirmPassword').value;
      if (password.length < 6) {
        showError($('#resetError'), 'Password minimal 6 karakter.');
        return;
      }
      if (password !== confirm) {
        showError($('#resetError'), 'Konfirmasi password tidak sama.');
        return;
      }
      const user = state.users.find((item) => item.id === userId);
      if (!user) {
        showError($('#resetError'), 'Siswa tidak ditemukan.');
        return;
      }
      user.password = password;
      save();
      toast('Password ' + user.name + ' berhasil diperbarui.');
      bootstrap.Modal.getOrCreateInstance($('#resetModal')).hide();
      $('#resetForm').reset();
      return;
    }
    if (event.target.id === 'pointForm') {
      event.preventDefault();
      const select = $('#pointUserSelect');
      const user = state.users.find((item) => item.id === select.value);
      const modeNode = $('input[name="pointMode"]:checked');
      const amount = Math.abs(Number($('#pointAmount').value) || 0);
      if (!user || !modeNode || amount < 1) {
        toast('Pilih siswa dan jumlah poin yang valid.', 'error');
        return;
      }
      const delta = modeNode.value === 'add' ? amount : -amount;
      addPoints(user, delta);
      addLog(user.id, delta, $('#pointNote').value.trim() || (delta >= 0 ? 'Penambahan manual oleh admin' : 'Pengurangan manual oleh admin'), 'admin');
      save();
      toast('ECOPOINT berhasil diperbarui (' + (delta >= 0 ? '+' : '') + delta + ').');
      paintPointUser(user);
      return;
    }
    if (event.target.id === 'deductForm') {
      event.preventDefault();
      const select = $('#deductQuestSelect');
      const quest = state.quests.find((item) => item.id === select.value);
      if (!quest || quest.status !== 'approved' || quest.deductedAt) {
        toast('Pilih quest ACC yang belum dipotong.', 'error');
        return;
      }
      const user = state.users.find((item) => item.username === quest.claimant);
      if (!user) return;
      quest.deductedAt = new Date().toISOString();
      quest.deductedBy = 'admin';
      addPoints(user, -Number(quest.template.reward));
      addLog(user.id, -Number(quest.template.reward), $('#deductNote').value.trim() || 'Potong ECOPOINT quest yang disetujui', 'admin');
      save();
      toast('ECOPOINT quest berhasil dipotong.');
      return render();
    }
  });

  window.addEventListener('hashchange', render);
  document.addEventListener('DOMContentLoaded', render);
})();
