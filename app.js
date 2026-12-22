/* Win 神・催眠術 — 繁體文字・粵語播音・教學與實踐系統 */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const LS = k => { try { return localStorage.getItem(k); } catch { return null; } };
const LSset = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const fmt = s => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s/3600), m = Math.floor(s%3600/60), x = s%60; return (h ? h+':' : '') + String(m).padStart(h?2:1,'0') + ':' + String(x).padStart(2,'0'); };
const esc = s => String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.6M12 19.4V22M2 12h2.6M19.4 12H22M4.9 4.9l1.9 1.9M17.2 17.2l1.9 1.9M19.1 4.9l-1.9 1.9M6.8 17.2l-1.9 1.9"/></svg>';
const MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5a8.6 8.6 0 1 0 10.7 10.7z"/></svg>';
const ICONS = {
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/></svg>',
  courses: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-7a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h7z"/></svg>',
  practice: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>',
  settings: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/></svg>',
};

const S = {
  data: null, tab: 'home', cat: '全部', chapterId: null,
  theme: LS('hyp_theme') || 'dark', fs: +(LS('hyp_fs') || 17),
  rate: +(LS('hyp_rate') || 1), bookmarks: JSON.parse(LS('hyp_bm') || '[]'),
  progress: JSON.parse(LS('hyp_prog') || '{}'), notes: JSON.parse(LS('hyp_notes') || '{}'),
  searchQ: '', activeSeg: -1, preloaded: +(LS('hyp_preloaded') || 0),
  practiceSel: null, timerSec: 0, timerRun: false, breathOn: false, breathPhase: 0,
};

/* 我跟住書入面嘅技術，自己整理出嚟嘅八套親身引導 */
const PRACTICES = [
  { id:'rapport', chapter:10, title:'我帶你建立親和感', desc:'我讀完書之後最深嘅體會：所有催眠都由「安全感」開始，先接軌，先可以引導。',
    steps:['我會用柔和語調同你同步呼吸，等身心先安靜落嚟。','我會跟住你慣用嘅感官語言（睇得到／聽得到／感覺到）去講。','先配合你而家嘅狀態，再一步一步帶去新可能。','我會用「係嘅，而且……」陪你行，唔會否定你。'],
    dur:300, breath:[4,4,6] },
  { id:'target', chapter:13, title:'我幫你設定催眠目標', desc:'入催眠之前，我會先同你鎖定一個清晰、正向、對你整體生活都好嘅目標。',
    steps:['我會問：你想得到乜，唔係想擺脫乜。','我會問：達成之後，你會睇到、聽到、感覺到啲乜。','我會同你確認吓呢個改變會唔會影響其他部分。','最後我會將目標收成一句肯定句，交畀你嘅潛意識。'],
    dur:300, breath:[4,4,6] },
  { id:'seeding', chapter:14, title:'我幫你種下改變嘅種子', desc:'我會喺對話入面，預先將安全、放鬆同改變嘅暗示，輕輕種落你嘅潛意識。',
    steps:['我會不時講「當你準備好嘅時候……」','我會用「可以」「或許」「慢慢」留選擇畀你，唔逼你。','我會描述具體感官：手臂變輕、呼吸變慢、肩頭鬆落。','我會重複關鍵句，等佢慢慢發芽。'],
    dur:300, breath:[4,7,8] },
  { id:'deepen', chapter:16, title:'我帶你進入深層放鬆', desc:'呢個係我每日都會自己做嘅一套：由表層放鬆，一層一層落去。',
    steps:['我會請你輕閉雙眼，吸氣、慢慢呼出，總共三次。','我會由額頭、眼瞼、下巴、肩、手、腹、腿，逐處放鬆。','我會由十數到一，每數一個字，人就再沉一層。','我會先同你約定安全詞，隨時可以清醒返。'],
    dur:600, breath:[4,7,8] },
  { id:'suggestion', chapter:15, title:'我替你設計有效嘅催眠指令', desc:'我學到最重要嘅一課：潛意識唔鍾意硬指令，鍾意柔和、正向、有留白嘅說話。',
    steps:['我會用現在式、正向講法：「我感到平靜」，唔講「我唔緊張」。','我會喺關鍵字前加停頓，等句說話落得實。','我會由最細嘅一步開始，容許你用最舒服嘅方式回應。','講完之後我會留白十至二十秒，唔急住填滿沉默。'],
    dur:300, breath:[4,4,6] },
  { id:'armlevitation', chapter:22, title:'我帶你體驗升手現象', desc:'書入面最經典嘅現象，我會一步步陪你，讓潛意識自己證明畀你睇。',
    steps:['我會請你放平右手，留意手掌嘅溫度同重量。','我會引導你想像一條暖暖嘅細線，輕輕牽起手腕。','我會慢慢講「愈來愈輕、緩緩向上」，交由潛意識完成。','到舒服高度我會穩住，再慢慢放回，同埋稱讚你。'],
    dur:600, breath:[4,4,6] },
  { id:'pain', chapter:28, title:'我帶你轉化痛症不適', desc:'我會陪你將痛覺一步步拉遠、變淡，讓身體慢慢鬆返落嚟。',
    steps:['我先帶你進入深度放鬆，呼吸變得均勻。','我會請你將唔舒服，想像成有顏色、形狀、溫度嘅一件物體。','我會陪你慢慢改佢嘅顏色、大細、距離，等佢愈來愈遠。','我會為嗰個位置植入清涼、被照顧嘅感覺。','完結前我一定會完整叫醒你，返返嚟清清楚楚。'],
    dur:600, breath:[4,7,8] },
  { id:'beliefsteps', chapter:35, title:'我陪你重整限制信念', desc:'我會陪你返去信念最先形成嗰一刻，溫柔啲同當時嘅自己講話，再裝入新信念。',
    steps:['我會先同你認出嗰句限制自己嘅說話。','我會陪你追溯佢第一次出現嘅畫面同年代。','我會以而家嘅你，去同理當時嗰個細路，放低舊情緒。','我會喺安全狀態下，植入新嘅支持性信念，想像未來印證。','我會請你記低三日內出現嘅微小轉變。'],
    dur:900, breath:[4,7,8] },
];

