// 서재 화면: localStorage에 저장된 읽기 진도·즐겨찾기로 책장을 꾸밉니다.
(function () {
    const store = {
        progress(slug) { try { return JSON.parse(localStorage.getItem('progress:' + slug)) || null; } catch { return null; } },
        favorites() { try { return JSON.parse(localStorage.getItem('favorites')) || []; } catch { return []; } },
    };
    const favs = new Set(store.favorites());
    const DAY = 86400000;
    const tiles = [...document.querySelectorAll('.tile')];

    tiles.forEach((tile) => {
        const slug = tile.dataset.slug;
        const p = store.progress(slug);
        if (favs.has(slug)) tile.classList.add('is-fav');
        if (!p) return;
        const pct = Math.round((p.percent || 0) * 100);
        tile.querySelector('.tile-bar-fill').style.width = pct + '%';
        const label = tile.querySelector('.tile-label');
        if (pct >= 99) { tile.classList.add('is-done'); label.textContent = '완독'; }
        else label.textContent = pct + '%';
        tile.dataset.updated = p.updatedAt || 0;
        if (Date.now() - (p.updatedAt || 0) < 3 * DAY) tile.classList.add('is-recent');
    });

    // 즐겨찾기 탭
    const favGrid = document.querySelector('[data-only-favorites]');
    if (favGrid) {
        let n = 0;
        tiles.forEach((t) => { const on = favs.has(t.dataset.slug); t.hidden = !on; n += on; });
        document.querySelector('[data-fav-empty]').hidden = n > 0;
        favGrid.hidden = n === 0;
    }

    // 정렬 (최근 읽은 순 / 제목순)
    const grid = document.querySelector('[data-grid]');
    const seg = document.querySelector('[data-sort]');
    if (grid && seg) {
        const apply = (key) => {
            localStorage.setItem('shelfSort', key);
            seg.querySelectorAll('button').forEach((b) => b.classList.toggle('is-on', b.dataset.sortKey === key));
            const sorted = [...grid.children].sort((a, b) => key === 'recent'
                ? (+b.dataset.updated || 0) - (+a.dataset.updated || 0) || a.dataset.title.localeCompare(b.dataset.title, 'ko')
                : a.dataset.title.localeCompare(b.dataset.title, 'ko'));
            sorted.forEach((el) => grid.appendChild(el));
        };
        seg.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) apply(b.dataset.sortKey); });
        apply(localStorage.getItem('shelfSort') || 'recent');
    }

    // 이어 읽기 카드
    const cont = document.querySelector('[data-continue]');
    if (cont) {
        const latest = tiles.filter((t) => t.dataset.updated && !t.classList.contains('is-done'))
            .sort((a, b) => b.dataset.updated - a.dataset.updated)[0];
        if (latest) {
            const p = store.progress(latest.dataset.slug);
            const card = cont.querySelector('.continue-card');
            card.href = latest.href;
            cont.querySelector('.continue-cover').appendChild(latest.querySelector('.cover').cloneNode(true));
            cont.querySelector('.continue-title').textContent = latest.dataset.title;
            cont.querySelector('.continue-author').textContent = latest.querySelector('.tile-caption span').textContent + (p.chapterTitle ? ' · ' + p.chapterTitle : '');
            const pct = Math.round(p.percent * 100);
            cont.querySelector('.continue-bar span').style.width = pct + '%';
            cont.querySelector('.continue-pct').textContent = pct + '% 읽음';
            cont.hidden = false;
        }
    }

    // 리더기 고르기: 책을 누르면 고른 리더기로 바로 열립니다.
    const KINDS = {
        classic: { path: '', desc: '쪽 넘김 · 펼침 · 스크롤 · 세로쓰기' },
        chat: { path: '/chat', desc: 'AI와 대화하듯 이어서 읽기' },
        sheet: { path: '/sheet', desc: '표 속에 숨어서 읽기 · Esc로 숨기기' },
    };
    const applyKind = (kind) => {
        if (!KINDS[kind]) kind = 'classic';
        document.querySelectorAll('a.tile, .continue-card').forEach((a) => {
            const base = a.getAttribute('href').replace(/\/(chat|sheet)$/, '').replace(/\?classic=1$/, '');
            if (base === '#') return;
            a.setAttribute('href', base + (kind === 'classic' ? '?classic=1' : KINDS[kind].path));
        });
        const pick = document.querySelector('[data-reader-pick]');
        if (pick) {
            pick.querySelectorAll('[data-kind]').forEach((b) => b.classList.toggle('is-on', b.dataset.kind === kind));
            pick.querySelector('[data-reader-desc]').textContent = KINDS[kind].desc;
        }
    };
    document.querySelector('[data-reader-pick]')?.addEventListener('click', (e) => {
        const b = e.target.closest('[data-kind]');
        if (!b) return;
        localStorage.setItem('readerKind', b.dataset.kind);
        applyKind(b.dataset.kind);
    });
    applyKind(localStorage.getItem('readerKind') || 'classic');
})();
