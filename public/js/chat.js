// 고전서재 · 대화로 읽기
// 책을 AI와 나눈 대화처럼 읽는 리더. 본문은 원문 그대로이고, AI가 하는 말은 안내와 맞장구뿐입니다.
// 읽은 위치는 기본 리더와 같은 progress:{slug} 에 저장해서 어느 리더로 열어도 이어집니다.
(() => {
    const B = window.BOOK;
    const $ = (s, el = document) => el.querySelector(s);
    const $$ = (s, el = document) => [...el.querySelectorAll(s)];
    const root = document.documentElement;
    const scroller = $('[data-scroll]');
    const thread = $('[data-thread]');
    const input = $('[data-input]');
    const form = $('[data-composer]');
    const suggest = $('[data-suggest]');
    const sendBtn = $('[data-send]');
    const jumpBtn = $('[data-jump]');

    // ---------- 설정 ----------
    const SPEED = { slow: 55, normal: 150, fast: 420, instant: Infinity }; // 초당 글자 수
    const CHUNK = { short: 350, normal: 800, long: 1600 };                  // 한 번에 보여줄 글자 수
    const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
    const S = { speed: 'normal', chunk: 'normal', size: 'm', font: 'sans', theme: 'system', auto: false, steps: true, ...load('chatSettings', {}) };
    const saveSettings = () => localStorage.setItem('chatSettings', JSON.stringify(S));
    const darkMq = matchMedia('(prefers-color-scheme: dark)');

    function applySettings() {
        root.dataset.theme = S.theme === 'system' ? (darkMq.matches ? 'dark' : 'light') : S.theme;
        root.dataset.size = S.size;
        root.dataset.font = S.font;
        root.classList.toggle('hide-steps', !S.steps);
        $$('[data-setting]').forEach((g) => $$('button', g).forEach((b) => b.classList.toggle('is-on', b.dataset.value === S[g.dataset.setting])));
        $$('[data-toggle]').forEach((i) => { i.checked = !!S[i.dataset.toggle]; });
    }
    darkMq.addEventListener('change', applySettings);

    // ---------- 책 데이터 ----------
    const chapters = B.chapters;
    const multi = chapters.length > 1;
    const totalChars = chapters.reduce((a, c) => a + c.chars, 0) || 1;
    const charsBefore = chapters.map((_, i) => chapters.slice(0, i).reduce((a, c) => a + c.chars, 0));
    const cache = new Map();
    const getChapter = (i) => {
        if (!cache.has(i)) cache.set(i, fetch(`${B.api}/${i}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }));
        return cache.get(i);
    };
    // 장 제목이 숫자뿐이면 ‘1장’처럼 번호만 씁니다.
    const bare = (i) => /^[\s\dⅠ-Ⅻ一二三四五六七八九十上中下.·-]*$/.test(chapters[i].title || '');
    const chTitle = (i) => (bare(i) ? '' : chapters[i].title);
    const chName = (i) => (multi ? (chTitle(i) ? `${i + 1}장 「${chTitle(i)}」` : `${i + 1}장`) : `『${B.title}』`);
    const chHead = (i) => (chTitle(i) ? `${i + 1}장 · ${chTitle(i)}` : `${i + 1}장`);
    const fmt = (n) => n.toLocaleString('ko-KR');
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

    // ---------- 상태 ----------
    let ch = 0, para = 0;          // 다음에 읽을 장·문단
    let busy = false;              // AI가 답을 쓰는 중
    let skip = false;              // 남은 글을 한꺼번에 보여 주기
    let autoTimer = null;
    let lastTurn = null;           // 방금 읽은 범위 (다시 읽기용)
    let turnCount = 0;
    const readSet = new Set(load('chatRead:' + B.slug, []));

    // ---------- 진도 저장 ----------
    async function saveProgress() {
        const data = await getChapter(ch).catch(() => null);
        const ps = data?.paragraphs || [];
        const total = ps.reduce((a, p) => a + p.length, 0) || 1;
        const readHere = ps.slice(0, para).reduce((a, p) => a + p.length, 0);
        const r = Math.min(1, readHere / total);
        const done = ch === chapters.length - 1 && para >= ps.length;
        const pct = done ? 1 : Math.min(1, (charsBefore[ch] + r * chapters[ch].chars) / totalChars);
        // 장을 다 읽었으면 다음 장 첫머리를 저장해 두어, 기본 리더에서도 다음 장부터 열리게 합니다.
        const nextCh = para >= ps.length && !done;
        localStorage.setItem('progress:' + B.slug, JSON.stringify({
            chapter: nextCh ? ch + 1 : ch, para: nextCh ? 0 : Math.min(para, Math.max(0, ps.length - 1)),
            ratio: nextCh ? 0 : r, percent: pct,
            chapterTitle: multi ? chapters[nextCh ? ch + 1 : ch].title : '', updatedAt: Date.now(),
        }));
        $('[data-pct]').textContent = Math.round(pct * 100) + '%';
        if (para >= ps.length) readSet.add(ch);
        localStorage.setItem('chatRead:' + B.slug, JSON.stringify([...readSet]));
        renderThreads();
    }

    // ---------- 사이드바 (장 = 대화 목록) ----------
    function renderThreads() {
        $('[data-threads]').innerHTML = chapters.map((c, i) => `
            <button class="c-thread-item${i === ch ? ' is-on' : ''}${readSet.has(i) ? ' is-read' : ''}" data-goto="${i}">
                <span>${multi ? esc(chHead(i)) : esc(B.title)}</span>
                <small>${readSet.has(i) ? '다 읽음' : i === ch ? '읽는 중' : `${fmt(c.chars)}자`}</small>
            </button>`).join('');
        $('[data-top-title]').textContent = multi ? `${B.title} · ${ch + 1}장` : B.title;
    }

    // ---------- 스크롤 ----------
    const nearBottom = () => scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 120;
    let stick = true;
    scroller.addEventListener('scroll', () => {
        stick = nearBottom();
        jumpBtn.hidden = stick;
    }, { passive: true });
    const follow = () => { if (stick) scroller.scrollTop = scroller.scrollHeight; };
    jumpBtn.addEventListener('click', () => { stick = true; scroller.scrollTo({ top: scroller.scrollHeight, behavior: 'smooth' }); });

    // ---------- 메시지 만들기 ----------
    function userMsg(text) {
        const el = document.createElement('div');
        el.className = 'm m-user';
        el.innerHTML = `<div class="m-bubble">${esc(text)}</div>`;
        thread.appendChild(el);
        stick = true; follow();
        return el;
    }

    function aiMsg() {
        const el = document.createElement('div');
        el.className = 'm m-ai';
        el.innerHTML = `<div class="m-avatar" aria-hidden="true"></div><div class="m-body"><div class="m-prose"></div></div>`;
        thread.appendChild(el);
        follow();
        return { el, body: $('.m-body', el), prose: $('.m-prose', el) };
    }

    async function thinking(msg, label) {
        const t = document.createElement('div');
        t.className = 'm-thinking';
        t.textContent = label;
        msg.body.insertBefore(t, msg.prose);
        follow();
        if (!skip && S.speed !== 'instant') await sleep(450 + Math.random() * 500);
        t.remove();
    }

    // 작업 과정 표시 (도구 호출처럼 보이는 접이식 줄)
    function step(msg, title, lines, ms) {
        const d = document.createElement('details');
        d.className = 'm-step';
        d.innerHTML = `<summary><i></i><b>${esc(title)}</b><span>${esc(lines[0])}</span><em>${(ms / 1000).toFixed(1)}초</em></summary>
            <pre>${lines.map(esc).join('\n')}</pre>`;
        msg.body.insertBefore(d, msg.prose);
        follow();
    }

    // 글자를 한 자씩 써 내려가기
    function typeInto(el, text) {
        const cps = SPEED[S.speed];
        if (skip || cps === Infinity) { el.textContent = text; follow(); return Promise.resolve(); }
        el.classList.add('is-typing');
        return new Promise((resolve) => {
            let shown = 0, last = performance.now(), carry = 0;
            const tick = (now) => {
                if (skip) shown = text.length;
                else {
                    carry += ((now - last) / 1000) * cps;
                    const add = Math.floor(carry);
                    carry -= add;
                    shown = Math.min(text.length, shown + add);
                }
                last = now;
                el.textContent = text.slice(0, shown);
                follow();
                if (shown < text.length) requestAnimationFrame(tick);
                else { el.classList.remove('is-typing'); resolve(); }
            };
            requestAnimationFrame(tick);
        });
    }

    async function write(msg, tag, text, cls) {
        const el = document.createElement(tag);
        if (cls) el.className = cls;
        msg.prose.appendChild(el);
        await typeInto(el, text);
        return el;
    }

    function actions(msg, getText) {
        const bar = document.createElement('div');
        bar.className = 'm-actions';
        bar.innerHTML = `
            <button data-act="copy" title="복사"><svg viewBox="0 0 24 24" width="16" height="16"><rect x="8" y="8" width="12" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button>
            <button data-act="speak" title="소리내어 읽기"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M4 9v6h4l5 4V5L8 9z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M16 8.5a5 5 0 010 7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
            <button data-act="good" title="좋아요"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M7 11v9H4v-9zM7 11l4-7c1.5 0 2.5 1 2.2 2.6L12.6 10H18a2 2 0 012 2.3l-1.2 6A2 2 0 0116.8 20H7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg></button>`;
        bar.addEventListener('click', (e) => {
            const b = e.target.closest('button');
            if (!b) return;
            if (b.dataset.act === 'copy') {
                navigator.clipboard?.writeText(getText()).then(() => flash(b, '복사됨'));
            } else if (b.dataset.act === 'speak') {
                speak(getText(), b);
            } else {
                b.classList.toggle('is-on');
            }
        });
        msg.body.appendChild(bar);
    }

    function flash(b, text) {
        b.dataset.tip = text;
        b.classList.add('tip');
        setTimeout(() => b.classList.remove('tip'), 1200);
    }

    // ---------- 소리내어 읽기 ----------
    const synth = window.speechSynthesis;
    let speakingBtn = null;
    function speak(text, btn) {
        if (!synth) return flash(btn, '이 브라우저는 지원하지 않아요');
        const again = speakingBtn === btn;
        synth.cancel();
        speakingBtn?.classList.remove('is-on');
        speakingBtn = null;
        if (again) return;
        const parts = text.match(/[^.?!。…\n]+[.?!。…”"’']*\s*/g) || [text];
        const voice = synth.getVoices().find((v) => v.lang?.startsWith('ko'));
        parts.forEach((p, n) => {
            const u = new SpeechSynthesisUtterance(p.trim());
            u.lang = 'ko-KR';
            if (voice) u.voice = voice;
            if (n === parts.length - 1) u.onend = () => { btn.classList.remove('is-on'); if (speakingBtn === btn) speakingBtn = null; };
            synth.speak(u);
        });
        btn.classList.add('is-on');
        speakingBtn = btn;
    }
    addEventListener('beforeunload', () => synth?.cancel());

    // ---------- 제안 버튼 ----------
    function setSuggestions(list) {
        suggest.innerHTML = list.map((s) => (typeof s === 'string'
            ? `<button type="button" data-cmd="${esc(s)}">${esc(s)}</button>`
            : `<a href="${esc(s.href)}">${esc(s.label)}</a>`)).join('');
    }

    async function defaultSuggestions() {
        const data = await getChapter(ch).catch(() => null);
        const len = data?.paragraphs.length ?? 1;
        const last = ch === chapters.length - 1;
        if (para >= len && last) return setSuggestions(['처음부터', { label: '다른 책 고르기', href: B.shelfUrl }]);
        if (para >= len) return setSuggestions(['다음 장 읽어줘', '목차', '방금 거 다시']);
        setSuggestions(['계속 읽어줘', ...(multi ? ['목차'] : []), '지금 어디야?', '이 책 소개해줘']);
    }

    // ---------- 응답: 본문 이어 읽기 ----------
    async function readTurn(opts = {}) {
        const data = await getChapter(ch);
        const ps = data.paragraphs;
        if (para >= ps.length) {
            if (ch < chapters.length - 1) { ch++; para = 0; opts.chapterStart = true; return readTurn(opts); }
            return say([`『${B.title}』은 여기까지예요. 끝까지 같이 읽어 주셔서 고마워요.`, '처음부터 다시 읽거나, 책장에서 다른 책을 골라 보세요.']);
        }
        const start = para;
        let end = para, chars = 0;
        const limit = CHUNK[S.chunk];
        while (end < ps.length && (end === start || chars + ps[end].length <= limit * 1.15) && chars < limit) {
            chars += ps[end].length;
            end++;
        }
        const t0 = performance.now();
        const msg = aiMsg();
        await thinking(msg, opts.chapterStart || start === 0 ? `${chName(ch)} 펼치는 중` : pick(['다음 문단 찾는 중', '책장 넘기는 중', '이어지는 부분 읽는 중']));
        step(msg, '책 읽기', [
            `${multi ? `${ch + 1}장 ` : ''}문단 ${start + 1}–${end} / ${ps.length}`,
            `펼치기 『${B.title}』 ${multi ? chName(ch) : ''}`.trim(),
            `  → ${fmt(chars)}자 가져옴 · 원문 그대로`,
        ], performance.now() - t0 + 120);

        const texts = [];
        if (opts.lead) { await write(msg, 'p', opts.lead, 'lead'); }
        if (opts.recap) {
            const q = document.createElement('blockquote');
            q.textContent = opts.recap;
            msg.prose.appendChild(q);
        }
        if (start === 0 && multi) {
            await write(msg, 'h3', chHead(ch));
            texts.push(chHead(ch));
        } else if (start === 0 && !opts.lead) {
            await write(msg, 'h3', B.title);
        }
        for (let i = start; i < end; i++) {
            const p = await write(msg, 'p', ps[i], 'text');
            p.dataset.i = i;
            texts.push(ps[i]);
        }
        para = end;
        lastTurn = { ch, start, end };
        if (end >= ps.length) {
            const tail = ch < chapters.length - 1
                ? `${multi ? `${ch + 1}장이 끝났어요. ` : ''}다음은 ${chName(ch + 1)}이에요.`
                : `— 끝 —  『${B.title}』을 다 읽었어요.`;
            await write(msg, 'p', tail, 'tail');
        }
        actions(msg, () => texts.join('\n\n'));
        turnCount++;
        await saveProgress();
        return msg;
    }

    // ---------- 응답: 일반 말 ----------
    async function say(lines, extra) {
        const msg = aiMsg();
        await thinking(msg, '생각하는 중');
        for (const l of lines) await write(msg, 'p', l, 'lead');
        if (extra) { msg.prose.insertAdjacentHTML('beforeend', extra); follow(); }
        actions(msg, () => lines.join('\n'));
        return msg;
    }

    function tocHtml() {
        return `<ol class="m-toc">${chapters.map((c, i) => `
            <li class="${i === ch ? 'is-on' : ''}${readSet.has(i) ? ' is-read' : ''}">
                <button data-cmd="${i + 1}장 읽어줘"><b>${i + 1}</b>${esc(chTitle(i) || `${i + 1}장`)}<small>${fmt(c.chars)}자</small></button>
            </li>`).join('')}</ol>`;
    }

    async function searchHere(q) {
        const data = await getChapter(ch);
        const hits = [];
        data.paragraphs.forEach((p, i) => {
            const at = p.indexOf(q);
            if (at >= 0 && hits.length < 4) hits.push({ i, snip: (at > 30 ? '…' : '') + p.slice(Math.max(0, at - 30), at + q.length + 40) + '…' });
        });
        if (!hits.length) return null;
        return say([`${multi ? `${ch + 1}장` : '이 책'}에서 ‘${q}’이(가) 나오는 곳을 ${hits.length}군데 찾았어요. 누르면 거기서부터 읽어 드릴게요.`],
            `<div class="m-hits">${hits.map((h) => `<button data-jump-para="${h.i}"><small>${h.i + 1}번째 문단</small>${esc(h.snip).replace(esc(q), `<mark>${esc(q)}</mark>`)}</button>`).join('')}</div>`);
    }

    // ---------- 명령 해석 ----------
    async function handle(raw, { silent = false } = {}) {
        if (busy) return;
        clearTimeout(autoTimer);
        const text = raw.trim();
        busy = true; skip = false;
        document.body.classList.add('is-busy');
        setSuggestions([]);
        if (!silent) userMsg(text || '계속');
        const n = text.match(/(\d+)\s*장/);
        try {
            if (/여기서부터/.test(text)) {
                await readTurn({ lead: '네, 거기서부터 읽어 드릴게요.' });
            } else if (!text || /^(계속|이어|더|ㄱ|고고|go|next|ㅇㅇ|응|네|넹|ㅇㅋ|오케|좋아|그래|다음\s*(부분|거|내용)?$|그다음|그 ?담|읽어\s*줘$|\.)/i.test(text)) {
                await readTurn({ lead: turnCount && Math.random() < 0.18 ? pick(['네, 이어서요.', '계속할게요.', '좋아요, 다음 부분이에요.']) : '' });
            } else if (/처음/.test(text)) {
                ch = 0; para = 0;
                await readTurn({ lead: `좋아요, 『${B.title}』을 처음부터 다시 읽어 드릴게요.`, chapterStart: true });
            } else if (n && multi) {
                const i = Math.max(1, Math.min(chapters.length, +n[1])) - 1;
                ch = i; para = 0;
                await readTurn({ lead: +n[1] > chapters.length ? `이 책은 ${chapters.length}장까지예요. 마지막 장으로 갈게요.` : '', chapterStart: true });
            } else if (/다음\s*장/.test(text)) {
                if (ch < chapters.length - 1) { ch++; para = 0; await readTurn({ chapterStart: true }); }
                else await say(['지금이 마지막 장이에요.']);
            } else if (/(이전|앞|저번)\s*장/.test(text)) {
                if (ch > 0) { ch--; para = 0; await readTurn({ chapterStart: true }); }
                else await say(['지금이 첫 장이에요.']);
            } else if (/목차|차례|챕터/.test(text)) {
                await say(multi ? [`『${B.title}』은 모두 ${chapters.length}장이에요. 읽고 싶은 장을 눌러 주세요.`] : ['이 작품은 장이 나뉘어 있지 않은 단편이에요. 처음부터 끝까지 한 번에 이어져요.'], multi ? tocHtml() : '');
            } else if (/다시|방금|한번 더|한 번 더/.test(text) && lastTurn) {
                ch = lastTurn.ch; para = lastTurn.start;
                await readTurn({ lead: '방금 부분을 다시 읽어 드릴게요.' });
            } else if (/어디|진도|몇\s*(%|퍼)|얼마나|남았/.test(text)) {
                const data = await getChapter(ch);
                const left = data.paragraphs.slice(para).reduce((a, p) => a + p.length, 0)
                    + chapters.slice(ch + 1).reduce((a, c) => a + c.chars, 0);
                await say([
                    `지금 ${multi ? `${chapters.length}장 중 ${chName(ch)}의 ` : ''}${data.paragraphs.length}문단 가운데 ${Math.min(para, data.paragraphs.length)}번째 문단까지 읽었어요.`,
                    `전체로는 ${$('[data-pct]').textContent} 읽었고, 남은 분량은 ${fmt(left)}자예요. 지금 속도라면 ${Math.max(1, Math.round(left / 500))}분쯤 더 걸려요.`,
                ]);
            } else if (/소개|누구|작가|저자|정보|어떤|무슨\s*책|줄거리/.test(text)) {
                await say([
                    `『${B.title}』은 ${B.author || '작자 미상'}${B.year ? `이(가) ${B.year}년에 발표한` : '의'} ${B.category}소설이에요.`,
                    `${multi ? `모두 ${chapters.length}장, ` : ''}${fmt(totalChars)}자 분량이라 천천히 읽어도 ${B.minutes}분쯤이면 다 읽을 수 있어요.`,
                    '줄거리를 미리 말하면 재미가 없으니까, 직접 읽어 보는 게 제일 좋아요. ‘계속’이라고 하면 이어서 읽어 드릴게요.',
                ]);
            } else if (/엑셀|시트|스프레드|표로/.test(text)) {
                await say(['스프레드시트 리더로 옮겨 드릴게요. 회사에서 읽기 좋아요.']);
                location.href = B.sheetUrl;
            } else if (/기본\s*리더|책처럼|종이|페이지/.test(text)) {
                await say(['기본 리더로 옮겨 드릴게요. 읽던 자리는 그대로 이어져요.']);
                location.href = B.readUrl + '?classic=1';
            } else if (/고마|감사|ㄳ|땡큐/.test(text)) {
                await say([pick(['천만에요. 더 읽어 드릴까요?', '저야말로요. 계속 읽어 볼까요?'])]);
            } else if (text.replace(/찾아\s*줘|어디\s*나와|검색|\?/g, '').trim().length >= 2 && await searchHere(text.replace(/찾아\s*줘|어디\s*나와|검색|\?/g, '').replace(/['‘’"“”]/g, '').trim())) {
                // 검색 결과를 보여 줬어요.
            } else {
                await say([
                    '저는 이 책을 원문 그대로 읽어 드리는 것만 할 수 있어요.',
                    '‘계속’, ‘다음 장’, ‘3장’, ‘목차’, ‘지금 어디야?’처럼 말해 주시거나, 본문에 나오는 낱말을 적으면 그 부분을 찾아 드려요.',
                ]);
            }
        } catch (e) {
            await say(['책을 펼치다가 문제가 생겼어요. 잠시 뒤에 다시 말씀해 주세요.']);
        } finally {
            busy = false; skip = false;
            document.body.classList.remove('is-busy');
            await defaultSuggestions();
            scheduleAuto();
        }
    }

    function scheduleAuto() {
        clearTimeout(autoTimer);
        if (!S.auto) return;
        getChapter(ch).then((d) => {
            if (para >= d.paragraphs.length && ch === chapters.length - 1) return;
            autoTimer = setTimeout(() => { if (!busy && stick && !input.value) handle('계속'); }, 1600);
        });
    }

    // ---------- 입력 ----------
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (busy) { skip = true; return; }
        const v = input.value;
        input.value = '';
        autosize();
        handle(v);
    });
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); }
    });
    const autosize = () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 180) + 'px'; };
    input.addEventListener('input', () => { autosize(); clearTimeout(autoTimer); });
    document.addEventListener('keydown', (e) => {
        if (e.target === input || e.metaKey || e.ctrlKey || e.altKey) return;
        if (e.key === 'Escape') { if (busy) skip = true; closeSettings(); }
        else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); busy ? (skip = true) : handle('계속'); }
        else if (e.key.length === 1 && settings.hidden) input.focus();
    });

    document.addEventListener('click', (e) => {
        const cmd = e.target.closest('[data-cmd]');
        if (cmd) { closeSide(); handle(cmd.dataset.cmd); return; }
        const g = e.target.closest('[data-goto]');
        if (g) { closeSide(); handle(`${+g.dataset.goto + 1}장 읽어줘`); return; }
        const jp = e.target.closest('[data-jump-para]');
        if (jp && !busy) { para = +jp.dataset.jumpPara; handle('여기서부터 읽어줘'); }
    });

    // ---------- 사이드바 · 설정 ----------
    const app = $('[data-app]');
    const closeSide = () => app.classList.remove('side-open');
    $$('[data-side-toggle]').forEach((b) => b.addEventListener('click', () => {
        if (innerWidth >= 900) app.classList.toggle('side-collapsed');
        else app.classList.toggle('side-open');
    }));
    const settings = $('[data-settings]');
    const closeSettings = () => { settings.hidden = true; };
    $$('[data-open-settings]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); settings.hidden = !settings.hidden; }));
    document.addEventListener('click', (e) => { if (!settings.hidden && !e.target.closest('[data-settings]')) closeSettings(); });
    settings.addEventListener('click', (e) => {
        const b = e.target.closest('[data-setting] button');
        if (!b) return;
        S[b.closest('[data-setting]').dataset.setting] = b.dataset.value;
        saveSettings(); applySettings();
    });
    $$('[data-toggle]').forEach((i) => i.addEventListener('change', () => {
        S[i.dataset.toggle] = i.checked; saveSettings(); applySettings();
        if (i.dataset.toggle === 'auto') { i.checked ? scheduleAuto() : clearTimeout(autoTimer); }
    }));
    $('[data-to-classic]').addEventListener('click', () => localStorage.setItem('readerKind', 'classic'));

    // ---------- 시작 ----------
    async function start() {
        applySettings();
        renderThreads();
        const params = new URLSearchParams(location.search);
        const saved = load('progress:' + B.slug, null);
        if (params.has('chapter')) {
            ch = Math.min(chapters.length - 1, +params.get('chapter') || 0); para = 0;
            const q = params.get('q');
            if (q) {
                userMsg(`${multi ? `${ch + 1}장에서 ` : ''}‘${q}’ 나오는 데 찾아줘`);
                busy = true;
                await searchHere(q) || await say([`‘${q}’을(를) 찾지 못했어요. 처음부터 읽어 드릴까요?`]);
                busy = false;
                return defaultSuggestions();
            }
            return handle(`${ch + 1}장 읽어줘`);
        }
        if (saved && chapters[saved.chapter] && (saved.chapter > 0 || saved.para > 0)) {
            ch = saved.chapter; para = saved.para || 0;
            const data = await getChapter(ch);
            if (saved.percent >= 0.999) {
                userMsg(`『${B.title}』 읽어줘`);
                await say([`『${B.title}』은 이미 끝까지 다 읽으셨어요.`, '처음부터 다시 읽어 드릴까요, 아니면 마음에 드는 장을 골라 볼까요?'], multi ? tocHtml() : '');
                para = data.paragraphs.length;
                return setSuggestions(['처음부터', ...(multi ? ['목차'] : []), { label: '다른 책 고르기', href: B.shelfUrl }]);
            }
            const prev = data.paragraphs[para - 1];
            busy = true;
            document.body.classList.add('is-busy');
            userMsg('이어서 읽어줘');
            await readTurn({
                lead: `지난번엔 ${multi ? `${chName(ch)} ` : ''}여기까지 읽었어요. 바로 다음부터 이어 갈게요.`,
                recap: prev ? (prev.length > 90 ? '…' + prev.slice(-90) : prev) : '',
            });
            busy = false;
            document.body.classList.remove('is-busy');
            await defaultSuggestions();
            return scheduleAuto();
        }
        // 처음 여는 책
        busy = true;
        document.body.classList.add('is-busy');
        userMsg(`『${B.title}』 읽어줘`);
        await readTurn({
            lead: `${B.author ? `${B.author}의 ` : ''}『${B.title}』${B.year ? `(${B.year})` : ''}이에요. ${B.category}소설이고, 다 읽는 데 ${B.minutes}분쯤 걸려요. `
                + (multi ? `모두 ${chapters.length}장이니까 1장부터 차근차근 읽어 드릴게요.` : '처음부터 들려 드릴게요.'),
            chapterStart: true,
        });
        busy = false;
        document.body.classList.remove('is-busy');
        await defaultSuggestions();
        scheduleAuto();
    }
    start();
})();