const A = $('#audio');

function boot() {
  document.documentElement.dataset.theme = S.theme;
  document.documentElement.style.setProperty('--fs', S.fs + 'px');
  document.querySelectorAll('[data-ico]').forEach(el => el.innerHTML = ICONS[el.dataset.ico] || '');
  syncThemeIcon();
  bindGlobal();
  fetch('data.json').then(r => r.json()).then(d => {
    S.data = d;
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
    render();
    startPreload();
  }).catch(e => { $('#main').innerHTML = '<div class="card">我暫時讀唔到教材資料：' + esc(e) + '</div>'; });
}
function syncThemeIcon() {
  // 深色用太陽（撳去變淺），淺色用月亮（撳去變深）
  $('#themeBtn').innerHTML = S.theme === 'dark' ? SUN : MOON;
}

function bindGlobal() {
  document.querySelectorAll('#bottomNav button').forEach(b => b.onclick = () => { S.tab = b.dataset.tab; S.chapterId = null; stopAudio(); render(); });
  $('#brandBtn').onclick = () => { S.tab = 'home'; S.chapterId = null; render(); };
  $('#themeBtn').onclick = () => { S.theme = S.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = S.theme; syncThemeIcon(); LSset('hyp_theme', S.theme); };
  $('#searchQuickBtn').onclick = () => { S.tab = 'search'; S.chapterId = null; render(); setTimeout(() => $('#searchInput')?.focus(), 60); };
  $('#playBtn').onclick = () => { if (A.paused) playAudio(); else pauseAudio(); };
  $('#prevSeg').onclick = () => jumpSegment(-1);
  $('#nextSeg').onclick = () => jumpSegment(1);
  $('#closePlayer').onclick = () => { stopAudio(); $('#player').classList.add('hidden'); };
  $('#rateBtn').onclick = () => { const list = [0.75, 1, 1.25, 1.5]; S.rate = list[(list.indexOf(S.rate) + 1) % list.length]; A.playbackRate = S.rate; updatePlayerMeta(); LSset('hyp_rate', S.rate); };
  $('#seek').oninput = e => { if (A.duration) A.currentTime = (+e.target.value / 1000) * A.duration; };
  A.addEventListener('timeupdate', onTime);
  A.addEventListener('ended', () => { const c = curChapter(); if (c && c.id + 1 < S.data.chapters.length) playChapter(c.id + 1, 0); else pauseAudio(); });
  A.addEventListener('loadedmetadata', () => { $('#player').classList.remove('hidden'); updatePlayerMeta(); });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !A.paused && navigator.mediaSession) navigator.mediaSession.playbackState = 'playing';
  });
  _initBackgroundPlayGuard();
}

