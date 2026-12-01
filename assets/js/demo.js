(function () {
  'use strict';
  var KEY = 'ecopoint-demo-v1';
  var DAY = 86400000;
  var templates = [
    { title: 'Ecobrick Botol 600 ml', desc: 'Kumpulkan 2 botol plastik bersih dan padatkan menjadi ecobrick.', target: 2, reward: 20, icon: 'bi-recycle' },
    { title: 'Kantong Plastik Bekas', desc: 'Kumpulkan kantong plastik bekas untuk daur ulang kelas.', target: 3, reward: 35, icon: 'bi-bag' },
    { title: 'Botol Minum Sekali Pakai', desc: 'Ubah botol minum bekas menjadi ecobring yang rapi.', target: 2, reward: 25, icon: 'bi-cup-straws' },
    { title: 'Sampah Kertas Kelas', desc: 'Pilah kertas bekas dan serahkan ke bank sampah sekolah.', target: 4, reward: 40, icon: 'bi-file-earmark-richtext' },
    { title: 'Ecobrick Gelas Plastik', desc: 'Isi gelas plastik dengan plastik kering hingga padat.', target: 3, reward: 30, icon: 'bi-droplet' },
    { title: 'Bersihkan Area Kelas', desc: 'Bantu bersihkan area kelas dari sampah plastik.', target: 2, reward: 18, icon: 'bi-stars' }
  ];
  var state = load();
  var $ = function (selector, root) { return (root || document).querySelector(selector); };
  var $$ = function (selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); };

  function uid() {
    return 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function pickTemplate(usedTitles) {
    var pool = templates.filter(function (t) { return usedTitles.indexOf(t.title) < 0; });
    if (!pool.length) pool = templates;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function makeQuest() {
    var used = state ? state.quests.map(function (q) { return q.template.title; }) : [];
    return {
      id: uid(),
      template: pickTemplate(used),
      status: 'available',
      progress: 0,
      media: [],
      claimant: null,
      createdAt: new Date().toISOString(),
      dueAt: null,
      submittedAt: null,
      approvedAt: null,
      deductedAt: null
    };
  }

  function seed() {
    var fresh = { user: null, users: [], quests: [] };
    for (var i = 0; i < 4; i += 1) fresh.quests.push(makeQuest.call({ quests: fresh.quests }));
    return fresh;
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.quests)) return parsed;
      }
    } catch (error) {}
    return { user: null, users: [], quests: [] };
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (error) {}
  }

  function ensurePool() {
    while (state.quests.filter(function (q) { return q.status === 'available'; }).length < 4) {
      state.quests.push(makeQuest());
    }
    save();
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function parseDate(value) {
    if (!value) return null;
    var date = new Date(value);
    return isNaN(date.getTime()) ? null : date;
  }

  function fmtDate(value) {
    var date = parseDate(value);
    if (!date) return '-';
    return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
  }

  function addDays(value, days) {
    var source = parseDate(value) || new Date();
    return new Date(source.getTime() + days * DAY);
  }

  function daysLeft(value) {
    var date = parseDate(value);
    if (!date) return 0;
    return Math.max(0, Math.ceil((date.getTime() - Date.now()) / DAY));
  }

  function toast(message, isError) {
    var stack = $('#toastStack');
    if (!stack) return;
    var node = document.createElement('div');
    node.className = 'toast-eco' + (isError ? ' is-error' : '');
    node.textContent = message;
    stack.appendChild(node);
    setTimeout(function () { node.remove(); }, 4200);
  }

  function statusBadge(status) {
    var labels = {
      available: 'Tersedia', claimed: 'Berjalan', submitted: 'Menunggu ACC',
      approved: 'Disetujui', rejected: 'Ditolak', expired: 'Kedaluwarsa'
    };
    return '<span class="status-badge status-' + esc(status) + '">' + esc(labels[status] || status) + '</span>';
  }

  function deadlineNote(quest) {
    var text = '';
    if (quest.status === 'claimed' && quest.dueAt) {
      text = 'Sisa ' + daysLeft(quest.dueAt) + ' hari · batas ' + fmtDate(quest.dueAt);
    } else if (quest.status === 'approved') {
      text = quest.deductedAt
        ? 'Poin dipotong ' + fmtDate(quest.deductedAt)
        : 'Berlaku 2 hari · otomatis ' + fmtDate(addDays(quest.approvedAt, 2));
    } else if (quest.status === 'submitted') {
      text = 'Menunggu verifikasi admin (disimulasikan otomatis).';
    }
    if (!text) return '';
    var danger = quest.status === 'approved' && !quest.deductedAt;
    return '<div class="deadline-note' + (danger ? ' is-danger' : '') + '"><i class="bi ' + (danger ? 'bi-exclamation-triangle' : 'bi-clock-history') + ' me-1"></i>' + esc(text) + '</div>';
  }

  function rewardBadge(points) {
    return '<span class="detail-reward"><img class="coin coin-sm" src="assets/img/ecopoint.svg" alt=""> +' + esc(points) + ' ECOPOINT</span>';
  }

  function questCard(quest, mode) {
    var target = Number(quest.template.target) || 1;
    var progress = Number(quest.progress) || 0;
    var pct = Math.min(100, Math.round((progress / target) * 100));
    var body =
      '<div class="d-flex justify-content-between align-items-start gap-2">' +
        '<span class="quest-icon"><i class="bi ' + esc(quest.template.icon) + '"></i></span>' +
        statusBadge(quest.status) +
      '</div>' +
      '<div class="quest-title">' + esc(quest.template.title) + '</div>' +
      '<div class="quest-desc">' + esc(quest.template.desc) + '</div>' +
      deadlineNote(quest) +
      '<div class="d-flex justify-content-between align-items-center mt-3 small">' +
        '<span class="text-muted-eco">Progres ecobrick</span>' +
        '<span class="quest-progress-value">' + esc(progress) + '/' + esc(target) + '</span>' +
      '</div>' +
      '<div class="progress mt-2"><div class="progress-bar-eco" style="width:' + pct + '%"></div></div>' +
      '<div class="d-flex justify-content-between align-items-center mt-3">' +
        rewardBadge(quest.template.reward) +
        (mode === 'available'
          ? '<button class="btn btn-eco btn-sm" data-claim="' + esc(quest.id) + '">Ambil</button>'
          : '<span class="small fw-bold text-eco">Lihat detail <i class="bi bi-arrow-right ms-1"></i></span>') +
      '</div>';
    return mode === 'available'
      ? '<div class="quest-card fade-up">' + body + '</div>'
      : '<a class="quest-card fade-up" href="#quest/' + esc(quest.id) + '">' + body + '</a>';
  }

  function currentRoute() {
    var hash = (location.hash || '#home').replace(/^#/, '');
    var parts = hash.split('/');
    return { section: parts[0] || 'home', id: parts[1] || null };
  }

  function go(hash) {
    if (location.hash === hash) render();
    else location.hash = hash;
  }

  function brand() {
    return '<a class="brand" href="#home"><span class="brand-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21c-6-2-8-7-6-12 5 .5 9 3 10 8 .6 3-1.5 3.5-4 4Z"/><path d="M7 10c3 2 5 5 6 10"/></svg></span>' +
      '<span class="brand-text"><strong>EcoPoint</strong><small>Digital Ecobrick</small></span></a>';
  }

  function authView() {
    return '<div class="auth-wrap"><div class="auth-card">' +
      '<section class="auth-visual">' + brand() +
        '<div><h2 class="auth-tagline">Sistem Digital <span>Pengelolaan Sampah</span> dan Apresiasi Kontribusi Siswa.</h2>' +
        '<p class="auth-note">Ubah botol plastik menjadi ecobrick, selesaikan quest, dan kumpulkan ECOPOINT.</p>' +
        '<img class="coin coin-lg" src="assets/img/ecopoint.svg" alt="Koin ECOPOINT">' +
        '<div class="d-flex gap-2 mt-4 flex-wrap"><span class="demo-chip"><i class="bi bi-list-check"></i> Quest Interaktif</span><span class="demo-chip"><i class="bi bi-shield-check"></i> Verifikasi Admin</span></div>' +
        '</div>' +
      '</section>' +
      '<section class="auth-form">' +
        '<div class="demo-banner">Mode demo publik: data hanya disimpan di browser kamu. Tidak ada akun demo; silakan daftar dengan data bebas.</div>' +
        '<div id="authPanel">' + loginPanel() + '</div>' +
      '</section>' +
    '</div></div>';
  }

  function loginPanel() {
    return '<h1>Selamat datang kembali</h1><p class="subtitle">Masuk untuk melanjutkan petualangan ecobrick kamu.</p>' +
      '<div class="section-divider"></div>' +
      '<form id="loginForm" novalidate>' +
        '<div class="mb-3"><label class="field-label" for="loginUsername">Username</label><div class="input-icon"><i class="bi bi-person"></i><input class="form-control-eco" id="loginUsername" type="text" placeholder="Nama pengguna" autocomplete="username" required></div></div>' +
        '<div class="mb-3"><label class="field-label" for="loginPassword">Password</label><div class="input-icon"><i class="bi bi-lock"></i><input class="form-control-eco" id="loginPassword" type="password" placeholder="Minimal 6 karakter (bebas)" autocomplete="current-password" required><button class="password-toggle" type="button" data-toggle-pass="#loginPassword"><i class="bi bi-eye"></i></button></div></div>' +
        '<div class="alert alert-danger py-2 small d-none" id="authError"></div>' +
        '<button class="btn btn-eco w-100" type="submit"><i class="bi bi-box-arrow-in-right me-1"></i> Login</button>' +
      '</form>' +
      '<div class="section-divider"></div>' +
      '<div class="text-center text-muted-eco small">Belum punya akun? <a class="link-eco" href="#" data-auth-view="register">Daftar siswa</a></div>';
  }

  function registerPanel() {
    return '<h1>Daftar Siswa</h1><p class="subtitle">Buat profil demo untuk mencoba fitur user.</p>' +
      '<div class="section-divider"></div>' +
      '<form id="registerForm" novalidate>' +
        '<div class="mb-3"><label class="field-label" for="regName">Nama Lengkap</label><div class="input-icon"><i class="bi bi-person-badge"></i><input class="form-control-eco" id="regName" type="text" placeholder="Nama siswa" required></div></div>' +
        '<div class="mb-3"><label class="field-label" for="regUsername">Username</label><div class="input-icon"><i class="bi bi-person"></i><input class="form-control-eco" id="regUsername" type="text" placeholder="Nama pengguna" required></div></div>' +
        '<div class="mb-3"><label class="field-label" for="regNisn">NISN</label><div class="input-icon"><i class="bi bi-123"></i><input class="form-control-eco" id="regNisn" type="text" inputmode="numeric" placeholder="8-12 digit" required></div></div>' +
        '<div class="mb-3"><label class="field-label" for="regKelas">Kelas</label><div class="input-icon"><i class="bi bi-mortarboard"></i><input class="form-control-eco" id="regKelas" type="text" placeholder="Contoh: XII RPL 1" required></div></div>' +
        '<div class="mb-3"><label class="field-label" for="regPassword">Password</label><div class="input-icon"><i class="bi bi-lock"></i><input class="form-control-eco" id="regPassword" type="password" placeholder="Minimal 6 karakter" required><button class="password-toggle" type="button" data-toggle-pass="#regPassword"><i class="bi bi-eye"></i></button></div></div>' +
        '<div class="mb-3"><label class="field-label" for="regConfirm">Ulangi Password</label><div class="input-icon"><i class="bi bi-lock-fill"></i><input class="form-control-eco" id="regConfirm" type="password" placeholder="Ulangi password" required></div></div>' +
        '<div class="alert alert-danger py-2 small d-none" id="authError"></div>' +
        '<button class="btn btn-eco w-100" type="submit"><i class="bi bi-person-plus me-1"></i> Daftar</button>' +
      '</form>' +
      '<div class="section-divider"></div>' +
      '<div class="text-center text-muted-eco small">Sudah punya akun? <a class="link-eco" href="#" data-auth-view="login">Masuk</a></div>';
  }

  function showAuthError(message) {
    var box = $('#authError');
    if (!box) return;
    box.textContent = message;
    box.classList.remove('d-none');
  }

  function topbar() {
    var user = state.user;
    var initials = (user.name || user.username || 'EP').split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase();
    return '<div class="topbar fade-up">' +
      '<div class="d-flex align-items-center gap-3">' + brand() +
        '<div class="d-none ps-3 border-start"><div class="fw-bold small">Area Siswa</div><div class="text-muted-eco" style="font-size:.72rem">Mode demo publik</div></div>' +
      '</div>' +
      '<div class="topbar-actions"><div class="text-end d-none"><div class="fw-bold small">' + esc(user.name) + '</div><div class="text-muted-eco" style="font-size:.7rem">' + esc(user.kelas) + '</div></div>' +
      '<div class="avatar">' + esc(initials) + '</div><button class="icon-btn" type="button" data-toggle-menu aria-label="Buka menu"><i class="bi bi-list"></i></button></div>' +
    '</div>';
  }

  function menuView() {
    return '<div class="offcanvas-backdrop" data-close-menu></div><aside class="offcanvas-panel" id="appMenu">' +
      '<div class="d-flex justify-content-between align-items-start mb-4"><div><h5 class="fw-bold mb-0">Menu Siswa</h5><span class="text-muted-eco small">EcoPoint · Demo Publik</span></div><button class="icon-btn" type="button" data-close-menu aria-label="Tutup"><i class="bi bi-x-lg"></i></button></div>' +
      '<div class="point-pill mb-3 w-100"><img class="coin coin-sm" src="assets/img/ecopoint.svg" alt=""> <span class="ms-1">' + esc(state.user.points) + ' ECOPOINT</span></div>' +
      '<a class="offcanvas-link" href="#home"><i class="bi bi-house"></i> Beranda</a>' +
      '<a class="offcanvas-link" href="#quests"><i class="bi bi-plus-circle"></i> Ambil Quest</a>' +
      '<a class="offcanvas-link" href="#history"><i class="bi bi-clock-history"></i> History Quest</a>' +
      '<div class="section-divider"></div>' +
      '<button class="offcanvas-link is-danger w-100" type="button" data-logout><i class="bi bi-box-arrow-right"></i> Log Out</button>' +
    '</aside><button class="menu-btn" type="button" data-toggle-menu aria-label="Buka menu cepat"><i class="bi bi-grid-3x3-gap"></i></button>';
  }

  function homeView() {
    var user = state.user;
    var active = state.quests.filter(function (q) { return q.status === 'claimed' && q.claimant === user.username; });
    var initials = (user.name || user.username).split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase();
    return '<main class="page-wrap">' +
      '<div class="fade-up"><h1 class="h2 fw-bold mb-1">Halo, <span class="text-eco">' + esc(user.name.split(' ')[0]) + '</span>!</h1><p class="text-muted-eco mb-4">Terus kumpulkan ecobrick dan selesaikan quest harianmu.</p></div>' +
      '<section class="student-card fade-up"><div class="d-flex justify-content-between align-items-start gap-3 flex-wrap"><div>' +
        '<div class="label">Kartu Identitas Siswa</div><div class="value mt-1">' + esc(user.name) + '</div>' +
        '<div class="mt-3 d-flex flex-wrap gap-3"><div><div class="label">Absen</div><div class="fw-bold">' + esc(user.absen) + '</div></div>' +
        '<div><div class="label">Kelas</div><div class="fw-bold">' + esc(user.kelas) + '</div></div>' +
        '<div><div class="label">Jurusan</div><div class="fw-bold">' + esc(user.jurusan) + '</div></div>' +
        '<div><div class="label">NISN</div><div class="fw-bold">' + esc(user.nisn) + '</div></div></div></div>' +
        '<div class="text-end"><div class="student-avatar ms-auto">' + esc(initials) + '</div><div class="point-pill mt-3"><img class="coin coin-sm" src="assets/img/ecopoint.svg" alt=""> <span><strong>' + esc(user.points) + '</strong> ECOPOINT</span></div></div></div></section>' +
      '<div class="section-heading fade-up"><div><h2>Quest yang Sedang Dijalani</h2><p>' + active.length + '/2 quest berjalan.</p></div><a class="btn btn-eco-outline btn-sm" href="#quests"><i class="bi bi-plus-circle me-1"></i> Ambil Quest</a></div>' +
      '<section class="quest-grid">' + (active.length ? active.map(function (q) { return questCard(q, 'active'); }).join('') : emptyState('Belum ada quest berjalan. Ambil quest pertamamu!')) + '</section>' +
      '<div class="soft-card p-3 p-md-4 mt-4 fade-up"><div class="d-flex align-items-center gap-3 flex-wrap justify-content-between"><div class="d-flex align-items-center gap-3"><span class="quest-icon"><i class="bi bi-lightning-charge"></i></span><div><h6 class="fw-bold mb-0">Butuh quest baru?</h6><span class="text-muted-eco small">Maksimal 2 quest berjalan setiap siswa.</span></div></div><a class="btn btn-gold btn-sm" href="#quests">Lihat Quest Tersedia <i class="bi bi-arrow-right ms-1"></i></a></div></div>' +
    '</main>';
  }

  function emptyState(message) {
    return '<div class="soft-card w-100 text-center text-muted-eco p-4">' + esc(message) + '</div>';
  }

  function questsView() {
    var activeCount = state.quests.filter(function (q) { return q.status === 'claimed' && q.claimant === state.user.username; }).length;
    var available = state.quests.filter(function (q) { return q.status === 'available'; });
    return '<main class="page-wrap">' +
      '<div class="d-flex justify-content-between align-items-end gap-3 flex-wrap fade-up"><div><h1 class="h2 fw-bold mb-1">Quest Tersedia</h1><p class="text-muted-eco mb-0">Pilih quest sesuai kemampuanmu.</p></div><span class="demo-chip">' + activeCount + '/2 quest berjalan</span></div>' +
      '<div class="soft-card p-3 p-md-4 mt-4 fade-up"><div class="d-flex align-items-center gap-3 flex-wrap justify-content-between"><div><h6 class="fw-bold mb-1"><i class="bi bi-info-circle text-eco me-1"></i> Cara kerja quest</h6><p class="text-muted-eco small mb-0">Ambil maksimal 2 quest. Upload bukti sesuai target, lalu submit. Verifikasi admin dan potong poin disimulasikan otomatis di demo ini.</p></div><a class="btn btn-eco-outline btn-sm" href="#home"><i class="bi bi-arrow-left me-1"></i> Beranda</a></div></div>' +
      '<div class="section-heading"><div><h2>Pilih Petualanganmu</h2><p>Setiap quest punya target ecobrick dan hadiah ECOPOINT berbeda.</p></div></div>' +
      '<section class="quest-grid">' + (available.length ? available.map(function (q) { return questCard(q, 'available'); }).join('') : emptyState('Semua quest sedang diambil. Buka halaman ini lagi sebentar.')) + '</section>' +
    '</main>';
  }

  function mediaTile(media) {
    var isVideo = String(media.type || '').indexOf('video') === 0;
    var inner = media.url
      ? (isVideo ? '<video src="' + esc(media.url) + '" controls playsinline></video>' : '<img src="' + esc(media.url) + '" alt="' + esc(media.name) + '">')
      : '<i class="bi ' + (isVideo ? 'bi-camera-video' : 'bi-image') + '" style="font-size:2rem;color:var(--teal)"></i>';
    return '<div><div class="media-thumb">' + inner + '<span class="media-type">' + (isVideo ? 'VIDEO' : 'FOTO') + '</span></div><div class="media-caption mt-1" title="' + esc(media.name) + '">' + esc(media.name) + '</div></div>';
  }

  function detailView(id) {
    var quest = state.quests.filter(function (q) { return q.id === id; })[0];
    if (!quest) return '<main class="page-wrap">' + emptyState('Quest tidak ditemukan.') + '</main>';
    var target = Number(quest.template.target) || 1;
    var progress = Number(quest.progress) || 0;
    var pct = Math.min(100, Math.round((progress / target) * 100));
    var mine = quest.claimant === state.user.username;
    var canUpload = mine && quest.status === 'claimed' && progress < target;
    var canSubmit = mine && quest.status === 'claimed' && progress >= target;
    var uploadBlock = canUpload
      ? '<label class="dropzone" for="fileInput"><i class="bi bi-cloud-arrow-up text-eco" style="font-size:2rem"></i><div class="fw-bold mt-2">Klik untuk upload bukti</div><div class="text-muted-eco small">Foto JPG/PNG atau video MP4/WebM. Tiap file menambah 1 progres.</div><input id="fileInput" type="file" accept="image/jpeg,image/png,video/mp4,video/webm" multiple></label>'
      : '';
    var submitBlock = canSubmit
      ? '<button class="btn btn-eco w-100 mt-3" type="button" data-submit-quest="' + esc(quest.id) + '"><i class="bi bi-send me-1"></i> Submit Quest</button>'
      : '';
    var statusBlock = !mine && quest.status !== 'available'
      ? '<div class="alert alert-info small">Quest ini sedang dijalankan siswa lain.</div>' : '';
    return '<main class="page-wrap"><div class="fade-up"><a class="link-eco small" href="#home"><i class="bi bi-arrow-left me-1"></i> Kembali</a>' +
      '<h1 class="h2 fw-bold mt-2 mb-1">' + esc(quest.template.title) + '</h1><p class="text-muted-eco mb-4">Detail quest dan bukti kontribusi.</p></div>' +
      '<div class="detail-grid"><section class="soft-card fade-up"><div class="d-flex justify-content-between align-items-start gap-2"><span class="quest-icon"><i class="bi ' + esc(quest.template.icon) + '"></i></span>' + statusBadge(quest.status) + '</div>' +
      '<p class="text-muted-eco mt-3">' + esc(quest.template.desc) + '</p>' + deadlineNote(quest) +
      '<div class="d-flex justify-content-between align-items-center mt-3 small"><span class="text-muted-eco">Progres ecobrick</span><span class="quest-progress-value">' + progress + '/' + target + '</span></div>' +
      '<div class="progress mt-2"><div class="progress-bar-eco" style="width:' + pct + '%"></div></div>' +
      '<div class="mt-3">' + rewardBadge(quest.template.reward) + '</div>' + statusBlock + '</section>' +
      '<aside class="soft-card fade-up"><h6 class="fw-bold mb-3">Bukti Upload</h6>' + uploadBlock + submitBlock +
      (quest.media.length ? '<div class="quest-grid mt-3">' + quest.media.map(mediaTile).join('') + '</div>' : '<p class="text-muted-eco small mt-3">Belum ada bukti diunggah.</p>') +
      '</aside></div></main>';
  }

  function historyView() {
    var mine = state.quests.filter(function (q) { return q.claimant === state.user.username && q.status !== 'available'; });
    return '<main class="page-wrap"><div class="fade-up"><h1 class="h2 fw-bold mb-1">History Quest</h1><p class="text-muted-eco mb-4">Semua quest yang pernah kamu ambil.</p></div>' +
      '<section class="quest-grid">' + (mine.length ? mine.map(function (q) { return questCard(q, 'active'); }).join('') : emptyState('Belum ada riwayat quest.')) + '</section></main>';
  }

  function render() {
    ensurePool();
    var app = $('#app');
    if (!state.user) {
      app.innerHTML = authView();
      return;
    }
    var route = currentRoute();
    var body = topbar();
    if (route.section === 'quests') body += questsView();
    else if (route.section === 'quest' && route.id) body += detailView(route.id);
    else if (route.section === 'history') body += historyView();
    else body += homeView();
    app.innerHTML = body + menuView();
  }

  function makeUser(data) {
    return {
      username: data.username,
      name: data.name,
      nisn: data.nisn,
      kelas: data.kelas || 'XII RPL 1',
      jurusan: 'Rekayasa Perangkat Lunak',
      absen: String((state.users.length % 20) + 1).padStart(2, '0'),
      points: 40
    };
  }

  function claim(id) {
    var quest = state.quests.filter(function (q) { return q.id === id && q.status === 'available'; })[0];
    if (!quest) return;
    var active = state.quests.filter(function (q) { return q.status === 'claimed' && q.claimant === state.user.username; }).length;
    if (active >= 2) { toast('Maksimal 2 quest aktif.', true); return; }
    quest.status = 'claimed';
    quest.claimant = state.user.username;
    quest.dueAt = addDays(new Date(), 7).toISOString();
    state.quests.push(makeQuest());
    save();
    toast('Quest berhasil diambil. Selesaikan dalam 7 hari!');
    go('#home');
  }

  function uploadFiles(id, files) {
    var quest = state.quests.filter(function (q) { return q.id === id; })[0];
    if (!quest || quest.status !== 'claimed' || quest.claimant !== state.user.username) return;
    var target = Number(quest.template.target) || 1;
    Array.prototype.forEach.call(files, function (file) {
      if (quest.progress >= target) return;
      quest.media.push({ name: file.name, type: file.type, url: URL.createObjectURL(file) });
      quest.progress += 1;
    });
    save();
    toast('Bukti diunggah. Progres sekarang ' + quest.progress + '/' + target + '.');
    render();
  }

  function submitQuest(id) {
    var quest = state.quests.filter(function (q) { return q.id === id; })[0];
    if (!quest || quest.status !== 'claimed') return;
    quest.status = 'submitted';
    quest.submittedAt = new Date().toISOString();
    save();
    toast('Quest disubmit. Menunggu verifikasi admin.');
    render();
    setTimeout(function () { approveQuest(id); }, 3000);
  }

  function approveQuest(id) {
    var quest = state.quests.filter(function (q) { return q.id === id; })[0];
    if (!quest || quest.status !== 'submitted' || !state.user) return;
    quest.status = 'approved';
    quest.approvedAt = new Date().toISOString();
    state.user.points += Number(quest.template.reward) || 0;
    save();
    toast('Quest disetujui! +' + quest.template.reward + ' ECOPOINT.');
    render();
    setTimeout(function () { deductQuest(id); }, 10000);
  }

  function deductQuest(id) {
    var quest = state.quests.filter(function (q) { return q.id === id; })[0];
    if (!quest || quest.status !== 'approved' || quest.deductedAt || !state.user) return;
    quest.deductedAt = new Date().toISOString();
    state.user.points = Math.max(0, state.user.points - (Number(quest.template.reward) || 0));
    save();
    toast('Simulasi: ECOPOINT dipotong otomatis setelah 2 hari.', true);
    render();
  }

  function logout() {
    state.user = null;
    save();
    go('#home');
  }

  document.addEventListener('click', function (event) {
    var toggle = event.target.closest('[data-toggle-pass]');
    if (toggle) {
      var input = $(toggle.getAttribute('data-toggle-pass'));
      if (input) {
        input.type = input.type === 'password' ? 'text' : 'password';
        var icon = $('i', toggle);
        if (icon) icon.className = input.type === 'password' ? 'bi bi-eye' : 'bi bi-eye-slash';
      }
      return;
    }
    var authViewLink = event.target.closest('[data-auth-view]');
    if (authViewLink) {
      event.preventDefault();
      $('#authPanel').innerHTML = authViewLink.getAttribute('data-auth-view') === 'register' ? registerPanel() : loginPanel();
      return;
    }
    var claim = event.target.closest('[data-claim]');
    if (claim) { claim(claim.getAttribute('data-claim')); return; }
    var submit = event.target.closest('[data-submit-quest]');
    if (submit) { submitQuest(submit.getAttribute('data-submit-quest')); return; }
    if (event.target.closest('[data-logout]')) { logout(); return; }
    if (event.target.closest('[data-toggle-menu]')) {
      $('#appMenu').classList.add('is-open');
      $('.offcanvas-backdrop').classList.add('is-open');
      return;
    }
    if (event.target.closest('[data-close-menu]')) {
      var menu = $('#appMenu');
      var backdrop = $('.offcanvas-backdrop');
      if (menu) menu.classList.remove('is-open');
      if (backdrop) backdrop.classList.remove('is-open');
    }
  });

  document.addEventListener('submit', function (event) {
    if (event.target.id === 'loginForm') {
      event.preventDefault();
      var username = $('#loginUsername').value.trim();
      var password = $('#loginPassword').value;
      if (!username || password.length < 6) { showAuthError('Username wajib dan password minimal 6 karakter.'); return; }
      var found = state.users.filter(function (u) { return u.username === username; })[0];
      if (!found) {
        found = makeUser({ username: username, name: username.replace(/[_-]+/g, ' '), nisn: '1234567890', kelas: 'XII RPL 1' });
        state.users.push(found);
        save();
      }
      state.user = found;
      save();
      toast('Selamat datang, ' + state.user.name + '!');
      go('#home');
    }
    if (event.target.id === 'registerForm') {
      event.preventDefault();
      var name = $('#regName').value.trim();
      var user = $('#regUsername').value.trim();
      var nisn = $('#regNisn').value.trim();
      var kelas = $('#regKelas').value.trim();
      var pass = $('#regPassword').value;
      var confirm = $('#regConfirm').value;
      if (!name || !user || !kelas || !/^\d{8,12}$/.test(nisn)) { showAuthError('Lengkapi data dan gunakan NISN 8-12 digit.'); return; }
      if (pass.length < 6 || pass !== confirm) { showAuthError('Password minimal 6 karakter dan konfirmasi harus sama.'); return; }
      if (state.users.some(function (u) { return u.username === user; })) { showAuthError('Username sudah dipakai.'); return; }
      var created = makeUser({ username: user, name: name, nisn: nisn, kelas: kelas });
      state.users.push(created);
      state.user = created;
      save();
      toast('Registrasi berhasil. Selamat mencoba EcoPoint!');
      go('#home');
    }
  });

  document.addEventListener('change', function (event) {
    if (event.target.id === 'fileInput') {
      var route = currentRoute();
      if (route.id) uploadFiles(route.id, event.target.files);
    }
  });

  window.addEventListener('hashchange', render);
  if (!location.hash) location.hash = '#home';
  render();
})();
