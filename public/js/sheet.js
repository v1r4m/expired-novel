// 고전서재 · 시트로 읽기
// 책을 표 계산 프로그램 화면처럼 보여 줍니다. 장 = 시트, 문단 = 행(셀 너비에 맞춰 여러 줄로 나눔).
// 행 높이가 모두 같아서 화면에 보이는 행만 그립니다(아주 긴 장도 가볍게).
// 읽은 위치는 다른 리더와 같은 progress:{slug} 에 저장합니다.
(() => {
    const B = window.BOOK;
    const $ = (s, el = document) => el.querySelector(s);
    const $$ = (s, el = document) => [...el.querySelectorAll(s)];
    const app = $('[data-app]');
    const grid = $('[data-grid]');
    const colhead = $('[data-colhead]');
    const frozen = $('[data-frozen]');
    const body = $('[data-body]');
    const win = $('[data-win]');
    const fbar = $('[data-fbar]');
    const namebox = $('[data-namebox]');
    const findInput = $('[data-find]');
    const bossSheet = $('[data-boss-sheet]');

    // ---------- 설정 ----------
    const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
    const S = { size: 11, zoom: innerWidth < 760 ? 90 : 100, font: 'gothic', bold: false, dialog: true, zebra: false, grid: true, ...load('sheetSettings', {}) };
    const saveSettings = () => localStorage.setItem('sheetSettings', JSON.stringify(S));

    // ---------- 책 ----------
    const chapters = B.chapters;
    const multi = chapters.length > 1;
    const totalChars = chapters.reduce((a, c) => a + c.chars, 0) || 1;
    const charsBefore = chapters.map((_, i) => chapters.slice(0, i).reduce((a, c) => a + c.chars, 0));
    const cache = new Map();
    const getChapter = (i) => {
        if (!cache.has(i)) cache.set(i, fetch(`${B.api}/${i}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }));
        return cache.get(i);
    };
    const bare = (i) => /^[\s\dⅠ-Ⅻ一二三四五六七八九十上中下.·-]*$/.test(chapters[i].title || '');
    const tabName = (i) => (multi ? (bare(i) ? `${i + 1}장` : chapters[i].title) : '본문');
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const fmt = (n) => n.toLocaleString('ko-KR');
    const isDialog = (t) => /^\s*[“"「『‘'〈《(]/.test(t);
    const colLetter = (n) => { let s = ''; n++; while (n) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };

    // ---------- 상태 ----------
    let ch = 0;
    let paras = [];          // 지금 장의 문단
    let cum = [];            // 문단 끝까지의 누계(장 안)
    let rows = [];           // 표의 행 {k, p, off, text}
    let firstRowOfPara = []; // 문단 → 첫 행
    let sel = { r: 0, c: 'C' };
    let dim = {};
    let boss = false;
    let find = { q: '', hits: [], at: -1 };
    let built = false;

    // ---------- 크기 계산 ----------
    function measureSizes() {
        const z = S.zoom / 100;
        const fs = +(S.size * 1.333 * z).toFixed(2);
        const row = Math.round(fs * 1.5 + 5 * z);
        const rh = Math.round(42 * z), a = Math.round(52 * z), b = Math.round(54 * z), k = Math.round(60 * z), l = Math.round(66 * z);
        const avail = grid.clientWidth - rh - a - b - k - l - 24;
        const cw = Math.round(Math.max(fs * 2.4, Math.min(fs * 5.4, avail / 8)));
        dim = { z, fs, row, rh, a, b, k, l, cw, total: rh + a + b + k + l + cw * 11 };
        const st = grid.style;
        st.setProperty('--z', z); st.setProperty('--fs', fs + 'px'); st.setProperty('--row', row + 'px');
        ['rh', 'a', 'b', 'k', 'l', 'cw'].forEach((key) => st.setProperty('--' + key, dim[key] + 'px'));
        st.setProperty('--total', dim.total + 'px');
    }

    // ---------- 줄 나누기 (셀 너비에 맞춤) ----------
    const canvas = document.createElement('canvas').getContext('2d');
    let widthCache = new Map();
    function wrapper() {
        const family = getComputedStyle(app).getPropertyValue('--cellfont') || 'sans-serif';
        canvas.font = `${S.bold ? 600 : 400} ${dim.fs}px ${family}`;
        widthCache = new Map();
        const max = dim.cw * 8 - 8 * dim.z - 6;
        const w = (s) => { let v = widthCache.get(s); if (v === undefined) { v = canvas.measureText(s).width; widthCache.set(s, v); } return v; };
        return (text) => {
            const out = [];
            let line = '', lw = 0, off = 0, lineOff = 0;
            for (const tok of text.split(/(\s+)/)) {
                if (!tok) continue;
                const tw = w(tok);
                if (lw + tw <= max || (!line && /\s/.test(tok))) { line += tok; lw += tw; off += tok.length; continue; }
                if (/^\s+$/.test(tok)) { out.push({ text: line, off: lineOff }); off += tok.length; line = ''; lw = 0; lineOff = off; continue; }
                if (line) { out.push({ text: line, off: lineOff }); line = ''; lw = 0; lineOff = off; }
                if (tw <= max) { line = tok; lw = tw; off += tok.length; continue; }
                for (const chr of tok) {
                    const cw = w(chr);
                    if (lw + cw > max && line) { out.push({ text: line, off: lineOff }); line = ''; lw = 0; lineOff = off; }
                    line += chr; lw += cw; off += chr.length;
                }
            }
            if (line || !out.length) out.push({ text: line, off: lineOff });
            return out;
        };
    }

    function buildRows() {
        const wrap = wrapper();
        rows = [];
        firstRowOfPara = [];
        rows.push({ k: 'title', p: -1, text: multi ? (bare(ch) ? `${ch + 1}장` : `${ch + 1}장 · ${chapters[ch].title}`) : `${B.title} — ${B.author || '작자 미상'}` });
        paras.forEach((t, i) => {
            firstRowOfPara[i] = rows.length;
            wrap(t).forEach((ln, j) => rows.push({ k: 'text', p: i, j, off: ln.off, text: ln.text }));
        });
        rows.push({ k: 'blank', p: -1, text: '' });
        if (ch < chapters.length - 1) rows.push({ k: 'link', p: -1, text: `▶ 다음 시트로: ${tabName(ch + 1)}`, go: ch + 1 });
        else rows.push({ k: 'end', p: -1, text: `— 끝 —  『${B.title}』 끝까지 읽었습니다.` });
        if (ch > 0) rows.push({ k: 'link', p: -1, text: `◀ 이전 시트: ${tabName(ch - 1)}`, go: ch - 1 });
        for (let i = 0; i < 40; i++) rows.push({ k: 'blank', p: -1, text: '' });
        body.style.height = rows.length * dim.row + 'px';
        built = true;
    }

    // ---------- 그리기 ----------
    const CELL_COLS = ['A', 'B', 'C', 'K', 'L'];
    function renderColhead() {
        const letters = boss ? ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'] : null;
        if (boss) {
            colhead.className = 'x-colhead x-boss-r x-r';
            colhead.innerHTML = `<div class="rh corner"></div>${letters.map((l) => `<div>${l}</div>`).join('')}<div class="rest">${['J', 'K', 'L', 'M', 'N', 'O'].map((l) => `<span>${l}</span>`).join('')}</div>`;
            return;
        }
        colhead.className = 'x-colhead x-r';
        const on = (c) => (sel.c === c ? ' is-sel-col' : '');
        colhead.innerHTML = `<div class="rh corner"></div><div class="${on('A')}">A</div><div class="${on('B')}">B</div>
            <div class="rest-in${on('C')}" style="display:flex;padding:0">${['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'].map((l) => `<span style="width:var(--cw);flex:none;border-right:1px solid #dcdcdc;text-align:center" class="${l === 'C' && sel.c === 'C' ? 'is-sel-col' : ''}">${l}</span>`).join('')}</div>
            <div class="${on('K')}">K</div><div class="${on('L')}">L</div>
            <div class="rest">${Array.from({ length: 14 }, (_, i) => `<span>${colLetter(12 + i)}</span>`).join('')}</div>`;
    }

    function renderFrozen() {
        frozen.innerHTML = `<div class="x-r"><div class="rh">1</div><div class="ctr">번호</div><div class="ctr">구분</div><div class="t"><span>내용</span></div><div class="ctr">글자수</div><div class="ctr">진행률</div><div class="rest"></div></div>`;
    }

    function markText(text) {
        const html = esc(text);
        if (!find.q) return html;
        const q = esc(find.q);
        return html.split(q).join(`<mark>${q}</mark>`);
    }

    let lastRange = '';
    function renderWindow(force = false) {
        if (!built || boss) return;
        const top = Math.max(0, grid.scrollTop);
        const vis = Math.ceil(grid.clientHeight / dim.row) + 2;
        const start = Math.max(0, Math.floor(top / dim.row) - 12);
        const end = Math.min(rows.length, start + vis + 24);
        const key = `${start}:${end}`;
        if (!force && key === lastRange) return;
        lastRange = key;
        win.style.top = start * dim.row + 'px';
        const selRow = rows[sel.r];
        const selPara = selRow && selRow.p >= 0 && sel.c !== 'rest' ? selRow.p : -1;
        let html = '';
        for (let r = start; r < end; r++) {
            const row = rows[r];
            const first = row.k === 'text' && row.j === 0;
            const cls = ['x-r', row.k, row.p >= 0 && row.p % 2 ? 'odd' : '', row.k === 'text' && isDialog(paras[row.p]) ? 'dlg' : '',
                r === sel.r ? 'sel-row' : '', selPara >= 0 && row.p === selPara ? 'para-sel' : ''].filter(Boolean).join(' ');
            const s = (c) => (r === sel.r && sel.c === c ? ' is-sel' : '');
            let A = '', Bc = '', K = '', L = '';
            if (first) {
                A = row.p + 1;
                Bc = isDialog(paras[row.p]) ? '<span class="kind-d">대사</span>' : '서술';
                K = fmt(paras[row.p].length);
                L = pctAt(row.p).toFixed(1) + '%';
            } else if (row.k === 'title') {
                Bc = '제목';
            }
            html += `<div class="${cls}" data-r="${r}"><div class="rh">${r + 2}</div>`
                + `<div class="n${s('A')}" data-c="A">${A}</div><div class="ctr${s('B')}" data-c="B">${Bc}</div>`
                + `<div class="t${s('C')}" data-c="C"><span>${row.k === 'text' ? markText(row.text) : esc(row.text)}</span></div>`
                + `<div class="n${s('K')}" data-c="K">${K}</div><div class="n${s('L')}" data-c="L">${L}</div><div class="rest" data-c="rest"></div></div>`;
        }
        win.innerHTML = html;
    }

    // 문단 끝까지 읽었을 때 책 전체에서의 진행률(%)
    function pctAt(p) {
        const total = cum[cum.length - 1] || 1;
        return Math.min(100, ((charsBefore[ch] + (cum[p] / total) * chapters[ch].chars) / totalChars) * 100);
    }

    // ---------- 선택 · 수식 입력줄 ----------
    function cellRef(r, c) { return `${c === 'rest' ? 'M' : c}${r + 2}`; }

    function select(r, c = sel.c, { scroll = true } = {}) {
        r = Math.max(0, Math.min(rows.length - 1, r));
        sel = { r, c };
        const row = rows[r];
        namebox.value = cellRef(r, c);
        let f = '';
        if (row.k === 'text') {
            const p = row.p;
            if (c === 'C') f = paras[p];
            else if (c === 'A') f = row.j === 0 ? String(p + 1) : '';
            else if (c === 'B') f = row.j === 0 ? (isDialog(paras[p]) ? '대사' : '서술') : '';
            else if (c === 'K') f = row.j === 0 ? `=LEN(C${r + 2})` : '';
            else if (c === 'L') f = row.j === 0 ? `=SUM($K$3:K${r + 2})/전체글자수` : '';
            $('[data-status-mid]').textContent = `문단 ${p + 1} / ${paras.length}    개수: 1    글자 수: ${fmt(paras[p].length)}    누계: ${pctAt(p).toFixed(1)}%`;
        } else {
            f = c === 'C' ? row.text : (row.k === 'title' && c === 'B' ? '제목' : '');
            $('[data-status-mid]').textContent = '';
        }
        fbar.textContent = f;
        renderColhead();
        if (scroll) ensureVisible(r);
        renderWindow(true);
    }

    function ensureVisible(r) {
        const headH = dim.row * 2;
        const y = r * dim.row;
        const viewTop = grid.scrollTop, viewH = grid.clientHeight - headH;
        if (y < viewTop) grid.scrollTop = y;
        else if (y + dim.row > viewTop + viewH) grid.scrollTop = y + dim.row - viewH;
    }

    win.addEventListener('click', (e) => {
        const rowEl = e.target.closest('[data-r]');
        if (!rowEl) return;
        const r = +rowEl.dataset.r;
        const cell = e.target.closest('[data-c]');
        const row = rows[r];
        if (row.k === 'link' && cell?.dataset.c === 'C' && e.target.closest('span')) { openSheet(row.go); return; }
        select(r, cell ? cell.dataset.c : 'C', { scroll: false });
        grid.focus({ preventScroll: true });
    });
    win.addEventListener('dblclick', (e) => {
        if (e.target.closest('[data-c="C"]')) $('.x-formula').classList.add('is-open');
    });
    $('[data-fexpand]').addEventListener('click', () => $('.x-formula').classList.toggle('is-open'));

    // ---------- 스크롤 · 진도 ----------
    let raf, saveTimer;
    grid.addEventListener('scroll', () => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => { renderWindow(); queueSave(); });
    }, { passive: true });

    function topPara() {
        let r = Math.floor(grid.scrollTop / dim.row);
        while (r < rows.length && rows[r].p < 0) r++;
        if (r >= rows.length) return paras.length - 1;
        return rows[r].p;
    }
    function atEnd() {
        const lastText = firstRowOfPara.length ? firstRowOfPara[paras.length - 1] : 0;
        return (grid.scrollTop + grid.clientHeight - dim.row * 2) / dim.row >= lastText + 1;
    }

    function queueSave() {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(saveProgress, 300);
    }
    function saveProgress() {
        if (!paras.length) return;
        const p = Math.max(0, topPara());
        const total = cum[cum.length - 1] || 1;
        const before = p > 0 ? cum[p - 1] : 0;
        const done = ch === chapters.length - 1 && atEnd();
        const pct = done ? 1 : Math.min(1, (charsBefore[ch] + (before / total) * chapters[ch].chars) / totalChars);
        localStorage.setItem('progress:' + B.slug, JSON.stringify({
            chapter: ch, para: p, ratio: before / total, percent: pct,
            chapterTitle: multi ? chapters[ch].title : '', updatedAt: Date.now(),
        }));
        $('[data-pct]').textContent = `${Math.round(pct * 100)}% 읽음`;
    }

    // ---------- 시트(장) ----------
    function renderTabs() {
        const list = $('[data-tablist]');
        list.innerHTML = chapters.map((c, i) => `<button class="${i === ch ? 'is-on' : ''}" data-sheet="${i}" title="${esc(multi ? `${i + 1}장 ${c.title}` : B.title)}">${esc(tabName(i))}</button>`).join('');
        list.querySelector('.is-on')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    }
    $('[data-tablist]').addEventListener('click', (e) => {
        const b = e.target.closest('[data-sheet]');
        if (b && !boss) openSheet(+b.dataset.sheet);
    });
    $$('[data-tab-scroll]').forEach((b) => b.addEventListener('click', () => {
        if (boss) return;
        const n = ch + +b.dataset.tabScroll;
        if (n >= 0 && n < chapters.length) openSheet(n);
    }));

    async function openSheet(i, { para = 0, keepFind = false } = {}) {
        $('[data-status-left]').textContent = '계산 중…';
        const data = await getChapter(i);
        ch = i;
        paras = data.paragraphs;
        let acc = 0;
        cum = paras.map((p) => (acc += p.length));
        buildRows();
        renderTabs();
        if (!keepFind) { find = { q: findInput.value.trim(), hits: [], at: -1 }; collectHits(); }
        const r = firstRowOfPara[Math.min(para, paras.length - 1)] ?? 0;
        grid.scrollTop = Math.max(0, (para > 0 ? r : 0) * dim.row);
        lastRange = '';
        select(para > 0 ? r : 1, 'C', { scroll: false });
        $('[data-status-left]').textContent = '준비';
        document.title = `${B.title}_원문정리.xlsx - 시트`;
        saveProgress();
    }

    // ---------- 다시 배치 (크기 · 글꼴 바뀜) ----------
    function relayout() {
        if (!built) { measureSizes(); return; }
        const anchor = topPara();
        const selPara = rows[sel.r]?.p ?? -1;
        measureSizes();
        buildRows();
        renderColhead();
        lastRange = '';
        grid.scrollTop = (firstRowOfPara[Math.max(0, anchor)] ?? 0) * dim.row;
        collectHits();
        select(selPara >= 0 ? firstRowOfPara[selPara] : sel.r, sel.c, { scroll: false });
        if (boss) renderBoss();
    }

    function applySettings() {
        app.classList.toggle('bold', S.bold);
        app.classList.toggle('dialog', S.dialog);
        app.classList.toggle('zebra', S.zebra);
        app.classList.toggle('font-noto', S.font === 'noto');
        app.classList.toggle('font-serif', S.font === 'serif');
        grid.classList.toggle('no-grid', !S.grid);
        $$('[data-toggle]').forEach((b) => b.classList.toggle('is-on', !!S[b.dataset.toggle]));
        $('[data-set="font"]').value = S.font;
        $('[data-set="size"]').value = String(S.size);
        $('[data-zoom]').value = S.zoom;
        $('[data-zoom-label]').textContent = S.zoom + '%';
    }
    const SIZES = [9, 10, 11, 12, 14, 16, 18];
    function change(fn, layout = true) { fn(); saveSettings(); applySettings(); if (layout) relayout(); else renderWindow(true); }
    $('[data-set="font"]').addEventListener('change', (e) => change(() => { S.font = e.target.value; }));
    $('[data-set="size"]').addEventListener('change', (e) => change(() => { S.size = +e.target.value; }));
    $$('[data-size-step]').forEach((b) => b.addEventListener('click', () => change(() => {
        const i = SIZES.indexOf(S.size);
        S.size = SIZES[Math.max(0, Math.min(SIZES.length - 1, (i < 0 ? 2 : i) + +b.dataset.sizeStep))];
    })));
    $$('[data-toggle]').forEach((b) => b.addEventListener('click', () => change(() => { S[b.dataset.toggle] = !S[b.dataset.toggle]; }, b.dataset.toggle === 'bold')));
    $('[data-zoom]').addEventListener('input', (e) => change(() => { S.zoom = +e.target.value; }));
    $$('[data-zoom-step]').forEach((b) => b.addEventListener('click', () => change(() => { S.zoom = Math.max(60, Math.min(160, S.zoom + +b.dataset.zoomStep)); })));
    let resizeTimer;
    addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(relayout, 150); });

    $('[data-copy]').addEventListener('click', (e) => {
        const row = rows[sel.r];
        const text = row?.k === 'text' ? paras[row.p] : fbar.textContent;
        navigator.clipboard?.writeText(text).then(() => {
            $('[data-status-left]').textContent = '복사됨';
            setTimeout(() => { $('[data-status-left]').textContent = '준비'; }, 1200);
        });
    });

    // ---------- 찾기 ----------
    function collectHits() {
        find.hits = [];
        const q = find.q;
        if (q) {
            paras.forEach((t, p) => {
                let at = t.indexOf(q);
                while (at >= 0) {
                    const r0 = firstRowOfPara[p];
                    let r = r0;
                    while (rows[r + 1] && rows[r + 1].p === p && rows[r + 1].off <= at) r++;
                    find.hits.push(r);
                    at = t.indexOf(q, at + q.length);
                }
            });
        }
        updateFindCount();
    }
    function updateFindCount() {
        $('[data-find-count]').textContent = !find.q ? '' : find.hits.length ? `${find.at + 1 || '-'} / ${find.hits.length}` : '없음';
    }
    function gotoHit(dir) {
        const q = findInput.value.trim();
        if (q !== find.q) { find.q = q; find.at = -1; collectHits(); renderWindow(true); }
        if (!find.hits.length) { updateFindCount(); return; }
        if (find.at < 0) {
            const i = find.hits.findIndex((r) => r >= sel.r);
            find.at = dir > 0 ? (i < 0 ? 0 : i) : (i <= 0 ? find.hits.length - 1 : i - 1);
        } else find.at = (find.at + dir + find.hits.length) % find.hits.length;
        const r = find.hits[find.at];
        grid.scrollTop = Math.max(0, (r - 3) * dim.row);
        select(r, 'C', { scroll: false });
        updateFindCount();
    }
    findInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); gotoHit(e.shiftKey ? -1 : 1); }
        if (e.key === 'Escape') { findInput.value = ''; find = { q: '', hits: [], at: -1 }; updateFindCount(); renderWindow(true); grid.focus(); e.stopPropagation(); }
    });
    findInput.addEventListener('input', () => { if (!findInput.value) { find = { q: '', hits: [], at: -1 }; updateFindCount(); renderWindow(true); } });
    $('[data-find-next]').addEventListener('click', () => gotoHit(1));
    $('[data-find-prev]').addEventListener('click', () => gotoHit(-1));

    // ---------- 키보드 ----------
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && e.target !== findInput) { e.preventDefault(); toggleBoss(); return; }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); findInput.focus(); findInput.select(); return; }
        if (boss || e.target.closest('input, select, textarea')) return;
        if ((e.ctrlKey || e.metaKey || e.altKey) && (e.key === 'PageDown' || e.key === 'PageUp')) {
            e.preventDefault();
            const n = ch + (e.key === 'PageDown' ? 1 : -1);
            if (n >= 0 && n < chapters.length) openSheet(n);
            return;
        }
        const ci = CELL_COLS.indexOf(sel.c);
        if (e.key === 'ArrowDown' || e.key === 'Enter') { e.preventDefault(); select(sel.r + (e.shiftKey && e.key === 'Enter' ? -1 : 1)); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); select(sel.r - 1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); select(sel.r, CELL_COLS[Math.min(CELL_COLS.length - 1, ci + 1)] || 'C'); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); select(sel.r, CELL_COLS[Math.max(0, ci - 1)] || 'C'); }
        else if (e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); grid.scrollTop += grid.clientHeight - dim.row * 3; }
        else if (e.key === 'PageUp') { e.preventDefault(); grid.scrollTop -= grid.clientHeight - dim.row * 3; }
        else if (e.key === 'Home' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); grid.scrollTop = 0; select(1, 'C', { scroll: false }); }
    });

    // ---------- 숨기기 (Esc) ----------
    // 누가 지나가면 Esc 한 번에 그럴듯한 실적 표로 바꿔 줍니다.
    let seed = [...B.slug].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
    let bossRows = null;
    function makeBoss() {
        const regions = ['서울', '경기', '인천', '부산', '대구', '광주', '대전', '울산', '세종', '강원', '충북', '충남'];
        const items = ['A제품', 'B제품'];
        const people = ['김', '이', '박', '최', '정', '강', '조', '윤'];
        const out = [];
        for (const r of regions) for (const it of items) {
            const m = [0, 1, 2].map(() => Math.round(8000 + rnd() * 42000));
            const sum = m.reduce((a, b) => a + b, 0);
            const prev = Math.round(sum * (0.8 + rnd() * 0.4));
            out.push([r, it, ...m, sum, prev, ((sum - prev) / prev) * 100, people[Math.floor(rnd() * people.length)] + '○○']);
        }
        return out;
    }
    function renderBoss() {
        bossRows ||= makeBoss();
        const f = (n) => fmt(Math.round(n));
        const cells = (arr, cls = '') => `<div class="x-r x-boss-r ${cls}">` + arr.map((v, i) => (i === 0 ? `<div class="rh">${v}</div>` : `<div class="${i >= 3 && i <= 8 && cls !== 'h' ? 'n' : ''}">${v}</div>`)).join('') + '<div class="rest"></div></div>';
        let n = 1;
        let html = cells([n++, '2026년 4분기 지역별 판매 실적 (단위: 천원)', '', '', '', '', '', '', '', ''], 'title');
        html += cells([n++, '', '', '', '', '', '', '', '', '']);
        html += cells([n++, '지역', '품목', '10월', '11월', '12월', '합계', '전년 동기', '증감률', '담당'], 'h');
        const tot = [0, 0, 0, 0, 0];
        bossRows.forEach((r) => {
            [2, 3, 4, 5, 6].forEach((k, i) => { tot[i] += r[k]; });
            html += cells([n++, r[0], r[1], f(r[2]), f(r[3]), f(r[4]), f(r[5]), f(r[6]), `<span class="${r[7] < 0 ? 'neg' : ''}">${r[7].toFixed(1)}%</span>`, r[8]]);
        });
        html += cells([n++, '합계', '', f(tot[0]), f(tot[1]), f(tot[2]), f(tot[3]), f(tot[4]), `${(((tot[3] - tot[4]) / tot[4]) * 100).toFixed(1)}%`, ''], 'sum');
        for (let i = 0; i < 30; i++) html += cells([n++, '', '', '', '', '', '', '', '', '']);
        bossSheet.innerHTML = html;
    }
    function toggleBoss() {
        boss = !boss;
        bossSheet.hidden = !boss;
        frozen.hidden = boss;
        body.hidden = boss;
        if (boss) {
            renderBoss();
            grid.dataset.scroll = grid.scrollTop;
            grid.scrollTop = 0;
            $('[data-filename]').innerHTML = '2026_4분기_판매실적_집계.xlsx <small>· 저장됨</small>';
            document.title = '2026_4분기_판매실적_집계.xlsx - 시트';
            $('[data-tablist]').innerHTML = '<button class="is-on">요약</button><button>지역별</button><button>품목별</button><button>원본 데이터</button>';
            namebox.value = 'G28';
            fbar.textContent = '=SUM(G4:G27)';
            $('[data-status-mid]').textContent = '평균: 82,417    개수: 24    합계: 1,978,008';
            $('[data-pct]').hidden = true;
        } else {
            $('[data-filename]').innerHTML = `${esc(B.title)}_원문정리.xlsx <small>· 읽기 전용</small>`;
            document.title = `${B.title}_원문정리.xlsx - 시트`;
            $('[data-pct]').hidden = false;
            renderTabs();
            grid.scrollTop = +grid.dataset.scroll || 0;
            lastRange = '';
            select(sel.r, sel.c, { scroll: false });
        }
        renderColhead();
    }
    $('[data-boss]').addEventListener('click', toggleBoss);

    // ---------- 시작 ----------
    async function start() {
        applySettings();
        measureSizes();
        renderFrozen();
        renderColhead();
        await document.fonts?.ready;
        measureSizes();
        const params = new URLSearchParams(location.search);
        const saved = load('progress:' + B.slug, null);
        if (params.has('chapter')) {
            const q = params.get('q') || '';
            findInput.value = q;
            await openSheet(Math.min(chapters.length - 1, +params.get('chapter') || 0));
            if (q) gotoHit(1);
        } else if (saved && chapters[saved.chapter]) {
            await openSheet(saved.chapter, { para: saved.para || 0 });
        } else {
            await openSheet(0);
        }
        grid.focus({ preventScroll: true });
    }
    start().catch(() => { $('[data-status-left]').textContent = '#REF! 시트를 불러오지 못했습니다'; });
})();
