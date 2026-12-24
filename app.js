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
  music: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2.2"/><circle cx="17" cy="16" r="2.2"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>',
  settings: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/></svg>',
};

const S = {
  data: null, cards: [], practices: [], selfs: [], music: [],
  tab: 'home', cat: '全部', chapterId: null, selfId: null, guideId: null,
  theme: LS('hyp_theme') || 'dark', fs: +(LS('hyp_fs') || 17),
  rate: +(LS('hyp_rate') || 1), bookmarks: JSON.parse(LS('hyp_bm') || '[]'),
  progress: JSON.parse(LS('hyp_prog') || '{}'), notes: JSON.parse(LS('hyp_notes') || '{}'),
  searchQ: '', activeSeg: -1, preloaded: +(LS('hyp_preloaded') || 0), preloadTotal: 0, _preloading: false,
  practiceSel: null, timerSec: 0, timerRun: false, breathOn: false, breathPhase: 0,
  musicId: LS('hyp_music') || 'deep', musicOn: false, cardOpen: false,
};

const A = $('#audio');
const BGM = $('#bgm');
const BREATH = $('#breathAudio');
let breathRaf = 0;

function boot() {
  document.documentElement.dataset.theme = S.theme;
  document.documentElement.style.setProperty('--fs', S.fs + 'px');
  document.querySelectorAll('[data-ico]').forEach(el => el.innerHTML = ICONS[el.dataset.ico] || '');
  syncThemeIcon();
  bindGlobal();
  Promise.all([
    fetch('data.json').then(r => r.json()),
    fetch('cards.json').then(r => r.json()).catch(() => []),
    fetch('practices.json').then(r => r.json()).catch(() => []),
    fetch('self_hypnosis.json').then(r => r.json()).catch(() => []),
    fetch('music.json').then(r => r.json()).catch(() => []),
  ]).then(([d, cards, prac, selfs, music]) => {
    S.data = d; S.cards = cards; S.practices = prac; S.selfs = selfs; S.music = music;
    S.preloadTotal = allAudioList().length;
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
    render();
    startPreload();
  }).catch(e => { $('#main').innerHTML = '<div class="card">我暫時讀唔到資料：' + esc(e) + '</div>'; });
}
function syncThemeIcon() { $('#themeBtn').innerHTML = S.theme === 'dark' ? SUN : MOON; }

function bindGlobal() {
  document.querySelectorAll('#bottomNav button').forEach(b => b.onclick = () => { S.tab = b.dataset.tab; S.chapterId = null; S.selfId = null; S.guideId = null; stopAudio(); render(); });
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
  A.addEventListener('ended', () => { const c = curChapter(); if (c && c.id + 1 < S.data.chapters.length) playChapter(c.id + 1, 0); else { pauseAudio(); if (S.guideId && S.tab === 'practice') renderPractice(); else if (S.selfId && S.tab === 'selfhyp') renderSelf(); } });
  A.addEventListener('loadedmetadata', () => { $('#player').classList.remove('hidden'); updatePlayerMeta(); });
  document.addEventListener('visibilitychange', () => {
    if (!navigator.mediaSession) return;
    if (!A.paused || (S.musicOn && !BGM.paused)) {
      try { navigator.mediaSession.playbackState = 'playing'; } catch {}
    }
  });
  _initBackgroundPlayGuard();
}
function _initBackgroundPlayGuard() {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.setActionHandler('play', () => playAudio());
  navigator.mediaSession.setActionHandler('pause', () => pauseAudio());
  navigator.mediaSession.setActionHandler('previoustrack', () => jumpSegment(-1));
  navigator.mediaSession.setActionHandler('nexttrack', () => jumpSegment(1));
  navigator.mediaSession.setActionHandler('stop', () => { stopAudio(); if (S.musicOn) stopMusic(); });
}
function _ensureMediaSession(title) {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: title || curChapter()?.title || 'Win 神・催眠術',
      artist: '我（大衛）用粵語讀畀你聽',
      album: 'Win 神・催眠術',
      artwork: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
                { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
                { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
    });
    navigator.mediaSession.playbackState = 'playing';
  } catch {}
}