function _initBackgroundPlayGuard() {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.setActionHandler('play', () => playAudio());
  navigator.mediaSession.setActionHandler('pause', () => pauseAudio());
  navigator.mediaSession.setActionHandler('previoustrack', () => jumpSegment(-1));
  navigator.mediaSession.setActionHandler('nexttrack', () => jumpSegment(1));
  navigator.mediaSession.setActionHandler('stop', () => stopAudio());
}
function _ensureMediaSession() {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: curChapter()?.title || 'Win 神・催眠術',
      artist: '我（大衛）用粵語讀畀你聽',
      album: 'Win 神・催眠術',
      artwork: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
                { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }],
    });
    navigator.mediaSession.playbackState = 'playing';
  } catch {}
}

function curChapter() { return S.data?.chapters.find(c => c.id === S.chapterId) || null; }
function saveProgress() {
  const c = curChapter(); if (!c) return;
  S.progress[c.id] = { at: A.currentTime || 0, pct: A.duration ? Math.min(1, A.currentTime / A.duration) : 0 };
  LSset('hyp_prog', JSON.stringify(S.progress));
}
function playChapter(id, segIdx = 0) {
  const c = S.data.chapters.find(x => x.id === id); if (!c) return;
  S.chapterId = id; S.activeSeg = segIdx;
  A.src = c.audio; A.playbackRate = S.rate;
  const seg = c.segments[segIdx] || c.segments[0];
  A.currentTime = seg ? seg.start : 0;
  $('#player').classList.remove('hidden');
  updatePlayerMeta();
  playAudio();
  if (S.tab === 'courses' || S.tab === 'home') { S.tab = 'reader'; render(); }
  else if (S.tab === 'reader') renderReader();
}
function playAudio() {
  if (!A.src) return;
  _ensureMediaSession(); // 必須喺 play() 之前同步註冊
  A.play().catch(e => console.warn('播唔到', e));
  $('#playBtn').textContent = '❚❚';
  if (navigator.mediaSession) navigator.mediaSession.playbackState = 'playing';
}
function pauseAudio() { A.pause(); $('#playBtn').textContent = '▶'; saveProgress(); if (navigator.mediaSession) navigator.mediaSession.playbackState = 'paused'; }
function stopAudio() { A.pause(); A.removeAttribute('src'); A.load(); $('#playBtn').textContent = '▶'; saveProgress(); }
function jumpSegment(d) {
  const c = curChapter(); if (!c) return;
  const i = Math.max(0, Math.min(c.segments.length - 1, (S.activeSeg < 0 ? 0 : S.activeSeg) + d));
  S.activeSeg = i; A.currentTime = c.segments[i].start;
  if (A.paused) playAudio();
  renderReader(); updatePlayerMeta();
}
function updatePlayerMeta() {
  const c = curChapter(); if (!c) return;
  $('#playerTitle').textContent = '我讀緊：' + (c.id + 1) + '. ' + c.title;
  $('#rateBtn').textContent = (S.rate === 1 ? '1' : S.rate) + '倍';
  $('#playerTime').textContent = fmt(A.currentTime) + ' / ' + fmt(A.duration || c.duration);
}
function onTime() {
  const c = curChapter(); if (!c || !c.segments.length) return;
  const t = A.currentTime;
  let lo = 0, hi = c.segments.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (c.segments[mid].start <= t) lo = mid; else hi = mid - 1; }
  if (lo !== S.activeSeg) {
    S.activeSeg = lo;
    document.querySelectorAll('.seg').forEach((el, i) => el.classList.toggle('active', i === lo));
    const act = document.querySelector('.seg.active');
    if (act && S.tab === 'reader') act.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  $('#seek').value = A.duration ? Math.round(t / A.duration * 1000) : 0;
  updatePlayerMeta();
  if (Math.floor(t) % 5 === 0) saveProgress();
}

