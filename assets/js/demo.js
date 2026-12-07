(function () {
  'use strict';
  const KEY = 'ecopoint-demo-v2';
  const QUEST_DAYS = 7;
  const ACC_DAYS = 2;
  const DAY_MS = 24 * 60 * 60 * 1000;
  const DEMO_APPROVE_MS = 2500;
  const DEMO_DEDUCT_MS = 10000;
  const MAX_FILE = 20 * 1024 * 1024;
  const ALLOWED = ['image/jpeg', 'image/png', 'video/mp4', 'video/webm'];
  const templates = [
    { title: 'Ecobrick Botol 600 ml', desc: 'Kumpulkan 2 botol plastik bersih dan padatkan menjadi ecobrick.', target: 2, reward: 20, icon: 'bi-recycle' },
    { title: 'Kantong Plastik Bekas', desc: 'Kumpulkan kantong plastik bekas untuk daur ulang kelas.', target: 3, reward: 35, icon: 'bi-bag' },
    { title: 'Botol Minum Sekali Pakai', desc: 'Ubah botol minum bekas menjadi ecobrick yang rapi.', target: 2, reward: 25, icon: 'bi-cup-straws' },
    { title: 'Sampah Kertas Kelas', desc: 'Pilah kertas bekas dan serahkan ke bank sampah sekolah.', target: 4, reward: 40, icon: 'bi-file-earmark-richtext' },
    { title: 'Ecobrick Gelas Plastik', desc: 'Isi gelas plastik dengan plastik kering hingga padat.', target: 3, reward: 30, icon: 'bi-droplet' },
    { title: 'Bersihkan Area Kelas', desc: 'Bantu bersihkan area kelas dari sampah plastik.', target: 2, reward: 18, icon: 'bi-stars' }
  ];
  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));
  let state = load();

  function uid() {
    return 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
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

  function addDays(value, days) {
    const source = parseDate(value) || new Date();
    return new Date(source.getTime() + days * DAY_MS);
  }

  function daysLeft(value) {
    const date = parseDate(value);
    if (!date) return 0;
    return Math.max(0, Math.ceil((date.getTime() - Date.now()) / DAY_MS));
  }

  function initials(name) {
    return String(name || 'EP').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  }

  function makeQuest() {
    const used = state.quests.map((q) => q.template.title);
    let pool = templates.filter((t) => used.indexOf(t.title) < 0);
    if (!pool.length) pool = templates;
    return {
      id: uid(),
      template: pool[Math.floor(Math.random() * pool.length)],
      status: 'available',
      progress: 0,
      media: [],
      claimant: null,
      createdAt: new Date().toISOString(),
      claimedAt: null,
      dueAt: null,
      submittedAt: null,
      approvedAt: null,
      deductedAt: null,
      deductedBy: null,
      note: ''
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.quests)) {
          parsed.quests.forEach((quest) => {
            if (!Array.isArray(quest.media)) quest.media = [];
            quest.media.forEach((media) => { delete media.url; });
          });
          parsed.user = parsed.user ? parsed.users.find((user) => user.username === parsed.user.username) || null : null;
          return parsed;
        }
      }
    } catch (error) {}
    return { user: null, users: [], quests: [] };
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (error) {
      toast('Penyimpanan browser penuh. Data demo mungkin tidak tersimpan.', 'error');
    }
  }

  function addPoints(owner, delta) {
    if (!owner) return;
    owner.points = Math.max(0, Number(owner.points || 0) + Number(delta || 0));
  }

  function runJobs() {
    const now = Date.now();
    let changed = false;
    state.quests.forEach((quest) => {
      const owner = state.users.find((user) => user.username === quest.claimant);
      if (quest.status === 'claimed' && quest.dueAt && new Date(quest.dueAt).getTime() < now) {
        quest.status = 'expired';
        quest.expiredAt = new Date().toISOString();
        if (!quest.deductedAt) {
          quest.deductedAt = new Date().toISOString();
          quest.deductedBy = 'system-expired';
          addPoints(owner, -Number(quest.template.reward));
        }
        changed = true;
      }
      if (quest.status === 'submitted' && quest.submittedAt && now - new Date(quest.submittedAt).getTime() > DEMO_APPROVE_MS) {
        quest.status = 'approved';
        quest.approvedAt = new Date().toISOString();
        addPoints(owner, Number(quest.template.reward));
        changed = true;
      }
      if (quest.status === 'approved' && quest.approvedAt && !quest.deductedAt && now - new Date(quest.approvedAt).getTime() > DEMO_DEDUCT_MS) {
        quest.deductedAt = new Date().toISOString();
        quest.deductedBy = 'system-acc';
        addPoints(owner, -Number(quest.template.reward));
        changed = true;
      }
    });
    if (changed) save();
  }

  function ensurePool() {
    while (state.quests.filter((quest) => quest.status === 'available').length < 4) {
      state.quests.push(makeQuest());
    }
    save();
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
      return 'Menunggu potong manual · otomatis ' + fmtDate(addDays(quest.approvedAt, ACC_DAYS));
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

  function statusMessage(quest) {
    if (quest.status === 'submitted') return '<div class="alert alert-warning mt-3 small mb-0">Quest sedang menunggu verifikasi admin.</div>';
    if (quest.status === 'rejected') return '<div class="alert alert-danger mt-3 small mb-0">Quest ditolak. Catatan admin: ' + esc(quest.note || '-') + '</div>';
    if (quest.status === 'expired') return '<div class="alert alert-danger mt-3 small mb-0">Quest kedaluwarsa melewati batas ' + QUEST_DAYS + ' hari. ' + (quest.deductedAt ? 'ECOPOINT sudah dipotong otomatis.' : 'Menunggu potongan otomatis.') + '</div>';
    if (quest.status === 'approved') {
      if (quest.deductedAt) return '<div class="alert alert-success mt-3 small mb-0">Quest disetujui dan ECOPOINT sudah dipotong' + (quest.deductedBy === 'admin' ? ' oleh admin.' : ' otomatis.') + '</div>';
      return '<div class="alert alert-warning mt-3 small mb-0">Quest disetujui. Admin memiliki waktu 48 jam untuk memotong ECOPOINT; setelah itu sistem memotong otomatis.</div>';
    }
    return '';
  }

  function mediaTile(media) {
    const isVideo = String(media.type || '').indexOf('video') === 0;
    const inner = media.url
      ? (isVideo ? '<video src="' + esc(media.url) + '" controls playsinline></video>' : '<img src="' + esc(media.url) + '" alt="' + esc(media.name) + '">')
      : '<i class="bi ' + (isVideo ? 'bi-camera-video' : 'bi-image') + '" style="font-size:2rem;color:var(--teal)"></i>';
    return '<div class="col-6 col-md-4 col-lg-3"><div class="media-thumb">' + inner + '<span class="media-type">' + (isVideo ? 'VIDEO' : 'FOTO') + '</span></div><div class="media-caption mt-1" title="' + esc(media.name) + '">' + esc(media.name) + '</div></div>';
  }

  function questCard(quest, mode, canClaim) {
    const template = quest.template || {};
    const target = Number(template.target) || 1;
    const progress = Number(quest.progress) || 0;
    const pct = Math.min(100, Math.round((progress / target) * 100));
    const isAvailable = mode === 'available';
    const body =
      '<div class="d-flex justify-content-between align-items-start gap-2">' +
        '<span class="quest-icon"><i class="bi ' + esc(template.icon || 'bi-recycle') + '"></i></span>' +
        statusBadge(quest.status) +
      '</div>' +
      '<div class="quest-title">' + esc(template.title) + '</div>' +
      '<div class="quest-desc">' + esc(template.desc) + '</div>' +
      deadlineHtml(quest) +
      '<div class="d-flex justify-content-between align-items-center mt-3 small">' +
        '<span class="text-muted-eco">Progres ecobrick</span>' +
        '<span class="quest-progress-value">' + esc(progress) + '/' + esc(target) + '</span>' +
      '</div>' +
      '<div class="progress mt-2"><div class="progress-bar-eco" style="width:' + pct + '%"></div></div>' +
      '<div class="d-flex justify-content-between align-items-center mt-3">' +
        rewardBadge(template.reward) +
        (isAvailable
          ? '<button class="btn btn-eco btn-sm" data-claim="' + esc(quest.id) + '"' + (canClaim === false ? ' disabled' : '') + '>Ambil</button>'
          : '<span class="small fw-bold text-eco">Lihat detail <i class="bi bi-arrow-right"></i></span>') +
      '</div>';
    return isAvailable
      ? '<div class="quest-card fade-up">' + body + '</div>'
      : '<a class="quest-card fade-up" href="#quest/' + esc(quest.id) + '">' + body + '</a>';
  }

  function brand() {
    return '<a class="brand" href="#home"><span class="brand-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21c-6-2-8-7-6-12 5 .5 9 3 10 8 .6 3-1.5 3.5-4 4Z"/><path d="M7 10c3 2 5 5 6 10"/></svg></span><span class="brand-text"><strong>EcoPoint</strong><small>Digital Ecobrick</small></span></a>';
  }

  function loginPanel() {
    return '<div class="d-flex justify-content-between align-items-start"><div><h1>Selamat datang kembali</h1><p class="subtitle">Masuk untuk melanjutkan petualangan ecobrick kamu.</p></div><img class="coin coin-sm" src="assets/img/ecopoint.svg" alt=""></div>' +
      '<div class="section-divider"></div>' +
      '<form id="loginForm" novalidate>' +
        '<div class="mb-3"><label class="field-label" for="loginUsername">Username</label><div class="input-icon"><i class="bi bi-person"></i><input class="form-control-eco" id="loginUsername" type="text" placeholder="Nama pengguna" autocomplete="username" required></div></div>' +
        '<div class="mb-3"><label class="field-label" for="loginPassword">Password</label><div class="input-icon"><i class="bi bi-lock"></i><input class="form-control-eco" id="loginPassword" type="password" placeholder="Kata sandi" autocomplete="current-password" required><button class="password-toggle" type="button" id="toggleLoginPassword" aria-label="Tampilkan password" aria-pressed="false"><i class="bi bi-eye"></i></button></div></div>' +
        '<div class="d-flex justify-content-end mb-3"><a class="link-eco small" href="#" data-bs-toggle="modal" data-bs-target="#forgotModal">Forgot Password?</a></div>' +
        '<div class="alert alert-danger py-2 small d-none" id="loginError"></div>' +
        '<button class="btn btn-eco w-100" type="submit"><i class="bi bi-box-arrow-in-right me-1"></i> Login</button>' +
      '</form>' +
      '<div class="section-divider"></div>' +
      '<div class="text-center text-muted-eco small w-100 mt-2">Belum punya akun? <a class="link-eco" href="#" data-auth-view="register">Daftar siswa</a></div>';
  }

  function registerPanel() {
    return '<h1>Daftar Siswa</h1><p class="subtitle">Isi data sesuai kartu identitas sekolah.</p>' +
      '<div class="section-divider"></div>' +
      '<form id="registerForm" novalidate>' +
        '<div class="row g-3">' +
          '<div class="col-12"><label class="field-label" for="regName">Nama Lengkap</label><div class="input-icon"><i class="bi bi-person"></i><input class="form-control-eco" id="regName" type="text" placeholder="Nama siswa" required></div></div>' +
          '<div class="col-6"><label class="field-label" for="regAbsen">Absen</label><input class="form-control-eco" id="regAbsen" type="text" placeholder="Contoh: 12" required></div>' +
          '<div class="col-6"><label class="field-label" for="regKelas">Kelas</label><input class="form-control-eco" id="regKelas" type="text" placeholder="Contoh: XI" required></div>' +
          '<div class="col-6"><label class="field-label" for="regJurusan">Jurusan</label><input class="form-control-eco" id="regJurusan" type="text" placeholder="Contoh: TKJ" required></div>' +
          '<div class="col-6"><label class="field-label" for="regNisn">NISN</label><input class="form-control-eco" id="regNisn" type="text" inputmode="numeric" placeholder="8–12 angka" required></div>' +
          '<div class="col-12"><label class="field-label" for="regUsername">Username</label><div class="input-icon"><i class="bi bi-at"></i><input class="form-control-eco" id="regUsername" type="text" placeholder="Nama pengguna" required></div></div>' +
          '<div class="col-12"><label class="field-label" for="regPassword">Password</label><div class="input-icon"><i class="bi bi-lock"></i><input class="form-control-eco" id="regPassword" type="password" placeholder="Minimal 6 karakter" minlength="6" required><button class="password-toggle" type="button" id="toggleRegPassword" aria-label="Tampilkan password" aria-pressed="false"><i class="bi bi-eye"></i></button></div></div>' +
        '</div>' +
        '<div class="alert alert-danger py-2 small mt-3 d-none" id="registerError"></div>' +
        '<button class="btn btn-eco w-100 mt-3" type="submit"><i class="bi bi-person-plus me-1"></i> Daftar</button>' +
      '</form>' +
      '<div class="section-divider"></div>' +
      '<div class="text-center text-muted-eco small">Sudah punya akun? <a class="link-eco" href="#" data-auth-view="login">Masuk sekarang</a></div>';
  }

  function authView(mode) {
    const visual = mode === 'register'
      ? {
          tagline: 'Bergabung jadi <span>Pahlawan Ecobrick</span> di sekolahmu.',
          note: 'Daftar sebagai siswa, ambil quest, dan mulai kumpulkan ECOPOINT.',
          chips: '<span class="demo-chip"><i class="bi bi-person-plus"></i> Register Siswa</span><span class="demo-chip"><i class="bi bi-award"></i> Poin Siswa</span>'
        }
      : {
          tagline: 'Sistem Digital <span>Pengelolaan Sampah</span> dan Apresiasi Kontribusi Siswa.',
          note: 'Ubah botol plastik menjadi ecobrick, selesaikan quest, dan kumpulkan ECOPOINT.',
          chips: '<span class="demo-chip"><i class="bi bi-list-check"></i> Quest Interaktif</span><span class="demo-chip"><i class="bi bi-shield-check"></i> Verifikasi Admin</span>'
        };
    return '<div class="auth-wrap"><div class="auth-card">' +
      '<section class="auth-visual">' + brand() +
        '<h2 class="auth-tagline">' + visual.tagline + '</h2>' +
        '<p class="auth-note">' + visual.note + '</p>' +
        '<img class="coin coin-lg" src="assets/img/ecopoint.svg" alt="Koin ECOPOINT">' +
        '<div class="d-flex gap-2 mt-4 flex-wrap">' + visual.chips + '</div>' +
      '</section>' +
      '<section class="auth-form"><div id="authPanel">' + (mode === 'register' ? registerPanel() : loginPanel()) + '</div></section>' +
    '</div></div>' +
    '<div class="modal fade modal-eco" id="forgotModal" tabindex="-1" aria-hidden="true"><div class="modal-dialog modal-dialog-centered"><div class="modal-content"><div class="modal-header"><h5 class="modal-title fw-bold">Lupa Password</h5><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button></div><div class="modal-body small text-muted-eco">Hubungi admin EcoPoint untuk mereset kata sandi. Sertakan nama lengkap dan NISN kamu.</div><div class="modal-footer"><button type="button" class="btn btn-eco" data-bs-dismiss="modal">Mengerti</button></div></div></div></div>';
  }

  function topbar(route) {
    const user = state.user;
    const titles = {
      home: ['Beranda Siswa', 'Work in Progress'],
      quests: ['Ambil Quest', 'Pilih sesuai kemampuanmu'],
      quest: ['Detail Quest', 'Kirim bukti proses ecobrick'],
      history: ['History Quest', 'Riwayat petualangan ecobrick']
    };
    const title = titles[route.section] || titles.home;
    return '<div class="topbar fade-up"><div class="d-flex align-items-center gap-3">' + brand() +
      '<div class="d-none d-md-block ps-3 border-start"><div class="fw-bold small" id="topTitle">' + esc(title[0]) + '</div><div class="text-muted-eco" style="font-size:.72rem" id="topSubtitle">' + esc(title[1]) + '</div></div></div>' +
      '<div class="topbar-actions"><div class="text-end d-none d-sm-block"><div class="fw-bold small" id="topName">' + esc(user.name) + '</div><div class="text-muted-eco" style="font-size:.7rem" id="topRole">' + esc(user.kelas + ' · ' + user.jurusan) + '</div></div><div class="avatar" id="topInitial">' + esc(initials(user.name)) + '</div><button class="icon-btn" type="button" data-bs-toggle="offcanvas" data-bs-target="#appMenu" aria-controls="appMenu" aria-label="Buka menu"><i class="bi bi-list"></i></button></div></div>' +
      '<button class="menu-btn" type="button" data-bs-toggle="offcanvas" data-bs-target="#appMenu" aria-controls="appMenu" aria-label="Buka menu cepat"><i class="bi bi-grid-3x3-gap"></i></button>';
  }

  function menuView() {
    return '<div class="offcanvas offcanvas-end offcanvas-eco" tabindex="-1" id="appMenu" aria-labelledby="appMenuLabel"><div class="offcanvas-header"><div><h5 class="offcanvas-title fw-bold" id="appMenuLabel">Menu Siswa</h5><span class="text-muted-eco" style="font-size:.74rem">EcoPoint · Area User</span></div><button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Tutup"></button></div><div class="offcanvas-body"><div class="point-pill mb-3 w-100 justify-content-between"><span class="d-flex align-items-center gap-2"><img class="coin coin-sm" src="assets/img/ecopoint.svg" alt=""> ECOPOINT</span><strong id="menuPoints">' + esc(state.user.points) + '</strong></div><a class="offcanvas-link" href="#quests"><i class="bi bi-plus-circle"></i> Ambil Quest</a><a class="offcanvas-link" href="#history"><i class="bi bi-clock-history"></i> History Quest</a><button type="button" class="offcanvas-link w-100 border-0 bg-transparent text-start" data-bs-toggle="modal" data-bs-target="#contactModal" data-bs-dismiss="offcanvas"><i class="bi bi-chat-dots"></i> Hubungi Admin</button><div class="section-divider"></div><a class="offcanvas-link is-danger" href="#" data-logout><i class="bi bi-box-arrow-right"></i> Log Out</a></div></div>' +
      '<div class="modal fade modal-eco" id="contactModal" tabindex="-1" aria-hidden="true"><div class="modal-dialog modal-dialog-centered"><div class="modal-content"><div class="modal-header"><h5 class="modal-title fw-bold">Hubungi Admin</h5><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button></div><div class="modal-body"><p class="text-muted-eco small">Butuh bantuan terkait quest atau verifikasi ecobrick? Hubungi admin EcoPoint.</p><div class="d-flex align-items-center gap-2 mb-2"><i class="bi bi-envelope text-eco"></i><span class="small fw-semibold">admin@ecopoint.school</span></div><div class="d-flex align-items-center gap-2"><i class="bi bi-whatsapp text-eco"></i><span class="small fw-semibold">0812-0000-8899</span></div></div><div class="modal-footer"><button type="button" class="btn btn-eco-outline" data-bs-dismiss="modal">Tutup</button></div></div></div></div>';
  }

  function homeView() {
    const user = state.user;
    const active = state.quests.filter((quest) => quest.status === 'claimed' && quest.claimant === user.username);
    const content = active.length
      ? '<div class="quest-grid stagger">' + active.map((quest, index) => questCard(quest, 'active').replace('class="quest-card fade-up"', 'class="quest-card fade-up" style="--i:' + index + '"')).join('') + '</div>'
      : '<div class="empty-state fade-up"><i class="bi bi-list-check"></i><h6 class="fw-bold mt-2">Belum ada quest berjalan</h6><p class="text-muted-eco small mb-3">Ambil quest pertamamu dan mulai kumpulkan ecobrick.</p><a class="btn btn-eco" href="#quests">Ambil Quest</a></div>';
    return '<main class="page-wrap"><div class="fade-up"><h1 class="h2 fw-bold mb-1">Halo, <span class="text-eco" id="greetingName">' + esc(String(user.name).split(' ')[0]) + '</span>!</h1><p class="text-muted-eco mb-4">Terus kumpulkan ecobrick dan selesaikan quest harianmu.</p></div>' +
      '<section class="student-card fade-up" style="--delay:.06s"><div class="d-flex justify-content-between align-items-start gap-3"><div><div class="label">Kartu Identitas Siswa</div><div class="value mt-1" id="profileName">' + esc(user.name) + '</div><div class="mt-3 d-flex flex-wrap gap-3"><div><div class="label">Absen</div><div class="fw-bold" id="profileAbsen">' + esc(user.absen) + '</div></div><div><div class="label">Kelas</div><div class="fw-bold" id="profileKelas">' + esc(user.kelas) + '</div></div><div><div class="label">Jurusan</div><div class="fw-bold" id="profileJurusan">' + esc(user.jurusan) + '</div></div><div><div class="label">NISN</div><div class="fw-bold" id="profileNisn">' + esc(user.nisn) + '</div></div></div></div><div class="text-end"><div class="student-avatar ms-auto" id="profileInitial">' + esc(initials(user.name)) + '</div><div class="point-pill mt-3"><img class="coin coin-sm" src="assets/img/ecopoint.svg" alt=""><span><strong id="pointBalance">' + esc(user.points) + '</strong> ECOPOINT</span></div></div></div></section>' +
      '<div class="section-heading fade-up" style="--delay:.12s"><div><h2>Quest yang Sedang Dijalani</h2><p id="activeQuestCount">' + active.length + ' quest berjalan</p></div><a class="btn btn-eco-outline btn-sm" href="#quests"><i class="bi bi-plus-circle me-1"></i> Ambil Quest</a></div><section id="activeQuests">' + content + '</section>' +
      '<div class="soft-card p-3 p-md-4 mt-4 fade-up" style="--delay:.18s"><div class="d-flex align-items-center gap-3 flex-wrap justify-content-between"><div class="d-flex align-items-center gap-3"><span class="quest-icon"><i class="bi bi-lightning-charge"></i></span><div><h6 class="fw-bold mb-0">Butuh quest baru?</h6><span class="text-muted-eco small">Maksimal 2 quest berjalan setiap siswa.</span></div></div><a class="btn btn-gold btn-sm" href="#quests">Lihat Quest Tersedia <i class="bi bi-arrow-right ms-1"></i></a></div></div></main>';
  }

  function questsView() {
    const activeCount = state.quests.filter((quest) => quest.status === 'claimed' && quest.claimant === state.user.username).length;
    const available = state.quests.filter((quest) => quest.status === 'available');
    const canClaim = activeCount < 2;
    const content = available.length
      ? '<div class="quest-grid stagger">' + available.map((quest, index) => questCard(quest, 'available', canClaim).replace('class="quest-card fade-up"', 'class="quest-card fade-up" style="--i:' + index + '"')).join('') + '</div>'
      : '<div class="empty-state fade-up"><i class="bi bi-hourglass-split"></i><h6 class="fw-bold mt-2">Menunggu quest baru</h6><p class="text-muted-eco small mb-0">Kembali beberapa saat lagi atau hubungi admin.</p></div>';
    return '<main class="page-wrap"><div class="d-flex justify-content-between align-items-end gap-3 flex-wrap fade-up"><div><h1 class="h2 fw-bold mb-1">Quest Tersedia</h1><p class="text-muted-eco mb-0" id="availableCount">' + available.length + ' quest tersedia</p></div><span class="demo-chip" id="activeCountQuest">' + activeCount + '/2 quest berjalan</span></div>' +
      '<div class="soft-card p-3 p-md-4 mt-4 fade-up" style="--delay:.06s"><div class="row g-3 align-items-center"><div class="col-md-8"><h6 class="fw-bold mb-1"><i class="bi bi-info-circle text-eco me-1"></i> Cara kerja quest</h6><p class="text-muted-eco small mb-0">Pilih quest yang bisa kamu kerjakan. Setiap quest hanya bisa diambil satu siswa dan akan diganti quest baru. Kamu bisa membawa maksimal 2 quest aktif sekaligus.</p></div><div class="col-md-4 text-md-end"><a class="btn btn-eco-outline btn-sm" href="#home"><i class="bi bi-arrow-left me-1"></i> Kembali ke beranda</a></div></div></div>' +
      '<div class="section-heading"><div><h2>Pilih Petualanganmu</h2><p>Setiap quest punya target ecobrick dan hadiah ECOPOINT berbeda.</p></div></div><section id="availableQuests">' + content + '</section></main>';
  }

  function detailView(id) {
    const quest = state.quests.find((item) => item.id === id);
    const user = state.user;
    if (!quest) return '<main class="page-wrap"><a class="link-eco small d-inline-flex align-items-center mb-3 fade-up" href="#home"><i class="bi bi-arrow-left me-1"></i> Kembali ke halaman utama</a><div class="empty-state fade-up"><i class="bi bi-exclamation-triangle"></i><h6 class="fw-bold mt-2">Quest tidak ditemukan</h6><p class="text-muted-eco small mb-3">Kembali ke halaman utama untuk melihat quest aktif.</p><a class="btn btn-eco" href="#home">Kembali</a></div></main>';
    const template = quest.template || {};
    const target = Number(template.target) || 1;
    const progress = Number(quest.progress) || 0;
    const pct = Math.min(100, Math.round((progress / target) * 100));
    const editable = quest.status === 'claimed' && quest.claimant === user.username;
    const uploadBlock = '<div class="soft-card p-3 p-md-4 fade-up" style="--delay:.08s"><div class="d-flex justify-content-between align-items-center"><h5 class="fw-bold mb-0">Bukti Proses</h5>' + statusBadge(quest.status) + '</div><p class="text-muted-eco small mt-2">Unggah foto atau video saat membuat ecobrick. Setiap pengiriman menambah progres 1 ecobrick.</p><label class="upload-zone d-block" id="uploadZone" for="mediaInput"><i class="bi bi-cloud-arrow-up d-block"></i><strong class="d-block mt-2">Klik atau tarik file ke sini</strong><span class="text-muted-eco small">Foto JPG/PNG atau video MP4/WebM, maksimal 20 MB per file</span><input class="d-none" type="file" id="mediaInput" accept="image/jpeg,image/png,video/mp4,video/webm" multiple ' + (editable ? '' : 'disabled') + '></label>' + statusMessage(quest) + '</div>';
    const summaryBlock = '<div class="soft-card p-3 p-md-4 fade-up" style="--delay:.16s"><h5 class="fw-bold">Ringkasan Quest</h5><div class="d-flex justify-content-between small border-bottom py-2"><span class="text-muted-eco">Siswa</span><strong>' + esc(user.name) + '</strong></div><div class="d-flex justify-content-between small border-bottom py-2"><span class="text-muted-eco">Target</span><strong>' + esc(target) + ' ecobrick</strong></div><div class="d-flex justify-content-between small border-bottom py-2"><span class="text-muted-eco">Hadiah</span><strong>' + esc(template.reward) + ' ECOPOINT</strong></div><div class="d-flex justify-content-between small py-2"><span class="text-muted-eco">Diambil</span><strong>' + esc(fmtDate(quest.claimedAt || quest.createdAt)) + '</strong></div><button class="btn btn-gold w-100 mt-3" id="submitApprovalBtn" ' + (editable && progress >= target ? '' : 'disabled') + '><i class="bi bi-send me-1"></i> Ajukan ke Admin</button><div class="text-muted-eco text-center mt-2" style="font-size:.7rem">Aktif setelah ' + esc(target) + ' ecobrick terlaporkan</div></div>';
    const media = quest.media.length ? quest.media.map(mediaTile).join('') : '<div class="col-12"><div class="empty-state py-4"><i class="bi bi-images"></i><p class="text-muted-eco small mb-0">Belum ada bukti diunggah.</p></div></div>';
    return '<main class="page-wrap"><a class="link-eco small d-inline-flex align-items-center mb-3 fade-up" href="#home"><i class="bi bi-arrow-left me-1"></i> Kembali ke halaman utama</a><div id="questDetail"><div class="detail-hero fade-up"><div class="d-flex justify-content-between align-items-start gap-3"><div><span class="text-uppercase small fw-bold" style="color:rgba(255,255,255,.72);letter-spacing:.14em">Quest Siswa</span><h1 class="h3 fw-bold mt-1 mb-2">' + esc(template.title) + '</h1><div style="color:rgba(255,255,255,.86);max-width:56ch">' + esc(template.desc) + '</div></div>' + rewardBadge(template.reward) + '</div><div class="d-flex justify-content-between align-items-center mt-4 small"><span>Ecobrick terkumpul</span><strong>' + esc(progress) + ' / ' + esc(target) + '</strong></div><div class="progress mt-2" style="background:rgba(255,255,255,.28)"><div class="progress-bar-eco" style="width:' + pct + '%"></div></div>' + deadlineHtml(quest) + '</div><div class="row g-3 mt-1"><div class="col-lg-7">' + uploadBlock + '</div><div class="col-lg-5">' + summaryBlock + '</div></div><div class="section-heading"><div><h2>File Bukti Terkirim</h2><p>' + quest.media.length + ' file telah diunggah</p></div></div><div class="row g-3" id="mediaList">' + media + '</div></div></main>';
  }

  function historyView() {
    const mine = state.quests.filter((quest) => quest.claimant === state.user.username && quest.status !== 'available');
    const content = mine.length
      ? '<div class="timeline">' + mine.map((quest) => '<div class="timeline-item fade-up"><div class="soft-card p-3"><div class="d-flex justify-content-between align-items-start gap-2"><div><h6 class="fw-bold mb-1">' + esc(quest.template.title) + '</h6><span class="text-muted-eco small">Diambil ' + esc(fmtDate(quest.claimedAt || quest.createdAt)) + ' · ' + esc(quest.progress) + '/' + esc(quest.template.target) + ' ecobrick</span></div>' + statusBadge(quest.status) + '</div>' + deadlineHtml(quest) + (quest.note ? '<div class="small text-muted-eco mt-2">Catatan: ' + esc(quest.note) + '</div>' : '') + '</div></div>').join('') + '</div>'
      : '<div class="empty-state fade-up"><i class="bi bi-clock-history"></i><h6 class="fw-bold mt-2">Belum ada riwayat</h6><p class="text-muted-eco small mb-0">Quest yang Anda ambil akan muncul di sini.</p></div>';
    return '<main class="page-wrap"><div class="d-flex justify-content-between align-items-end gap-3 flex-wrap fade-up"><div><h1 class="h2 fw-bold mb-1">History Quest</h1><p class="text-muted-eco mb-0" id="historyCount">' + mine.length + ' quest tercatat</p></div><a class="btn btn-eco btn-sm" href="#quests"><i class="bi bi-plus-circle me-1"></i> Ambil Quest</a></div><section class="soft-card p-3 p-md-4 mt-4 fade-up" style="--delay:.06s"><div id="historyList">' + content + '</div></section></main>';
  }

  function currentRoute() {
    const hash = (location.hash || '#home').replace(/^#/, '');
    const parts = hash.split('/');
    return { section: parts[0] || 'home', id: parts[1] || null };
  }

  function go(hash) {
    if (location.hash === hash) render();
    else location.hash = hash;
  }

  function render() {
    ensurePool();
    runJobs();
    const app = $('#app');
    if (!state.user) {
      app.innerHTML = authView('login');
      return;
    }
    const route = currentRoute();
    let content = homeView();
    if (route.section === 'quests') content = questsView();
    else if (route.section === 'quest' && route.id) content = detailView(route.id);
    else if (route.section === 'history') content = historyView();
    app.innerHTML = topbar(route) + content + menuView();
  }

  function scheduleRefresh() {
    window.setTimeout(() => render(), DEMO_APPROVE_MS + 500);
    window.setTimeout(() => render(), DEMO_DEDUCT_MS + 500);
  }

  function claim(id) {
    const quest = state.quests.find((item) => item.id === id && item.status === 'available');
    if (!quest) return;
    const active = state.quests.filter((item) => item.status === 'claimed' && item.claimant === state.user.username).length;
    if (active >= 2) {
      toast('Maksimal 2 quest aktif.', 'error');
      return;
    }
    quest.status = 'claimed';
    quest.claimant = state.user.username;
    quest.claimedAt = new Date().toISOString();
    quest.dueAt = addDays(new Date(), QUEST_DAYS).toISOString();
    state.quests.push(makeQuest());
    save();
    toast('Quest berhasil diambil. Selesaikan dalam ' + QUEST_DAYS + ' hari!');
    go('#home');
  }

  function uploadFiles(questId, files) {
    const quest = state.quests.find((item) => item.id === questId);
    if (!quest || quest.status !== 'claimed' || quest.claimant !== state.user.username) return;
    const target = Number(quest.template.target) || 1;
    const list = Array.from(files || []);
    if (!list.length) return;
    let uploaded = 0;
    list.forEach((file) => {
      if (quest.progress >= target) return;
      if (ALLOWED.indexOf(file.type) < 0) {
        toast('Hanya file JPG, PNG, MP4, atau WebM yang diterima.', 'error');
        return;
      }
      if (file.size > MAX_FILE) {
        toast('Ukuran file maksimal 20 MB.', 'error');
        return;
      }
      quest.media.push({ name: file.name, type: file.type, url: URL.createObjectURL(file) });
      quest.progress = Math.min(target, quest.progress + 1);
      uploaded += 1;
    });
    if (!uploaded) return;
    save();
    toast('Bukti terkirim. Progres bertambah ' + uploaded + ' ecobrick.');
    render();
  }

  function submitQuest() {
    runJobs();
    const route = currentRoute();
    const quest = state.quests.find((item) => item.id === route.id);
    if (!quest || quest.status !== 'claimed' || quest.claimant !== state.user.username) return;
    const target = Number(quest.template.target) || 1;
    if (Number(quest.progress) < target) {
      toast('Progres belum memenuhi target.', 'error');
      return;
    }
    quest.status = 'submitted';
    quest.submittedAt = new Date().toISOString();
    save();
    toast('Quest dikirim ke admin untuk diverifikasi.');
    render();
    scheduleRefresh();
  }

  function logout() {
    state.user = null;
    save();
    go('#home');
  }

  function initAuth() {
    document.addEventListener('submit', (event) => {
      if (event.target.id === 'loginForm') {
        event.preventDefault();
        clearError($('#loginError'));
        const username = $('#loginUsername').value.trim();
        const password = $('#loginPassword').value;
        if (!username || password.length < 6) {
          showError($('#loginError'), 'Username wajib dan password minimal 6 karakter.');
          toast('Login gagal. Cek kembali kredensial.', 'error');
          return;
        }
        let user = state.users.find((item) => item.username === username);
        if (!user) {
          user = { username: username, name: username.replace(/[_-]+/g, ' '), absen: '01', kelas: 'XI RPL 1', jurusan: 'RPL', nisn: '1234567890', points: 40 };
          state.users.push(user);
        }
        state.user = user;
        save();
        toast('Selamat datang, ' + user.name + '!');
        window.setTimeout(() => go('#home'), 250);
      }
      if (event.target.id === 'registerForm') {
        event.preventDefault();
        clearError($('#registerError'));
        const payload = {
          name: $('#regName').value.trim(),
          absen: $('#regAbsen').value.trim(),
          kelas: $('#regKelas').value.trim().toUpperCase(),
          jurusan: $('#regJurusan').value.trim().toUpperCase(),
          nisn: $('#regNisn').value.trim(),
          username: $('#regUsername').value.trim(),
          password: $('#regPassword').value
        };
        if (!payload.name || !payload.absen || !payload.kelas || !payload.jurusan || !payload.username) {
          showError($('#registerError'), 'Lengkapi semua data siswa.');
          return;
        }
        if (!/^\d{8,12}$/.test(payload.nisn)) {
          showError($('#registerError'), 'NISN harus berisi 8–12 angka.');
          toast('NISN tidak valid.', 'error');
          return;
        }
        if (payload.password.length < 6) {
          showError($('#registerError'), 'Password minimal 6 karakter.');
          return;
        }
        if (state.users.some((user) => user.username === payload.username)) {
          showError($('#registerError'), 'Username sudah dipakai.');
          return;
        }
        state.users.push({ username: payload.username, name: payload.name, absen: payload.absen, kelas: payload.kelas, jurusan: payload.jurusan, nisn: payload.nisn, points: 40 });
        save();
        toast('Registrasi berhasil. Silakan login.');
        window.setTimeout(() => {
          $('#app').innerHTML = authView('login');
        }, 200);
      }
    });
  }

  document.addEventListener('click', (event) => {
    const passwordButton = event.target.closest('#toggleLoginPassword, #toggleRegPassword');
    if (passwordButton) {
      const input = passwordButton.id === 'toggleLoginPassword' ? $('#loginPassword') : $('#regPassword');
      if (input) {
        input.type = input.type === 'password' ? 'text' : 'password';
        const icon = $('i', passwordButton);
        if (icon) icon.className = input.type === 'password' ? 'bi bi-eye' : 'bi bi-eye-slash';
      }
      return;
    }
    const authLink = event.target.closest('[data-auth-view]');
    if (authLink) {
      event.preventDefault();
      $('#app').innerHTML = authView(authLink.getAttribute('data-auth-view'));
      return;
    }
    const claimButton = event.target.closest('[data-claim]');
    if (claimButton) {
      claim(claimButton.getAttribute('data-claim'));
      return;
    }
    const submitButton = event.target.closest('#submitApprovalBtn');
    if (submitButton && !submitButton.disabled) {
      submitQuest();
      return;
    }
    if (event.target.closest('[data-logout]')) {
      event.preventDefault();
      logout();
    }
  });

  document.addEventListener('change', (event) => {
    if (event.target.id === 'mediaInput') {
      const route = currentRoute();
      if (route.id) uploadFiles(route.id, event.target.files);
      event.target.value = '';
    }
  });

  ['dragenter', 'dragover'].forEach((name) => document.addEventListener(name, (event) => {
    const zone = event.target.closest('#uploadZone');
    if (zone) {
      event.preventDefault();
      zone.classList.add('drag-over');
    }
  }));

  ['dragleave', 'drop'].forEach((name) => document.addEventListener(name, (event) => {
    const zone = event.target.closest('#uploadZone');
    if (zone) {
      event.preventDefault();
      zone.classList.remove('drag-over');
      if (name === 'drop') {
        const route = currentRoute();
        if (route.id) uploadFiles(route.id, event.dataTransfer.files);
      }
    }
  }));

  window.addEventListener('hashchange', render);
  initAuth();
  if (!location.hash) location.hash = '#home';
  render();
})();