function curChapter() { return S.chapterId != null ? S.data?.chapters.find(c => c.id === S.chapterId) || null : null; }
function curSelf() { return S.selfId ? S.selfs.find(x => x.id === S.selfId) || null : null; }
function curGuide() { return S.guideId ? S.practices.find(x => x.id === S.guideId) || null : null; }
function curCard() { return curChapter() ? S.cards.find(c => c.id === S.chapterId) : null; }
function saveProgress() {
  const c = curChapter(); if (!c) return;
  S.progress[c.id] = { at: A.currentTime || 0, pct: A.duration ? Math.min(1, A.currentTime / A.duration) : 0 };
  LSset('hyp_prog', JSON.stringify(S.progress));
}
function playChapter(id, segIdx = 0) {
  const c = S.data.chapters.find(x => x.id === id); if (!c) return;
  if (S.breathOn) stopBreath();
  S.chapterId = id; S.selfId = null; S.guideId = null; S.activeSeg = segIdx; S.cardOpen = false;
  A.src = c.audio; A.playbackRate = S.rate;
  const seg = c.segments[segIdx] || c.segments[0];
  A.currentTime = seg ? seg.start : 0;
  $('#player').classList.remove('hidden');
  updatePlayerMeta();
  playAudio();
  if (S.tab === 'courses' || S.tab === 'home') { S.tab = 'reader'; render(); }
  else if (S.tab === 'reader') renderReader();
}
function playSelf(id) {
  const s = S.selfs.find(x => x.id === id); if (!s) return;
  if (S.breathOn) stopBreath();
  S.selfId = id; S.chapterId = null; S.guideId = null; S.activeSeg = -1;
  A.src = 'audio/self_' + s.id + '.mp3'; A.playbackRate = S.rate;
  $('#player').classList.remove('hidden');
  updatePlayerMeta();
  playAudio();
  renderSelf();
}
function playGuide(id) {
  const g = S.practices.find(x => x.id === id); if (!g || !g.audio) return;
  if (S.breathOn) stopBreath();
  S.guideId = id; S.selfId = null; S.chapterId = null; S.activeSeg = -1;
  A.src = g.audio; A.playbackRate = S.rate;
  $('#player').classList.remove('hidden');
  updatePlayerMeta();
  playAudio();
  if (S.tab === 'practice') renderPractice();
}
function playAudio() {
  if (!A.src) return;
  const s = curSelf(), g = curGuide();
  _ensureMediaSession(s ? s.title : (g ? g.title : undefined));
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
  const s = curSelf();
  if (s) {
    $('#playerTitle').textContent = '我讀緊：' + s.title;
    $('#rateBtn').textContent = (S.rate === 1 ? '1' : S.rate) + '倍';
    $('#playerTime').textContent = fmt(A.currentTime) + ' / ' + fmt(A.duration || s.duration);
    return;
  }
  const g = curGuide();
  if (g) {
    $('#playerTitle').textContent = '我讀緊：' + g.title;
    $('#rateBtn').textContent = (S.rate === 1 ? '1' : S.rate) + '倍';
    $('#playerTime').textContent = fmt(A.currentTime) + ' / ' + fmt(A.duration || g.duration);
    return;
  }
  const c = curChapter(); if (!c) return;
  $('#playerTitle').textContent = '我讀緊：' + (c.id + 1) + '. ' + c.title;
  $('#rateBtn').textContent = (S.rate === 1 ? '1' : S.rate) + '倍';
  $('#playerTime').textContent = fmt(A.currentTime) + ' / ' + fmt(A.duration || c.duration);
}
function onTime() {
  if (S.selfId || S.guideId) {
    $('#seek').value = A.duration ? Math.round(A.currentTime / A.duration * 1000) : 0;
    updatePlayerMeta();
    if (navigator.mediaSession && navigator.mediaSession.setPositionState && A.duration && isFinite(A.duration)) { try { navigator.mediaSession.setPositionState({ duration: A.duration, playbackRate: A.playbackRate || 1, position: Math.min(A.currentTime, A.duration) }); } catch {} }
    return;
  }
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
  if (navigator.mediaSession && navigator.mediaSession.setPositionState && A.duration && isFinite(A.duration)) { try { navigator.mediaSession.setPositionState({ duration: A.duration, playbackRate: A.playbackRate || 1, position: Math.min(t, A.duration) }); } catch {} }
  if (Math.floor(t) % 5 === 0) saveProgress();
}