function render() {
  document.querySelectorAll('#bottomNav button').forEach(b => b.classList.toggle('active', b.dataset.tab === (S.tab === 'reader' ? 'courses' : S.tab)));
  const m = $('#main');
  if (S.tab === 'reader' && S.chapterId != null) return renderReader(m);
  if (S.tab === 'home') return renderHome(m);
  if (S.tab === 'courses') return renderCourses(m);
  if (S.tab === 'practice') return renderPractice(m);
  if (S.tab === 'search') return renderSearch(m);
  if (S.tab === 'bookmarks') return renderBookmarks(m);
  if (S.tab === 'settings') return renderSettings(m);
  renderHome(m);
}

function renderHome(m) {
  const d = S.data, done = Object.values(S.progress).filter(p => p.pct >= .9).length;
  const lastId = Object.keys(S.progress).map(Number).sort((a,b) => (S.progress[b].at||0)-(S.progress[a].at||0))[0];
  const last = lastId != null ? d.chapters.find(c => c.id === lastId) : d.chapters[0];
  const pct = Math.round(done / d.chapters.length * 100);
  m.innerHTML = `
    <div class="hero">
      <div class="hero-kicker">我親身讀完，親身帶你練</div>
      <h1>Win 神・催眠術</h1>
      <p>我將全書 36 章成一章一章陪你讀、一段一段讀畀你聽、一步一步帶你做。</p>
      <div class="stats">
        <div class="stat"><b>${d.chapters.length}</b><span>章節</span></div>
        <div class="stat"><b>${(d.totalChars/10000).toFixed(1)}萬</b><span>繁體字</span></div>
        <div class="stat"><b>${fmt(d.totalDuration)}</b><span>我讀畀你聽</span></div>
      </div>
      <button class="btn btn-gold" id="startBtn">${done ? '我陪你繼續' : '跟我由第一章開始'}</button>
    </div>
    <div class="card continue">
      <div style="flex:1;min-width:180px">
        <div style="font-size:11px;color:var(--green)">我上次讀到呢度</div>
        <div style="font-size:15px;font-weight:700;color:var(--gold2)">${esc(last.title)}</div>
        <div class="bar"><i style="width:${Math.round((S.progress[last.id]?.pct||0)*100)}%"></i></div>
      </div>
      <button class="btn btn-ghost btn-sm" id="resumeBtn">我繼續讀</button>
    </div>
    <div class="section-title"><h2>你想我帶你去做乜？</h2><small>全本離線都聽到</small></div>
    <div class="grid">
      <div class="card entry" id="eCourse"><div class="ico">課</div><h3>陪你逐章讀</h3><p>36 章由基礎到實作，我逐段用粵語男聲讀畀你聽。</p></div>
      <div class="card entry" id="ePractice"><div class="ico">行</div><h3>帶你親身練</h3><p>我整理咗 8 套引導，連呼吸節拍同計時都陪你。</p></div>
      <div class="card entry" id="eSearch"><div class="ico">尋</div><h3>幫你喺書入面搵</h3><p>講個關鍵字，我即刻搵出相關段落讀畀你聽。</p></div>
      <div class="card entry" id="eBookmark"><div class="ico">記</div><h3>我替你記低</h3><p>你鍾意嘅段落同體會，我幫你收好喺呢度。</p></div>
    </div>
    <div class="card">
      <div class="row"><div><div style="font-size:14px;color:var(--gold2)">我陪你行到咗邊</div><div style="font-size:12px;color:var(--muted)">已讀完 ${done} / ${d.chapters.length} 章</div></div><b style="color:var(--green);font-size:22px">${pct}%</b></div>
      <div class="progress-track"><i style="width:${pct}%"></i></div>
    </div>`;
  $('#startBtn').onclick = () => playChapter(last.id, 0);
  $('#resumeBtn').onclick = () => playChapter(last.id, 0);
  $('#eCourse').onclick = () => { S.tab = 'courses'; render(); };
  $('#ePractice').onclick = () => { S.tab = 'practice'; render(); };
  $('#eSearch').onclick = () => { S.tab = 'search'; render(); };
  $('#eBookmark').onclick = () => { S.tab = 'bookmarks'; render(); };
}

