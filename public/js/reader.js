// 고전서재 리더
// 보기 방식: page(한 쪽 넘김) · spread(펼침 두 쪽) · scroll(스크롤) · vertical(세로쓰기)
// 진도·설정·즐겨찾기는 브라우저 localStorage에 저장합니다.
(() => {
    const B = window.BOOK;
    const $ = (s, el = document) => el.querySelector(s);
    const $$ = (s, el = document) => [...el.querySelectorAll(s)];
    const body = document.body;
    const app = $('.r-app');
    const viewport = $('[data-viewport]');
    const content = $('[data-content]');
    const slider = $('[data-slider]');

    // ---------- 설정 ----------
    const SIZES = [14, 15, 16, 17, 18, 19, 20, 22, 24, 26, 28, 32];
    const LEADINGS = [1.45, 1.6, 1.75, 1.85, 2.0, 2.2, 2.4];
    const MARGINS = [12, 24, 40, 56, 80, 110];
    const DEFAULTS = {
        mode: innerWidth >= 1000 ? 'spread' : 'page', theme: 'paper', font: 'serif',
        size: 5, leading: 3, margin: 3, justify: true, indent: false, animate: true,
    };
    const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
    const S = { ...DEFAULTS, ...load('readerSettings', {}) };
    const saveSettings = () => localStorage.setItem('readerSettings', JSON.stringify(S));

    // ---------- 상태 ----------
    const chapters = B.chapters;
    const totalChars = chapters.reduce((a, c) => a + c.chars, 0) || 1;
    const charsBefore = chapters.map((_, i) => chapters.slice(0, i).reduce((a, c) => a + c.chars, 0));
    const cache = new Map();
    let ch = 0, page = 0, pages = 1, step = 1, busy = false, ready = false;
    const params = new URLSearchParams(location.search);
    const searchTerm = params.get('q');

    const effMode = () => (S.mode === 'spread' && viewport.parentElement.clientWidth < 900 ? 'page' : S.mode);
    const isPaged = () => ['page', 'spread'].includes(effMode());

    // ---------- 스타일 적용 ----------
    function applyStyle() {
        body.className = ['reader', `mode-${effMode()}`, `theme-${S.theme}`, `font-${S.font}`,
            S.justify && 'justify', S.indent && 'indent', S.animate && 'animate'].filter(Boolean).join(' ');
        body.style.setProperty('--r-size', SIZES[S.size] + 'px');
        body.style.setProperty('--r-leading', LEADINGS[S.leading]);
        body.style.setProperty('--r-margin', MARGINS[S.margin] + 'px');
        $$('[data-setting]').forEach((g) => $$('button', g).forEach((b) => b.classList.toggle('is-on', b.dataset.value === S[g.dataset.setting])));
        $('[data-step="size"] output').textContent = SIZES[S.size];
        $('[data-step="leading"] output').textContent = LEADINGS[S.leading].toFixed(2).replace(/0$/, '');
        $('[data-step="margin"] output').textContent = S.margin + 1;
        $$('[data-toggle]').forEach((i) => { i.checked = !!S[i.dataset.toggle]; });
    }

    // ---------- 장 불러오기 ----------
    async function getChapter(i) {
        if (!cache.has(i)) cache.set(i, fetch(`${B.api}/${i}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }));
        return cache.get(i);
    }

    const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    function buildHtml(data, i) {
        const multi = chapters.length > 1;
        const head = multi
            ? `<h2 class="r-ch-title"><small>${i + 1} / ${chapters.length}</small>${esc(data.title)}</h2>`
            : `<h2 class="r-ch-title"><small>${esc(B.author)}</small>${esc(B.title)}</h2>`;
        const paras = data.paragraphs.map((p, n) => `<p data-i="${n}">${esc(p)}</p>`).join('');
        const end = i < chapters.length - 1
            ? `<div class="r-end">다음 장<br><button type="button" data-goto="${i + 1}">${esc(chapters[i + 1].title)} →</button></div>`
            : `<div class="r-end">— 끝 —<br><button type="button" data-home>책장으로 돌아가기</button></div>`;
        return head + paras + end;
    }

    function highlight(term) {
        if (!term) return null;
        const re = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
        $$('p', content).forEach((p) => {
            if (!re.test(p.textContent)) return;
            p.innerHTML = esc(p.textContent).replace(new RegExp(esc(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), (m) => `<mark>${m}</mark>`);
        });
        return $('mark', content);
    }

    // at: 'start' | 'end' | {para} | {ratio} | {el:'mark'}
    async function render(i, at = 'start') {
        if (busy) return;
        busy = true;
        try {
            if (!content.children.length) content.innerHTML = '<div class="r-loading">불러오는 중…</div>';
            const data = await getChapter(i);
            ch = i;
            content.innerHTML = buildHtml(data, i);
            const mark = at && at.el === 'mark' ? highlight(searchTerm) : null;
            layout();
            if (mark) scrollToEl(mark, false);
            else if (at === 'end') jumpEnd();
            else if (at && at.para != null) scrollToEl($(`p[data-i="${at.para}"]`, content), false);
            else if (at && at.ratio != null) setRatio(at.ratio);
            else jumpStart();
            $('[data-chapter-label]').textContent = chapters.length > 1 ? `${B.author} · ${data.title}` : B.author;
            $$('.r-toc-list li').forEach((li, n) => li.classList.toggle('is-current', n === ch));
            if (chapters.length > 1 && i + 1 < chapters.length) getChapter(i + 1); // 미리 받기
        } catch (e) {
            content.innerHTML = `<div class="r-loading">본문을 불러오지 못했어요 (${esc(String(e.message))})</div>`;
        } finally {
            busy = false;
            ready = true;
            update();
        }
    }

    // ---------- 레이아웃 ----------
    function layout() {
        applyStyle();
        content.style.transition = 'none';
        if (isPaged()) {
            const W = viewport.clientWidth;
            const n = effMode() === 'spread' ? 2 : 1;
            const gap = Math.max(40, MARGINS[S.margin] * 1.2);
            content.style.width = W + 'px';
            content.style.columnCount = n;
            content.style.columnGap = gap + 'px';
            step = W + gap;
            countPages();
        } else {
            content.style.width = content.style.columnCount = content.style.columnGap = content.style.transform = '';
            pages = 1;
            page = 0;
        }
        requestAnimationFrame(() => { content.style.transition = ''; });
    }

    // 마지막 요소가 놓인 단의 위치로 전체 쪽수를 계산
    // (글꼴이 늦게 내려와 글이 다시 흐르면 쪽수가 바뀌므로, 넘길 때마다 다시 셉니다)
    function countPages() {
        const last = content.lastElementChild;
        const rects = last ? last.getClientRects() : [];
        const x = rects.length ? rects[rects.length - 1].left - content.getBoundingClientRect().left : 0;
        pages = Math.max(1, Math.floor((x + 1) / step) + 1);
        return pages;
    }

    function go(p, animate = true) {
        page = Math.max(0, Math.min(pages - 1, p));
        if (!animate) content.style.transition = 'none';
        content.style.transform = `translateX(${-page * step}px)`;
        if (!animate) requestAnimationFrame(() => { content.style.transition = ''; });
        update();
    }

    const vMax = () => (effMode() === 'vertical' ? viewport.scrollWidth - viewport.clientWidth : viewport.scrollHeight - viewport.clientHeight);
    const vPos = () => (effMode() === 'vertical' ? Math.abs(viewport.scrollLeft) : viewport.scrollTop);
    function vSet(v, smooth = false) {
        const opt = { behavior: smooth ? 'smooth' : 'instant' };
        if (effMode() === 'vertical') viewport.scrollTo({ left: -v, ...opt });
        else viewport.scrollTo({ top: v, ...opt });
    }

    function jumpStart() { isPaged() ? go(0, false) : vSet(0); }
    function jumpEnd() { isPaged() ? go(pages - 1, false) : vSet(vMax()); }

    function ratio() {
        if (isPaged()) return pages > 1 ? page / (pages - 1) : 1;
        const m = vMax();
        return m > 0 ? vPos() / m : 1;
    }
    function setRatio(r) { isPaged() ? go(Math.round(r * (pages - 1)), false) : vSet(r * vMax()); }

    function elPage(el) {
        const r = el.getClientRects()[0] || el.getBoundingClientRect();
        return Math.floor((r.left - content.getBoundingClientRect().left + 2) / step);
    }

    function scrollToEl(el, smooth = true) {
        if (!el) return;
        const mode = effMode();
        if (isPaged()) return go(elPage(el), smooth);
        const vr = viewport.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        if (mode === 'vertical') viewport.scrollBy({ left: r.right - vr.right + 4, behavior: smooth ? 'smooth' : 'instant' });
        else viewport.scrollBy({ top: r.top - vr.top - 24, behavior: smooth ? 'smooth' : 'instant' });
    }

    // 지금 화면에서 "시작되는" 첫 문단 (앞 쪽에서 이어진 문단만 보이면 그 문단)
    function firstVisiblePara() {
        const ps = $$('p[data-i]', content);
        const mode = effMode();
        let starts, spans;
        if (isPaged()) {
            const cl = content.getBoundingClientRect().left;
            const lo = page * step - 2, hi = page * step + step - 2;
            const inPage = (r) => r.left - cl >= lo && r.left - cl < hi;
            starts = (p) => { const r = p.getClientRects()[0]; return r && inPage(r); };
            spans = (p) => [...p.getClientRects()].some(inPage);
        } else {
            const vr = viewport.getBoundingClientRect();
            if (mode === 'vertical') {
                starts = (p) => { const r = p.getBoundingClientRect(); return r.right <= vr.right + 2 && r.right > vr.left; };
                spans = (p) => { const r = p.getBoundingClientRect(); return r.left < vr.right && r.right > vr.left; };
            } else {
                starts = (p) => { const r = p.getBoundingClientRect(); return r.top >= vr.top - 2 && r.top < vr.bottom; };
                spans = (p) => { const r = p.getBoundingClientRect(); return r.bottom > vr.top && r.top < vr.bottom; };
            }
        }
        return ps.find(starts) || ps.find(spans) || null;
    }

    // ---------- 넘기기 ----------
    function next() {
        if (busy) return;
        if (isPaged()) {
            if (page < countPages() - 1) return go(page + 1);
        } else if (vMax() - vPos() > 4) {
            const amt = (effMode() === 'vertical' ? viewport.clientWidth : viewport.clientHeight) * 0.92;
            return vSet(Math.min(vMax(), vPos() + amt), true);
        }
        if (ch < chapters.length - 1) render(ch + 1, 'start');
    }
    function prev() {
        if (busy) return;
        if (isPaged()) {
            if (page > 0) return go(page - 1);
        } else if (vPos() > 4) {
            const amt = (effMode() === 'vertical' ? viewport.clientWidth : viewport.clientHeight) * 0.92;
            return vSet(Math.max(0, vPos() - amt), true);
        }
        if (ch > 0) render(ch - 1, 'end');
    }

    // ---------- 진행 표시 · 저장 ----------
    let saveTimer;
    function update() {
        if (!ready) return;
        const r = ratio();
        const pct = Math.min(1, (charsBefore[ch] + r * chapters[ch].chars) / totalChars);
        const done = ch === chapters.length - 1 && r >= 0.999;
        $('[data-pct]').textContent = Math.round((done ? 1 : pct) * 100) + '%';
        if (isPaged()) {
            slider.max = pages - 1; slider.step = 1; slider.value = page;
            $('[data-page-label]').textContent = `${page + 1} / ${pages}쪽`;
        } else {
            slider.max = 1000; slider.step = 1; slider.value = Math.round(r * 1000);
            $('[data-page-label]').textContent = chapters.length > 1 ? `${ch + 1} / ${chapters.length}장` : (effMode() === 'vertical' ? '세로쓰기' : '스크롤');
        }
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
            const p = firstVisiblePara();
            localStorage.setItem('progress:' + B.slug, JSON.stringify({
                chapter: ch, para: p ? +p.dataset.i : 0, ratio: r, percent: done ? 1 : pct,
                chapterTitle: chapters.length > 1 ? chapters[ch].title : '', updatedAt: Date.now(),
            }));
        }, 300);
    }

    slider.addEventListener('input', () => {
        if (isPaged()) go(+slider.value, false);
        else vSet((+slider.value / 1000) * vMax());
    });
    let scrollRaf;
    viewport.addEventListener('scroll', () => { cancelAnimationFrame(scrollRaf); scrollRaf = requestAnimationFrame(update); }, { passive: true });

    // ---------- 다시 배치 (크기·설정 변경) ----------
    // change: 설정을 바꾸는 함수. 바꾸기 전에 지금 보이는 문단을 기억해 두었다가 그 자리로 돌아갑니다.
    function relayout(change) {
        if (!ready) { change && change(); applyStyle(); return; }
        const anchor = firstVisiblePara();
        if (change) { change(); saveSettings(); }
        layout();
        if (anchor) scrollToEl(anchor, false); else jumpStart();
        update();
    }
    let rTimer;
    addEventListener('resize', () => { clearTimeout(rTimer); rTimer = setTimeout(() => relayout(), 150); });
    document.fonts && document.fonts.ready.then(() => relayout());
    // 한글 웹글꼴은 글자 묶음별로 나뉘어 있어서, 새 장을 펼치면 그 장의 글자 조각이 뒤늦게 내려옵니다.
    // 그때마다 쪽수를 다시 세야 마지막 쪽까지 넘길 수 있습니다(특히 휴대폰).
    let fTimer;
    document.fonts?.addEventListener?.('loadingdone', () => {
        clearTimeout(fTimer);
        fTimer = setTimeout(() => {
            if (!ready || !isPaged()) return update();
            countPages();
            if (page > pages - 1) go(pages - 1, false); else update();
        }, 120);
    });

    // ---------- 입력 ----------
    $('[data-next]').addEventListener('click', next);
    $('[data-prev]').addEventListener('click', prev);
    $('[data-mid]').addEventListener('click', toggleChrome);
    viewport.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        if (!isPaged() && effMode() === 'scroll' && !getSelection().toString()) toggleChrome();
    });
    content.addEventListener('click', (e) => {
        const g = e.target.closest('[data-goto]');
        if (g) render(+g.dataset.goto, 'start');
        if (e.target.closest('[data-home]')) location.href = '/';
    });
    function toggleChrome(force) {
        const on = typeof force === 'boolean' ? force : app.dataset.chrome !== 'on';
        app.dataset.chrome = on ? 'on' : 'off';
    }

    addEventListener('keydown', (e) => {
        if (e.target.matches('input, select, textarea')) return;
        if (e.key === 'Escape') return closePanels();
        const v = effMode() === 'vertical';
        if (isPaged() || v) {
            const fwd = v ? ['ArrowLeft', 'PageDown', ' '] : ['ArrowRight', 'PageDown', ' '];
            const back = v ? ['ArrowRight', 'PageUp'] : ['ArrowLeft', 'PageUp'];
            if (fwd.includes(e.key)) { e.preventDefault(); next(); }
            else if (back.includes(e.key)) { e.preventDefault(); prev(); }
        }
    });

    let wheelLock = 0;
    viewport.addEventListener('wheel', (e) => {
        const mode = effMode();
        if (mode === 'vertical' && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            e.preventDefault();
            viewport.scrollLeft -= e.deltaY;
        } else if (isPaged()) {
            e.preventDefault();
            const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
            if (Math.abs(d) < 20 || Date.now() < wheelLock) return;
            wheelLock = Date.now() + 450;
            d > 0 ? next() : prev();
        }
    }, { passive: false });
    $('.r-stage').addEventListener('wheel', (e) => {
        if (isPaged() && e.target.closest('.r-zone')) {
            e.preventDefault();
            viewport.dispatchEvent(new WheelEvent('wheel', e));
        }
    }, { passive: false });

    let tx = null, ty = null;
    $('.r-stage').addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
    $('.r-stage').addEventListener('touchend', (e) => {
        if (tx == null || !isPaged()) return;
        const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
        tx = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) dx < 0 ? next() : prev();
    });

    // ---------- 패널 ----------
    const scrim = $('[data-scrim]');
    function openPanel(name) {
        closePanels();
        $(`[data-panel="${name}"]`).hidden = false;
        scrim.hidden = false;
        if (name === 'toc') $('.r-toc-list .is-current')?.scrollIntoView({ block: 'center' });
    }
    function closePanels() { $$('[data-panel]').forEach((p) => { p.hidden = true; }); scrim.hidden = true; }
    $$('[data-open]').forEach((b) => b.addEventListener('click', () => {
        const panel = $(`[data-panel="${b.dataset.open}"]`);
        panel.hidden ? openPanel(b.dataset.open) : closePanels();
    }));
    scrim.addEventListener('click', closePanels);

    // 목차
    const toc = $('[data-toc]');
    toc.innerHTML = chapters.map((c, i) => `<li><button type="button" data-ch="${i}">${esc(c.title)}<small>${Math.max(1, Math.round(c.chars / 500))}분</small></button></li>`).join('');
    toc.addEventListener('click', (e) => {
        const b = e.target.closest('[data-ch]');
        if (!b) return;
        closePanels();
        render(+b.dataset.ch, 'start');
    });

    // 설정
    $$('[data-setting]').forEach((g) => g.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        relayout(() => { S[g.dataset.setting] = b.dataset.value; });
    }));
    const LIMITS = { size: SIZES.length, leading: LEADINGS.length, margin: MARGINS.length };
    $$('[data-step]').forEach((g) => g.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        const k = g.dataset.step;
        relayout(() => { S[k] = Math.max(0, Math.min(LIMITS[k] - 1, S[k] + +b.dataset.d)); });
    }));
    $$('[data-toggle]').forEach((i) => i.addEventListener('change', () => {
        relayout(() => { S[i.dataset.toggle] = i.checked; });
    }));

    // 즐겨찾기
    const favBtn = $('[data-fav]');
    const favs = () => load('favorites', []);
    const paintFav = () => favBtn.classList.toggle('is-on', favs().includes(B.slug));
    favBtn.addEventListener('click', () => {
        const f = favs();
        const i = f.indexOf(B.slug);
        i >= 0 ? f.splice(i, 1) : f.push(B.slug);
        localStorage.setItem('favorites', JSON.stringify(f));
        paintFav();
    });
    paintFav();

    // ---------- 소리내어 읽기 (Web Speech API) ----------
    const synth = window.speechSynthesis;
    const tts = { on: false, paused: false, session: 0, rate: 1 };
    const ttsBar = $('[data-tts-bar]');
    const ttsBtn = $('[data-tts-toggle]');
    const koVoice = () => synth?.getVoices().find((v) => v.lang?.toLowerCase().startsWith('ko'));

    function chunks(text) {
        const parts = text.match(/[^.!?…。]+[.!?…。]*["”’」』)]*\s*/g) || [text];
        const out = [];
        parts.forEach((s) => { while (s.length > 160) { out.push(s.slice(0, 160)); s = s.slice(160); } if (s.trim()) out.push(s); });
        return out;
    }

    function ensureVisible(p) {
        if (isPaged()) { if (elPage(p) !== page) go(elPage(p)); return; }
        const vr = viewport.getBoundingClientRect(), r = p.getBoundingClientRect();
        const out = effMode() === 'vertical' ? (r.left < vr.left || r.right > vr.right) : (r.top < vr.top || r.bottom > vr.bottom);
        if (out) scrollToEl(p);
    }

    async function speakPara(i, session) {
        if (session !== tts.session) return;
        const p = $(`p[data-i="${i}"]`, content);
        $$('.is-speaking', content).forEach((x) => x.classList.remove('is-speaking'));
        if (!p) {
            if (ch < chapters.length - 1) { await render(ch + 1, 'start'); return speakPara(0, session); }
            return stopTts();
        }
        p.classList.add('is-speaking');
        ensureVisible(p);
        const list = chunks(p.textContent);
        const say = (k) => {
            if (session !== tts.session) return;
            if (k >= list.length) return speakPara(i + 1, session);
            const u = new SpeechSynthesisUtterance(list[k]);
            u.lang = 'ko-KR';
            const v = koVoice(); if (v) u.voice = v;
            u.rate = tts.rate;
            u.onend = () => say(k + 1);
            u.onerror = (e) => { if (e.error !== 'interrupted' && e.error !== 'canceled') say(k + 1); };
            synth.speak(u);
        };
        say(0);
    }

    function startTts() {
        if (!synth) { alertNote('이 브라우저는 음성 읽기를 지원하지 않아요'); return; }
        synth.cancel();
        tts.on = true; tts.paused = false; tts.session++;
        ttsBar.hidden = false; ttsBtn.classList.add('is-on');
        $('[data-tts-play]').textContent = '❚❚';
        $('[data-tts-note]').textContent = koVoice() ? koVoice().name : '한국어 음성을 찾는 중…';
        const p = firstVisiblePara();
        speakPara(p ? +p.dataset.i : 0, tts.session);
        toggleChrome(true);
    }
    function stopTts() {
        tts.on = false; tts.session++;
        synth?.cancel();
        ttsBar.hidden = true; ttsBtn.classList.remove('is-on');
        $$('.is-speaking', content).forEach((x) => x.classList.remove('is-speaking'));
    }
    function alertNote(msg) { ttsBar.hidden = false; $('[data-tts-note]').textContent = msg; }
    ttsBtn.addEventListener('click', () => (tts.on ? stopTts() : startTts()));
    $('[data-tts-stop]').addEventListener('click', stopTts);
    $('[data-tts-play]').addEventListener('click', (e) => {
        if (!tts.on) return startTts();
        tts.paused = !tts.paused;
        tts.paused ? synth.pause() : synth.resume();
        e.currentTarget.textContent = tts.paused ? '▶' : '❚❚';
    });
    $('[data-tts-rate]').addEventListener('change', (e) => {
        tts.rate = +e.target.value;
        if (tts.on) { const p = $('.is-speaking', content); synth.cancel(); tts.session++; speakPara(p ? +p.dataset.i : 0, tts.session); }
    });
    synth?.addEventListener?.('voiceschanged', () => { if (tts.on && koVoice()) $('[data-tts-note]').textContent = koVoice().name; });
    addEventListener('beforeunload', () => synth?.cancel());

    // ---------- 시작 ----------
    applyStyle();
    const saved = load('progress:' + B.slug, null);
    if (params.has('chapter')) render(Math.min(chapters.length - 1, +params.get('chapter') || 0), searchTerm ? { el: 'mark' } : 'start');
    else if (saved && chapters[saved.chapter]) render(saved.chapter, saved.para ? { para: saved.para } : { ratio: saved.ratio || 0 });
    else render(0, 'start');
    setTimeout(() => toggleChrome(false), 2500);
})();
