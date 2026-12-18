<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <title>{{ $book->title }}_원문정리.xlsx - 시트</title>
    <script>try { localStorage.setItem('readerKind', 'sheet'); } catch (e) {}</script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&family=Noto+Serif+KR:wght@400;600&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="{{ asset('css/sheet.css') }}?v={{ filemtime(public_path('css/sheet.css')) }}">
</head>
<body class="sheet">
<div class="x-app" data-app>
    {{-- 제목 표시줄 --}}
    <header class="x-titlebar">
        <span class="x-appicon" aria-hidden="true"><i></i></span>
        <span class="x-qa" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16"><path d="M5 4h11l3 3v13H5z M8 4v5h7V4 M8 20v-6h8v6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>
            <svg viewBox="0 0 24 24" width="16" height="16"><path d="M9 7L5 11l4 4M5 11h9a5 5 0 010 10h-2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
            <svg viewBox="0 0 24 24" width="16" height="16"><path d="M15 7l4 4-4 4M19 11h-9a5 5 0 000 10h2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </span>
        <span class="x-filename" data-filename>{{ $book->title }}_원문정리.xlsx <small>· 읽기 전용</small></span>
        <span class="x-search-fake" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="14" height="14"><circle cx="11" cy="11" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 16l4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
            검색
        </span>
        <a class="x-close" href="{{ route('shelf') }}" title="책장으로" aria-label="책장으로">
            <svg viewBox="0 0 24 24" width="16" height="16"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
        </a>
    </header>

    {{-- 메뉴 탭 --}}
    <nav class="x-menu" data-menu>
        <button class="x-file">파일</button>
        <button class="is-on">홈</button>
        <button>삽입</button>
        <button>페이지 레이아웃</button>
        <button>수식</button>
        <button>데이터</button>
        <button>검토</button>
        <button>보기</button>
        <button>도움말</button>
    </nav>

    {{-- 리본 --}}
    <section class="x-ribbon">
        <div class="x-group x-g-clip">
            <div class="x-tools">
                <button class="x-big" data-copy title="선택한 문단 복사">
                    <svg viewBox="0 0 24 24" width="26" height="26"><rect x="5" y="3" width="11" height="14" rx="1.5" fill="#fff" stroke="currentColor" stroke-width="1.3"/><rect x="9" y="7" width="11" height="14" rx="1.5" fill="#fff" stroke="currentColor" stroke-width="1.3"/><path d="M11.5 11h6M11.5 14h6M11.5 17h4" stroke="var(--accent)" stroke-width="1.3"/></svg>
                    복사
                </button>
            </div>
            <span class="x-glabel">클립보드</span>
        </div>
        <div class="x-group">
            <div class="x-tools x-stack">
                <div class="x-row">
                    <select data-set="font" aria-label="글꼴">
                        <option value="gothic">맑은 고딕</option>
                        <option value="noto">본고딕</option>
                        <option value="serif">본명조</option>
                    </select>
                    <select data-set="size" aria-label="글꼴 크기">
                        <option>9</option><option>10</option><option>11</option><option>12</option><option>14</option><option>16</option><option>18</option>
                    </select>
                    <button class="x-ico" data-size-step="1" title="글꼴 크기 크게">가<sup>+</sup></button>
                    <button class="x-ico" data-size-step="-1" title="글꼴 크기 작게">가<sup>−</sup></button>
                </div>
                <div class="x-row">
                    <button class="x-ico" data-toggle="bold" title="굵게"><b>가</b></button>
                    <button class="x-ico" data-toggle="dialog" title="대사 강조"><span style="color:var(--accent)">“가”</span></button>
                    <button class="x-ico" data-toggle="zebra" title="줄무늬 행"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M4 5h16v3H4zM4 11h16v3H4zM4 17h16v3H4z" fill="currentColor" opacity=".35"/><path d="M4 8h16M4 14h16" stroke="currentColor"/></svg></button>
                    <button class="x-ico" data-toggle="grid" title="눈금선"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16" fill="none" stroke="currentColor" stroke-width="1.2"/></svg></button>
                </div>
            </div>
            <span class="x-glabel">글꼴</span>
        </div>
        <div class="x-group x-g-deco" aria-hidden="true">
            <div class="x-tools x-stack">
                <div class="x-row">
                    <span class="x-ico"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M4 6h16M4 10h10M4 14h16M4 18h10" stroke="currentColor" stroke-width="1.4"/></svg></span>
                    <span class="x-ico"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M4 6h16M7 10h10M4 14h16M7 18h10" stroke="currentColor" stroke-width="1.4"/></svg></span>
                    <span class="x-ico"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M4 6h16M10 10h10M4 14h16M10 18h10" stroke="currentColor" stroke-width="1.4"/></svg></span>
                    <span class="x-ico x-wide">자동 줄 바꿈</span>
                </div>
                <div class="x-row">
                    <span class="x-ico"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M4 5h16M4 19h16M8 9v6M12 9v6M16 9v6" stroke="currentColor" stroke-width="1.4"/></svg></span>
                    <span class="x-ico"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M4 12h16M4 5h16M4 19h16" stroke="currentColor" stroke-width="1.4"/></svg></span>
                    <span class="x-ico"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M4 5h16M4 19h16M4 12h16" stroke="currentColor" stroke-width="1.4" stroke-dasharray="2 2"/></svg></span>
                    <span class="x-ico x-wide">병합하고 가운데 맞춤</span>
                </div>
            </div>
            <span class="x-glabel">맞춤</span>
        </div>
        <div class="x-group x-g-deco" aria-hidden="true">
            <div class="x-tools x-stack">
                <div class="x-row"><span class="x-fake-select">일반</span></div>
                <div class="x-row"><span class="x-ico">₩</span><span class="x-ico">%</span><span class="x-ico">,</span><span class="x-ico">.0</span><span class="x-ico">.00</span></div>
            </div>
            <span class="x-glabel">표시 형식</span>
        </div>
        <div class="x-group">
            <div class="x-tools x-stack">
                <div class="x-row x-find">
                    <svg viewBox="0 0 24 24" width="15" height="15"><circle cx="11" cy="11" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 16l4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
                    <input type="search" data-find placeholder="이 시트에서 찾기 (Ctrl+F)" aria-label="찾기">
                </div>
                <div class="x-row">
                    <button class="x-ico x-wide" data-find-prev>◀ 이전</button>
                    <button class="x-ico x-wide" data-find-next>다음 ▶</button>
                    <span class="x-find-count" data-find-count></span>
                </div>
            </div>
            <span class="x-glabel">찾기 및 선택</span>
        </div>
        <div class="x-group">
            <div class="x-tools">
                <a class="x-big" href="{{ route('read', $book) }}?classic=1" title="책 리더로 보기">
                    <svg viewBox="0 0 24 24" width="26" height="26"><path d="M3 5.5A1.5 1.5 0 014.5 4H11v16H4.5A1.5 1.5 0 013 18.5zM13 4h6.5A1.5 1.5 0 0121 5.5v13a1.5 1.5 0 01-1.5 1.5H13z" fill="#fff" stroke="currentColor" stroke-width="1.3"/><path d="M5.5 8h3M5.5 11h3M15.5 8h3M15.5 11h3" stroke="var(--accent)" stroke-width="1.3"/></svg>
                    책 리더
                </a>
                <a class="x-big" href="{{ route('chat', $book) }}" title="AI 채팅으로 보기">
                    <svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 5h16v11H9l-5 4z" fill="#fff" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M8 10.5h.01M12 10.5h.01M16 10.5h.01" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round"/></svg>
                    AI 채팅
                </a>
                <button class="x-big" data-boss title="숨기기 (Esc)">
                    <svg viewBox="0 0 24 24" width="26" height="26"><rect x="3" y="4" width="18" height="16" rx="1.5" fill="#fff" stroke="currentColor" stroke-width="1.3"/><path d="M6 15l3-4 3 2 5-6" fill="none" stroke="var(--accent)" stroke-width="1.6" stroke-linejoin="round"/></svg>
                    숨기기
                </button>
            </div>
            <span class="x-glabel">리더기</span>
        </div>
    </section>

    {{-- 수식 입력줄 --}}
    <div class="x-formula">
        <input class="x-namebox" data-namebox value="A1" aria-label="이름 상자" readonly>
        <span class="x-fx-btns" aria-hidden="true"><i>✕</i><i>✓</i><i class="x-fx"><em>f</em>x</i></span>
        <div class="x-fbar" data-fbar></div>
        <button class="x-fexpand" data-fexpand aria-label="수식 입력줄 펼치기">
            <svg viewBox="0 0 24 24" width="14" height="14"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        </button>
    </div>

    {{-- 표 --}}
    <main class="x-grid" data-grid tabindex="0">
        <div class="x-colhead" data-colhead></div>
        <div class="x-frozen" data-frozen></div>
        <div class="x-body" data-body><div class="x-win" data-win></div></div>
        <div class="x-boss" data-boss-sheet hidden></div>
    </main>

    {{-- 시트 탭 --}}
    <footer class="x-tabs">
        <span class="x-tabnav">
            <button data-tab-scroll="-1" aria-label="이전 시트">◀</button>
            <button data-tab-scroll="1" aria-label="다음 시트">▶</button>
        </span>
        <div class="x-tablist" data-tablist></div>
        <span class="x-tabadd" aria-hidden="true">+</span>
    </footer>

    {{-- 상태 표시줄 --}}
    <footer class="x-status">
        <span data-status-left>준비</span>
        <span class="x-status-mid" data-status-mid></span>
        <span class="x-status-right">
            <span data-pct>0%</span>
            <span class="x-views" aria-hidden="true"><i class="is-on"></i><i></i><i></i></span>
            <button data-zoom-step="-10" aria-label="축소">−</button>
            <input type="range" min="60" max="160" step="10" data-zoom aria-label="확대/축소">
            <button data-zoom-step="10" aria-label="확대">+</button>
            <output data-zoom-label>100%</output>
        </span>
    </footer>
</div>

<script>
    window.BOOK = {{ Js::from($payload) }};
</script>
<script src="{{ asset('js/sheet.js') }}?v={{ filemtime(public_path('js/sheet.js')) }}"></script>
</body>
</html>