function renderCourses(m) {
  const cats = ['全部', ...new Set(S.data.chapters.map(c => c.category))];
  const list = S.data.chapters.filter(c => S.cat === '全部' || c.category === S.cat);
  m.innerHTML = `
    <div class="section-title"><h2>我陪你逐章讀</h2><small>全書 ${S.data.chapters.length} 章 · 依原書次序</small></div>
    <div class="chips">${cats.map(c => `<button class="chip ${c===S.cat?'active':''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <div class="chapter-list">${list.map(c => {
      const p = S.progress[c.id] || {}, done = p.pct >= .9;
      return `<div class="card chapter ${done?'done':''}" data-id="${c.id}">
        <div class="num">${String(c.id+1).padStart(2,'0')}</div>
        <div class="ch-info"><h3>${esc(c.title)}${done?'<span class="tag">讀完啦</span>':''}</h3>
          <div class="ch-meta">第 ${c.page}–${c.endPage} 頁 · ${fmt(c.duration)} · ${c.chars.toLocaleString()} 字${p.pct?` · 我讀到 ${Math.round(p.pct*100)}%`:''}</div></div>
        <button class="ch-play" data-play="${c.id}">▶</button>
      </div>`;
    }).join('')}</div>`;
  m.querySelectorAll('.chip').forEach(b => b.onclick = () => { S.cat = b.dataset.cat; renderCourses(m); });
  m.querySelectorAll('.chapter').forEach(el => el.onclick = e => {
    if (e.target.closest('[data-play]')) return;
    S.chapterId = +el.dataset.id; S.tab = 'reader'; render();
  });
  m.querySelectorAll('[data-play]').forEach(b => b.onclick = e => { e.stopPropagation(); playChapter(+b.dataset.play, 0); });
}

function renderReader(m = $('#main')) {
  const c = curChapter(); if (!c) return renderCourses(m);
  const isBM = S.bookmarks.some(b => b.chapter === c.id);
  m.innerHTML = `
    <div class="reader-head">
      <button class="btn btn-ghost btn-sm" id="backBtn">← 返去目錄</button>
      <div style="font-size:12px;color:var(--muted)">第 ${c.page}–${c.endPage} 頁 · ${c.category}</div>
      <div style="display:flex;gap:6px">
        <button class="btn btn-ghost btn-sm" id="fsDown">字細</button>
        <button class="btn btn-ghost btn-sm" id="fsUp">字大</button>
        <button class="btn btn-ghost btn-sm" id="bmBtn">${isBM?'我已記低':'替我記低'}</button>
      </div>
    </div>
    <h2 style="margin:0 0 12px;color:var(--gold2)">${String(c.id+1).padStart(2,'0')} · ${esc(c.title)}</h2>
    <div class="card reader-body" id="readerBody">
      ${c.segments.map((s,i) => `<div class="seg ${i===S.activeSeg?'active':''}" data-seg="${i}">${esc(s.text)}</div>`).join('')}
    </div>
    <div class="note">我而家正用粵語男聲讀緊呢一章。你撳任何一段，我就由嗰度接住讀；熄咗屏幕我都會繼續讀落去。</div>
    <div class="row" style="margin-top:14px">
      <button class="btn btn-ghost btn-sm" id="prevCh" ${c.id===0?'disabled':''}>← 上一章</button>
      <button class="btn btn-gold btn-sm" id="playCh">${S.chapterId===c.id && !A.paused ? '❚❚ 我停一停' : '▶ 我讀畀你聽'}</button>
      <button class="btn btn-ghost btn-sm" id="nextCh" ${c.id+1>=S.data.chapters.length?'disabled':''}>下一章 →</button>
    </div>
    <div class="card" style="margin-top:14px">
      <div style="font-size:13px;color:var(--gold2)">我替你記低呢一章嘅體會</div>
      <textarea id="chNote" placeholder="你讀完呢章有乜感受？寫落嚟，我幫你存好……">${esc(S.notes[c.id]||'')}</textarea>
      <button class="btn btn-ghost btn-sm" id="saveNote" style="margin-top:8px">替我存好</button>
    </div>`;
  $('#backBtn').onclick = () => { S.tab = 'courses'; render(); };
  $('#fsDown').onclick = () => { S.fs = Math.max(14, S.fs - 1); document.documentElement.style.setProperty('--fs', S.fs+'px'); LSset('hyp_fs', S.fs); };
  $('#fsUp').onclick = () => { S.fs = Math.min(24, S.fs + 1); document.documentElement.style.setProperty('--fs', S.fs+'px'); LSset('hyp_fs', S.fs); };
  $('#bmBtn').onclick = () => {
    const i = S.bookmarks.findIndex(b => b.chapter === c.id);
    if (i >= 0) S.bookmarks.splice(i, 1); else S.bookmarks.push({ chapter: c.id, seg: S.activeSeg, at: Date.now() });
    LSset('hyp_bm', JSON.stringify(S.bookmarks)); renderReader(m);
  };
  m.querySelectorAll('.seg').forEach(el => el.onclick = () => playChapter(c.id, +el.dataset.seg));
  $('#playCh').onclick = () => { if (S.chapterId===c.id && !A.paused) pauseAudio(); else playChapter(c.id, S.activeSeg>=0?S.activeSeg:0); };
  $('#prevCh').onclick = () => playChapter(Math.max(0, c.id-1), 0);
  $('#nextCh').onclick = () => playChapter(Math.min(S.data.chapters.length-1, c.id+1), 0);
  $('#saveNote').onclick = () => { S.notes[c.id] = $('#chNote').value; LSset('hyp_notes', JSON.stringify(S.notes)); $('#saveNote').textContent = '存好啦'; setTimeout(()=>$('#saveNote').textContent='替我存好',1200); };
}

function renderPractice(m) {
  const cur = PRACTICES.find(p => p.id === S.practiceSel) || PRACTICES[0];
  const ch = S.data.chapters[cur.chapter];
  m.innerHTML = `
    <div class="section-title"><h2>我帶你親身練</h2><small>8 套我整理出嚟嘅引導</small></div>
    <div class="chips">${PRACTICES.map(p => `<button class="chip ${p.id===cur.id?'active':''}" data-p="${p.id}">${esc(p.title)}</button>`).join('')}</div>
    <div class="card practice-card">
      <h3>${esc(cur.title)}</h3><p class="desc">${esc(cur.desc)}</p>
      <ol class="steps">${cur.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
      <div class="breath-wrap">
        <div class="breath-orb" id="breathOrb">${S.breathOn?'呼吸':'吸氣'}</div>
        <div style="flex:1">
          <div style="font-size:11px;color:var(--green)">我陪你跟呢個節拍：吸 ${cur.breath[0]} · 停 ${cur.breath[1]} · 呼 ${cur.breath[2]} 秒</div>
          <div class="timer" id="timerTxt">${fmt(S.timerSec)}</div>
          <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
            <button class="btn btn-gold btn-sm" id="timerBtn">${S.timerRun?'我停一停':'陪我開始'}</button>
            <button class="btn btn-ghost btn-sm" id="breathBtn">${S.breathOn?'停呼吸':'開呼吸節拍'}</button>
            <button class="btn btn-ghost btn-sm" id="resetBtn">重新開始</button>
          </div>
        </div>
      </div>
      <div class="row">
        <button class="btn btn-ghost btn-sm" id="listenBtn">▶ 我先讀呢段書畀你聽：${esc(ch.title)}</button>
        <span style="font-size:11px;color:var(--muted)">${fmt(ch.duration)}</span>
      </div>
      <div style="margin-top:14px">
        <div style="font-size:13px;color:var(--gold2)">我替你記低今次嘅感受</div>
        <textarea id="pNote" placeholder="練完之後，身體有乜唔同？我幫你存低……">${esc(S.notes['p_'+cur.id]||'')}</textarea>
        <button class="btn btn-ghost btn-sm" id="savePNote" style="margin-top:8px">替我存好</button>
      </div>
    </div>
    <div class="note">跟住我嘅節拍，慢慢放鬆，享受呢一段屬於你自己嘅時間。</div>`;
  m.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { stopPractice(); S.practiceSel = b.dataset.p; renderPractice(m); });
  $('#listenBtn').onclick = () => playChapter(cur.chapter, 0);
  $('#timerBtn').onclick = () => {
    if (!S.timerRun && S.timerSec === 0) S.timerSec = cur.dur;
    S.timerRun = !S.timerRun;
    $('#timerBtn').textContent = S.timerRun ? '我停一停' : '陪我開始';
    if (S.timerRun) tickTimer(cur.dur);
  };
  $('#resetBtn').onclick = () => { stopPractice(); renderPractice(m); };
  $('#breathBtn').onclick = () => {
    S.breathOn = !S.breathOn; S.breathPhase = 0;
    $('#breathBtn').textContent = S.breathOn ? '停呼吸' : '開呼吸節拍';
    if (S.breathOn) tickBreath(cur.breath); else $('#breathOrb').textContent = '呼吸';
  };
  $('#savePNote').onclick = () => { S.notes['p_'+cur.id] = $('#pNote').value; LSset('hyp_notes', JSON.stringify(S.notes)); $('#savePNote').textContent = '存好啦'; setTimeout(()=>$('#savePNote').textContent='替我存好',1200); };
}
function tickTimer() {
  if (!S.timerRun) return;
  const t = $('#timerTxt'); if (!t) return;
  t.textContent = fmt(S.timerSec);
  if (S.timerSec > 0) { S.timerSec--; setTimeout(() => tickTimer(), 1000); }
  else { S.timerRun = false; const b = $('#timerBtn'); if (b) b.textContent = '練完啦 · 再嚟一次'; }
}
function tickBreath(pat) {
  if (!S.breathOn) return;
  const orb = $('#breathOrb'); if (!orb) return;
  const names = ['吸氣','屏息','呼氣'];
  const label = names[S.breathPhase % 3], sec = pat[S.breathPhase % 3];
  orb.textContent = label + ' ' + sec;
  orb.style.transform = (S.breathPhase % 3 === 0) ? 'scale(1.22)' : (S.breathPhase % 3 === 2 ? 'scale(.86)' : 'scale(1.05)');
  S.breathPhase++;
  setTimeout(() => tickBreath(pat), sec * 1000);
}
function stopPractice() { S.timerRun = false; S.breathOn = false; S.timerSec = 0; }

function renderSearch(m) {
  const q = S.searchQ.trim();
  let hits = [];
  if (q) for (const c of S.data.chapters) c.segments.forEach((s,i) => { if (s.text.includes(q)) hits.push({ c, i, s }); });
  m.innerHTML = `
    <div class="section-title"><h2>我幫你喺書入面搵</h2><small>全書 ${S.data.totalChars.toLocaleString()} 字</small></div>
    <input class="search-input" id="searchInput" placeholder="你想我搵乜？例如：潛意識、放鬆、催眠指令" value="${esc(q)}">
    <div id="hits">${q ? (hits.length ? `<div style="font-size:12px;color:var(--green);margin-bottom:8px">我幫你搵到 ${hits.length} 段</div>` + hits.slice(0,120).map(h =>
      `<div class="card hit" data-ch="${h.c.id}" data-seg="${h.i}"><h4>${String(h.c.id+1).padStart(2,'0')} · ${esc(h.c.title)} · 第 ${h.s.page} 頁</h4><p>${esc(h.s.text).replace(new RegExp(esc(q),'g'), x => '<mark>'+x+'</mark>')}</p></div>`).join('')
      : '<div class="card" style="color:var(--muted)">我搵唔到呀，換個關鍵字試下？</div>') : '<div class="card" style="color:var(--muted)">打個關鍵字，我幫你喺全書搵出嚟，撳一下就即刻讀畀你聽。</div>'}</div>`;
  $('#searchInput').oninput = e => { S.searchQ = e.target.value; const pos = e.target.selectionStart; renderSearch(m); const el = $('#searchInput'); el.focus(); el.setSelectionRange(pos, pos); };
  m.querySelectorAll('.hit').forEach(el => el.onclick = () => playChapter(+el.dataset.ch, +el.dataset.seg));
}

function renderBookmarks(m) {
  const list = S.bookmarks.slice().sort((a,b) => b.at - a.at);
  m.innerHTML = `<div class="section-title"><h2>我替你記低咗</h2><small>${list.length} 個書籤</small></div>` +
    (list.length ? list.map(b => { const c = S.data.chapters[b.chapter]; const s = c.segments[b.seg] || c.segments[0];
      return `<div class="card hit" data-ch="${b.chapter}" data-seg="${b.seg}"><h4>${String(b.chapter+1).padStart(2,'0')} · ${esc(c.title)}</h4><p>${esc(s?.text||'')}</p></div>`;
    }).join('') : '<div class="card" style="color:var(--muted)">未記低過段落。喺閱讀頁撳「替我記低」，我就幫你收好。</div>');
  m.querySelectorAll('.hit').forEach(el => el.onclick = () => playChapter(+el.dataset.ch, +el.dataset.seg));
}

function renderSettings(m) {
  const cached = S.preloaded;
  m.innerHTML = `
    <div class="section-title"><h2>系統設定</h2></div>
    <div class="card">
      <div class="row"><div><b>光暗外觀</b><div style="font-size:12px;color:var(--muted)">深色黑金／淺色米金，撳太陽或月亮切換</div></div>
        <button class="switch ${S.theme==='dark'?'on':''}" id="themeSw"></button></div>
      <div class="row"><div><b>我讀嘅語速</b><div style="font-size:12px;color:var(--muted)">慢啲／正常／快啲，揀你聽得最舒服嘅</div></div>
        <button class="btn btn-ghost btn-sm" id="rateSet">${(S.rate===1?'1':S.rate)}倍</button></div>
      <div class="row"><div><b>文字大細</b><div style="font-size:12px;color:var(--muted)">目前 ${S.fs}</div></div>
        <div><button class="btn btn-ghost btn-sm" id="fsS">字細</button> <button class="btn btn-ghost btn-sm" id="fsL">字大</button></div></div>
    </div>
    <div class="card" style="margin-top:12px">
      <div style="font-weight:700;color:var(--gold2)">離線預載我嘅播音</div>
      <p style="font-size:12px;color:var(--muted)">一入嚟我就會自動將全書 ${S.data.chapters.length} 章粵語播音收好喺離線快取；裝成應用程式後熄屏都繼續讀畀你聽。</p>
      <div class="progress-track"><i style="width:${Math.round(cached/S.data.chapters.length*100)}%"></i></div>
      <div style="font-size:12px;color:var(--green);margin:6px 0 10px">已收好 ${cached} / ${S.data.chapters.length} 章${cached>=S.data.chapters.length?'（全部就緒）':''}</div>
      <button class="btn btn-gold btn-sm" id="preloadBtn">即刻預載全部播音</button>
    </div>
    <div class="card" style="margin-top:12px">
      <div style="font-weight:700;color:var(--gold2)">我嘅聲線</div>
      <div style="font-size:12px;color:var(--muted);margin-top:4px">粵語男聲（大衛）· 速度 -6% · 音調 -3Hz · 音量 +4%</div>
      <div style="font-size:12px;color:var(--muted)">全書 ${fmt(S.data.totalDuration)} · 繁體原文 ${S.data.totalChars.toLocaleString()} 字</div>
      <button class="btn btn-ghost btn-sm" id="clearProg" style="margin-top:10px">重設我嘅閱讀進度（書籤同筆記會保留）</button>
    </div>`;
  $('#themeSw').onclick = () => $('#themeBtn').click();
  $('#rateSet').onclick = () => $('#rateBtn').click();
  $('#fsS').onclick = () => { S.fs = Math.max(14, S.fs-1); document.documentElement.style.setProperty('--fs',S.fs+'px'); LSset('hyp_fs',S.fs); renderSettings(m); };
  $('#fsL').onclick = () => { S.fs = Math.min(24, S.fs+1); document.documentElement.style.setProperty('--fs',S.fs+'px'); LSset('hyp_fs',S.fs); renderSettings(m); };
  $('#preloadBtn').onclick = () => startPreload(true);
  $('#clearProg').onclick = () => { if (confirm('確定重設閱讀進度？書籤同筆記會保留。')) { S.progress = {}; LSset('hyp_prog','{}'); alert('進度已重設'); } };
}

async function startPreload(force = false) {
  if (!S.data || (!force && S.preloaded >= S.data.chapters.length)) return;
  const list = S.data.chapters;
  let i = 0, done = S.preloaded;
  const worker = async () => {
    while (i < list.length) {
      const c = list[i++];
      try {
        const r = await fetch(c.audio);
        if (r.ok) { await r.blob(); done++; S.preloaded = Math.max(S.preloaded, done); LSset('hyp_preloaded', S.preloaded); }
      } catch {}
      if (S.tab === 'settings') { const el = document.querySelector('#main .progress-track i'); if (el) el.style.width = Math.round(S.preloaded/list.length*100)+'%'; }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
}

boot();
})();