function render() {
  if (S.tab !== 'practice' && S.breathOn) stopBreath();
  document.querySelectorAll('#bottomNav button').forEach(b => b.classList.toggle('active', b.dataset.tab === (S.tab === 'reader' ? 'courses' : S.tab === 'selfhyp' ? 'practice' : S.tab)));
  const m = $('#main');
  if (S.tab === 'reader' && S.chapterId != null) return renderReader(m);
  if (S.tab === 'selfhyp') return renderSelf();
  if (S.tab === 'home') return renderHome(m);
  if (S.tab === 'courses') return renderCourses(m);
  if (S.tab === 'practice') return renderPractice(m);
  if (S.tab === 'music') return renderMusic(m);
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
      <div class="hero-emblem" aria-hidden="true"></div>
      <div class="hero-kicker">我親身讀完，親身帶你練</div>
      <h1>Win 神・催眠術</h1>
      <p>我將全書 36 章、36 張技術卡、25 套親身引導（逐套讀畀你聽）、自我催眠同 12 首場景催眠音樂，一次過整理好陪住你。</p>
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
      <div class="card entry" id="eCourse"><div class="ico">課</div><h3>陪你逐章讀</h3><p>36 章由基礎到實作，每章配一張技術卡，我逐段粵語讀畀你聽。</p></div>
      <div class="card entry" id="ePractice"><div class="ico">行</div><h3>帶你親身練</h3><p>25 套粵語引導，我逐套讀畀你聽，連呼吸節拍、計時同場景配樂。</p></div>
      <div class="card entry" id="eSelf"><div class="ico">我</div><h3>自我催眠</h3><p>4 段粵語引導：入門、安睡、自信、減壓，每段配步驟。</p></div>
      <div class="card entry" id="eMusic"><div class="ico">音</div><h3>催眠音樂</h3><p>12 首場景配樂：深層催眠、薩滿鼓、禪修、安睡雨聲、落地覺察、高頻療癒。</p></div>
      <div class="card entry" id="eSearch"><div class="ico">尋</div><h3>幫你喺書入面搵</h3><p>講個關鍵字，我即刻搵出相關段落讀畀你聽。</p></div>
      <div class="card entry" id="eBookmark"><div class="ico">記</div><h3>我替你記低</h3><p>你鍾意嘅段落同體會，我幫你收好。</p></div>
      <a class="card entry" id="eManual" href="manual/" style="text-decoration:none;color:inherit"><div class="ico">冊</div><h3>手冊</h3><p>黑金手冊版：36 章全文、側欄目錄、字數時長同逐章播音。</p></a>
    </div>
    <div class="card">
      <div class="row"><div><div style="font-size:14px;color:var(--gold2)">我陪你行到咗邊</div><div style="font-size:12px;color:var(--muted)">已讀完 ${done} / ${d.chapters.length} 章</div></div><b style="color:var(--green);font-size:22px">${pct}%</b></div>
      <div class="progress-track"><i style="width:${pct}%"></i></div>
    </div>`;
  $('#startBtn').onclick = () => playChapter(last.id, 0);
  $('#resumeBtn').onclick = () => playChapter(last.id, 0);
  $('#eCourse').onclick = () => { S.tab = 'courses'; render(); };
  $('#ePractice').onclick = () => { S.tab = 'practice'; render(); };
  $('#eSelf').onclick = () => { S.selfId = S.selfs[0]?.id || null; S.tab = 'selfhyp'; render(); };
  $('#eMusic').onclick = () => { S.tab = 'music'; render(); };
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
  const card = curCard();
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
    ${card ? `<div class="card techcard" id="techCard">
      <button class="row tc-head" id="tcToggle" style="width:100%;text-align:left"><div style="flex:1"><div style="font-size:11px;color:var(--green)">本章技術卡</div><div style="font-size:15px;font-weight:700;color:var(--gold2)">${esc(card.principle)}</div></div><span style="color:var(--gold2);flex:none;margin-left:8px">${S.cardOpen?'收起':'展開'}</span></button>
      ${S.cardOpen ? `<div class="tc-body">
        <div class="tc-label">步驟</div><ol class="steps">${card.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
        <div class="tc-label">示範句子</div>${card.scripts.map(s=>`<div class="script">「${esc(s)}」</div>`).join('')}
        <div class="tc-label">練習</div><div class="tc-p">${esc(card.exercise)}</div>
        <div class="tc-label">要小心</div><ul class="steps">${card.pitfalls.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>
      </div>` : ''}
    </div>` : ''}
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
  $('#tcToggle').onclick = () => { S.cardOpen = !S.cardOpen; renderReader(m); };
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

function renderPractice(m = $('#main')) {
  const list = S.practices;
  const cur = list.find(p => p.id === S.practiceSel) || list[0];
  if (!cur) { m.innerHTML = '<div class="card">讀唔到引導資料</div>'; return; }
  const ch = S.data.chapters[cur.chapter] || S.data.chapters[0];
  m.innerHTML = `
    <div class="section-title"><h2>我帶你親身練</h2><small>${list.length} 套引導 · 跟足原書 · 二十五套短引導＋三套十分鐘以上長引導</small></div>
    <div class="chips">${list.map(p => `<button class="chip ${p.id===cur.id?'active':''}" data-p="${p.id}">${esc(p.title)}</button>`).join('')}</div>
    <div class="card practice-card">
      <h3>${esc(cur.title)}</h3><p class="desc">${esc(cur.desc)}</p>
      <ol class="steps">${cur.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
      ${cur.script ? `<details style="margin-top:10px"><summary style="cursor:pointer;color:var(--gold2);font-size:13px">睇埋完整引導文字（跟住書中節奏，停頓位以……表示）</summary><p style="font-size:13px;line-height:1.9;color:var(--text);margin:10px 0 0;white-space:pre-line">${esc(cur.script)}</p></details>` : ''}
      <div class="breath-wrap">
        <div class="breath-orb" id="breathOrb">${S.breathOn?'呼吸':'吸氣'}</div>
        <div style="flex:1">
          <div style="font-size:11px;color:var(--green)">我陪你跟呢個節拍：吸 ${cur.breath[0]} · 停 ${cur.breath[1]} · 呼 ${cur.breath[2]} 秒（我會用柔和聲音講：吸氣／屏息／呼氣）</div>
          <div class="timer" id="timerTxt">${fmt(S.timerSec)}</div>
          <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
            <button class="btn btn-gold btn-sm" id="timerBtn">${S.timerRun?'我停一停':'陪我開始'}</button>
            <button class="btn btn-ghost btn-sm" id="breathBtn">${S.breathOn?'停呼吸節拍':'開呼吸節拍（語音）'}</button>
            <button class="btn btn-ghost btn-sm" id="resetBtn">重新開始</button>
          </div>
        </div>
      </div>
      <div class="row" style="margin-top:12px">
        <button class="btn btn-gold" id="guidePlay">${S.guideId===cur.id && !A.paused ? '❚❚ 我停一停' : '▶ 我讀呢套引導畀你聽（' + fmt(cur.duration || cur.dur) + '）'}</button>
        <button class="btn btn-ghost btn-sm" id="listenBtn">讀呢章書：${esc(ch.title)}（${fmt(ch.duration)}）</button>
      </div>
      <div class="note" style="margin-top:10px">我讀嘅時候，你隨時可以睜眼、隨時可以停。做完深呼吸一下，感受身體有咩唔同。</div>
      ${musicCueHtml(cur.music)}
      <div style="margin-top:14px">
        <div style="font-size:13px;color:var(--gold2)">我替你記低今次嘅感受</div>
        <textarea id="pNote" placeholder="練完之後，身體有乜唔同？我幫你存低……">${esc(S.notes['p_'+cur.id]||'')}</textarea>
        <button class="btn btn-ghost btn-sm" id="savePNote" style="margin-top:8px">替我存好</button>
      </div>
    </div>
    <div class="row" style="margin-top:16px"><button class="btn btn-ghost btn-sm" id="toSelf">我帶你去自我催眠 →</button></div>`;
  m.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { stopPractice(); S.practiceSel = b.dataset.p; renderPractice(m); });
  $('#guidePlay').onclick = () => { if (S.guideId===cur.id && !A.paused) { pauseAudio(); renderPractice(m); } else playGuide(cur.id); };
  $('#listenBtn').onclick = () => playChapter(cur.chapter, 0);
  bindMusicCue(m, cur.music, () => renderPractice(m));
  $('#timerBtn').onclick = () => {
    if (!S.timerRun && S.timerSec === 0) S.timerSec = cur.dur;
    S.timerRun = !S.timerRun;
    $('#timerBtn').textContent = S.timerRun ? '我停一停' : '陪我開始';
    if (S.timerRun) tickTimer();
  };
  $('#resetBtn').onclick = () => { stopPractice(); renderPractice(m); };
  $('#breathBtn').onclick = () => toggleBreath(cur.breath);
  $('#savePNote').onclick = () => { S.notes['p_'+cur.id] = $('#pNote').value; LSset('hyp_notes', JSON.stringify(S.notes)); $('#savePNote').textContent = '存好啦'; setTimeout(()=>$('#savePNote').textContent='替我存好',1200); };
  $('#toSelf').onclick = () => { S.selfId = S.selfs[0]?.id || null; S.tab = 'selfhyp'; render(); };
}
function tickTimer() {
  if (!S.timerRun) return;
  const t = $('#timerTxt'); if (!t) return;
  t.textContent = fmt(S.timerSec);
  if (S.timerSec > 0) { S.timerSec--; setTimeout(() => tickTimer(), 1000); }
  else { S.timerRun = false; const b = $('#timerBtn'); if (b) b.textContent = '練完啦 · 再嚟一次'; }
}
function breathKey(pat) { return pat.join(''); }
function stopBreath() {
  S.breathOn = false;
  if (breathRaf) { cancelAnimationFrame(breathRaf); breathRaf = 0; }
  try { BREATH.pause(); BREATH.currentTime = 0; } catch {}
  const b = $('#breathBtn'); if (b) b.textContent = '開呼吸節拍（語音）';
  const orb = $('#breathOrb'); if (orb) { orb.textContent = '吸氣'; orb.style.transform = 'scale(1)'; }
}
function toggleBreath(pat) {
  if (S.breathOn) { stopBreath(); return; }
  if (!A.paused) pauseAudio();          // 同一時間只出一把聲
  S.breathOn = true; S.breathPhase = 0;
  S.breathStart = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  BREATH.pause();
  BREATH.src = 'audio/breath_' + breathKey(pat) + '.mp3';
  BREATH.currentTime = 0; BREATH.loop = true;
  BREATH.play().catch(e => console.warn('呼吸語音播唔到', e));
  const b = $('#breathBtn'); if (b) b.textContent = '停呼吸節拍';
  tickBreath(pat);
}
function tickBreath(pat) {
  if (!S.breathOn) return;
  const orb = $('#breathOrb'); if (!orb) return;
  const names = ['吸氣', '屏息', '呼氣'];
  const total = pat[0] + pat[1] + pat[2];
  const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  let t = ((now - (S.breathStart || now)) / 1000) % total;
  let i = 0; if (t >= pat[0] + pat[1]) i = 2; else if (t >= pat[0]) i = 1;
  const end = i === 0 ? pat[0] : (i === 1 ? pat[0] + pat[1] : total);
  const left = Math.max(1, Math.ceil(end - t));
  orb.textContent = names[i] + ' ' + left;
  orb.style.transform = i === 0 ? 'scale(1.22)' : (i === 2 ? 'scale(.86)' : 'scale(1.05)');
  S.breathPhase = i;
  breathRaf = requestAnimationFrame(() => tickBreath(pat));
}
function stopPractice() { S.timerRun = false; S.timerSec = 0; stopBreath(); }

function renderSelf() {
  const m = $('#main');
  const cur = S.selfs.find(s => s.id === S.selfId) || S.selfs[0];
  if (!cur) { m.innerHTML = '<div class="card">讀唔到自我催眠資料</div>'; return; }
  m.innerHTML = `
    <div class="section-title"><h2>自我催眠</h2><small>${S.selfs.length} 段粵語引導 · 一步一步跟住做</small></div>
    <div class="chips">${S.selfs.map(s => `<button class="chip ${s.id===cur.id?'active':''}" data-s="${s.id}">${esc(s.title)}</button>`).join('')}</div>
    <div class="card practice-card">
      <div style="font-size:11px;color:var(--green)">${esc(cur.subtitle)}</div>
      <h3>${esc(cur.title)}</h3>
      <ol class="steps">${cur.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
      <div class="row">
        <button class="btn btn-gold" id="selfPlay">${S.selfId===cur.id && !A.paused ? '❚❚ 我停一停' : '▶ 我讀畀你聽（' + fmt(cur.duration) + '）'}</button>
        <button class="btn btn-ghost btn-sm" id="selfBack">← 返去實踐引導</button>
      </div>
      ${musicCueHtml(cur.music)}
      <details style="margin-top:14px"><summary style="cursor:pointer;color:var(--gold2);font-size:13px">睇埋完整引導文字</summary><p style="font-size:13px;line-height:1.9;color:var(--text);margin:10px 0 0">${esc(cur.script)}</p></details>
    </div>
    <div class="note">提示：你隨時可以睜眼、隨時可以停。自我催眠係練習同放鬆，唔取代專業治療；如你有任何身體或情緒不適，請先諮詢專業人士。</div>`;
  m.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { S.selfId = b.dataset.s; renderSelf(); });
  $('#selfPlay').onclick = () => { if (S.selfId===cur.id && !A.paused) pauseAudio(); else playSelf(cur.id); };
  $('#selfBack').onclick = () => { S.tab = 'practice'; S.selfId = null; render(); };
  bindMusicCue(m, cur.music, renderSelf);
}

function musicCueHtml(trackId) {
  const mt = S.music.find(x => x.id === trackId);
  if (!mt) return '';
  const playing = S.musicOn && S.musicId === mt.id;
  return `<div class="music-cue"><span>配樂建議：<b>${esc(mt.title)}</b>（${esc(mt.cat)}）</span><button class="btn btn-ghost btn-sm" id="cueMusicBtn">${playing ? '❚❚ 停配樂' : '▶ 配樂陪住'}</button></div>`;
}
function bindMusicCue(root, trackId, rerender) {
  const mt = S.music.find(x => x.id === trackId);
  const btn = root.querySelector('#cueMusicBtn');
  if (!mt || !btn) return;
  btn.onclick = () => {
    if (S.musicOn && S.musicId === mt.id) stopMusic();
    else { S.musicId = mt.id; LSset('hyp_music', S.musicId); startMusic(); }
    rerender();
  };
}

function renderMusic(m) {
  const cur = S.music.find(x => x.id === S.musicId) || S.music[0];
  if (!cur) { m.innerHTML = '<div class="card">讀唔到音樂資料</div>'; return; }
  const cats = [...new Set(S.music.map(t => t.cat))];
  const catNote = { '深層催眠':'低頻 drone，帶意識慢慢沉落去', '薩滿旅程':'鼓聲引路，向內探索', '禪修靜心':'空靈靜坐，覺察當下', '安睡助眠':'雨聲與催眠音景，陪住入睡', '落地覺察':'自然聲場，感官復位', '自我催眠':'極簡氛圍，建立自信與動力', '高頻療癒':'963Hz 高頻療癒，回到內在平靜' };
  m.innerHTML = `
    <div class="section-title"><h2>催眠音樂</h2><small>${S.music.length} 首 · 按場景分類 · 固定音量</small></div>
    <div class="card music-now">
      <div style="font-size:11px;color:var(--green)">${S.musicOn ? '我正在播' : '撳一下即刻播'}</div>
      <div style="font-size:11px;color:var(--gold2);letter-spacing:.06em;margin-top:2px">${esc(cur.cat)} · ${esc(cur.scene || '')}</div>
      <h3>${esc(cur.title)}</h3>
      <p>${esc(cur.subtitle)}</p>
      <div class="row" style="margin-top:10px">
        <button class="btn btn-gold" id="musicToggle">${S.musicOn ? '❚❚ 停一停' : '▶ 播放音樂'}</button>
        <input type="range" id="musicVol" min="0" max="100" value="72" style="flex:1;min-width:120px;accent-color:var(--gold)">
      </div>
    </div>
    ${cats.map(cat => `
      <div class="section-title" style="margin-top:18px"><h2 style="font-size:17px">${esc(cat)}</h2><small>${esc(catNote[cat] || '')}</small></div>
      <div class="grid">
        ${S.music.filter(t => t.cat === cat).map(t => `<div class="card entry ${t.id===cur.id?'music-active':''}" data-m="${t.id}">
          <div class="ico">音</div><h3>${esc(t.title)}</h3><p>${esc(t.scene || t.subtitle)} · ${fmt(t.dur)}</p></div>`).join('')}
      </div>`).join('')}
    <div class="note">音樂音量固定 0.72，唔會因為播語音而自動變細；你想靜就可以撳「停一停」。</div>`;
  m.querySelectorAll('[data-m]').forEach(el => el.onclick = () => { S.musicId = el.dataset.m; LSset('hyp_music', S.musicId); if (S.musicOn) startMusic(); renderMusic(m); });
  $('#musicToggle').onclick = () => { if (S.musicOn) stopMusic(); else startMusic(); renderMusic(m); };
  $('#musicVol').oninput = e => { BGM.volume = (+e.target.value) / 100; };
}
function startMusic() {
  let t = S.music.find(x => x.id === S.musicId);
  if (!t) { t = S.music[0]; if (!t) return; S.musicId = t.id; }
  BGM.src = t.file; BGM.volume = 0.72; BGM.loop = true;
  if ('mediaSession' in navigator && A.paused) {
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: t.title, artist: 'Win 神・催眠術・場景音樂', album: 'Win 神・催眠術',
        artwork: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }],
      });
      navigator.mediaSession.playbackState = 'playing';
    } catch {}
  }
  BGM.play().catch(e => console.warn('音樂播唔到', e));
  S.musicOn = true;
}
function stopMusic() { BGM.pause(); S.musicOn = false; }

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
  const cached = S.preloaded, total = S.preloadTotal || allAudioList().length;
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
      <div style="font-weight:700;color:var(--gold2)">離線預載我嘅播音（全部音檔）</div>
      <p style="font-size:12px;color:var(--muted)">第一次開 App，我會自動將全部 <b>${total}</b> 個音檔——36 章書本播音、25 套引導、4 段自我催眠、3 條呼吸語音、12 首催眠音樂——收好喺手機離線快取（約 190MB，建議連 Wi-Fi）。之後飛航模式都聽到；裝成應用程式後，手機熄屏都繼續播。</p>
      <div class="progress-track"><i style="width:${Math.round(cached / Math.max(total,1) * 100)}%"></i></div>
      <div id="preloadTxt" style="font-size:12px;color:var(--green);margin:6px 0 10px">已收好 ${cached} / ${total} 個音檔${cached>=total?'（全部就緒，可以飛航模式聽）':''}</div>
      <button class="btn btn-gold btn-sm" id="preloadBtn">即刻預載全部音檔</button>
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

function allAudioList() {
  const urls = [];
  if (S.data) for (const c of S.data.chapters) if (c.audio) urls.push(c.audio);
  for (const p of S.practices) if (p.audio) urls.push(p.audio);
  for (const x of S.selfs) urls.push('audio/self_' + x.id + '.mp3');
  for (const m of S.music) if (m.file) urls.push(m.file);
  for (const b of ['audio/breath_446.mp3', 'audio/breath_478.mp3', 'audio/breath_468.mp3']) urls.push(b);
  return [...new Set(urls)];
}
async function ensureSWReady() {
  if (!('serviceWorker' in navigator)) return false;
  try {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise(res => {
        const done = () => res();
        navigator.serviceWorker.addEventListener('controllerchange', done, { once: true });
        setTimeout(done, 2500);
      });
    }
    return !!navigator.serviceWorker.controller;
  } catch { return false; }
}
async function startPreload(force = false) {
  if (S._preloading) return;
  const list = allAudioList(); if (!list.length) return;
  S.preloadTotal = list.length;
  S._preloading = true;
  const abs = u => new URL(u, location.href).href;
  const refresh = () => {
    S.preloaded = done; LSset('hyp_preloaded', done);
    const el = document.querySelector('#main .progress-track i'); if (el) el.style.width = Math.round(done / list.length * 100) + '%';
    const tx = document.querySelector('#preloadTxt'); if (tx) tx.textContent = '已收好 ' + done + ' / ' + list.length + ' 個音檔' + (done >= list.length ? '（全部就緒，可以飛航模式聽）' : '…');
  };
  let done = 0, i = 0;
  try { await ensureSWReady(); } catch {}
  try { for (const u of list) { if (await caches.match(abs(u))) done++; } } catch {}
  refresh();
  if (done >= list.length && !force) { S._preloading = false; return; }
  const worker = async () => {
    while (i < list.length) {
      const u = list[i++];
      try {
        const hit = await caches.match(abs(u));
        if (hit) continue;
        const r = await fetch(u);
        if (r.ok) { await r.blob(); done++; refresh(); }
      } catch {}
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  refresh(); S._preloading = false;
}

boot();
})();
