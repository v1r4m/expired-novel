<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
    <title>{{ $book->title }} · 대화로 읽기 · 고전서재</title>
    <script>
        // 화면이 그려지기 전에 테마를 정해 깜박임을 막습니다.
        try {
            const s = JSON.parse(localStorage.getItem('chatSettings')) || {};
            const dark = s.theme === 'dark' || (s.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
            document.documentElement.dataset.theme = dark ? 'dark' : 'light';
            localStorage.setItem('readerKind', 'chat');
        } catch (e) {}
    </script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&family=Noto+Serif+KR:wght@400;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="{{ asset('css/chat.css') }}?v={{ filemtime(public_path('css/chat.css')) }}">
</head>
<body class="chat">
<div class="c-app" data-app>
    <aside class="c-side" data-side>
        <div class="c-side-top">
            <a class="c-brand" href="{{ route('shelf') }}" title="책장으로">
                <span class="c-logo" aria-hidden="true"></span>고전서재
            </a>
            <button class="c-icon c-side-close" data-side-toggle aria-label="사이드바 닫기">
                <svg viewBox="0 0 24 24" width="20" height="20"><rect x="3.5" y="4.5" width="17" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9.5 4.5v15" stroke="currentColor" stroke-width="1.6"/></svg>
            </button>
        </div>
        <button class="c-new" data-cmd="처음부터">
            <svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
            처음부터 읽기
        </button>
        <div class="c-side-label">『{{ $book->title }}』의 대화</div>
        <nav class="c-threads" data-threads></nav>
        <div class="c-side-foot">
            <a href="{{ route('read', $book) }}?classic=1" data-to-classic>
                <svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 5.5A1.5 1.5 0 015.5 4H11v16H5.5A1.5 1.5 0 014 18.5zM13 4h5.5A1.5 1.5 0 0120 5.5v13a1.5 1.5 0 01-1.5 1.5H13z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
                기본 리더로 보기
            </a>
            <a href="{{ route('sheet', $book) }}">
                <svg viewBox="0 0 24 24" width="18" height="18"><rect x="4" y="4" width="16" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M4 9.5h16M4 14.5h16M10 4v16" stroke="currentColor" stroke-width="1.4"/></svg>
                스프레드시트로 보기
            </a>
            <a href="{{ route('shelf') }}">
                <svg viewBox="0 0 24 24" width="18" height="18"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
                책장으로
            </a>
        </div>
    </aside>
    <div class="c-side-scrim" data-side-toggle></div>

    <section class="c-main">
        <header class="c-top">
            <button class="c-icon c-side-open" data-side-toggle aria-label="사이드바 열기">
                <svg viewBox="0 0 24 24" width="20" height="20"><rect x="3.5" y="4.5" width="17" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9.5 4.5v15" stroke="currentColor" stroke-width="1.6"/></svg>
            </button>
            <button class="c-model" data-open-settings>
                서재 AI <span>이야기꾼</span>
                <svg viewBox="0 0 24 24" width="14" height="14"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
            </button>
            <div class="c-top-title" data-top-title>{{ $book->title }}</div>
            <div class="c-top-right">
                <span class="c-pct" data-pct title="읽은 분량">0%</span>
                <button class="c-icon" data-open-settings aria-label="설정">
                    <svg viewBox="0 0 24 24" width="20" height="20"><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
                </button>
            </div>
            <div class="c-settings" data-settings hidden>
                <div class="c-set-row"><span>타자 속도</span>
                    <div class="c-seg" data-setting="speed">
                        <button data-value="slow">느리게</button><button data-value="normal">보통</button><button data-value="fast">빠르게</button><button data-value="instant">바로</button>
                    </div>
                </div>
                <div class="c-set-row"><span>한 번에</span>
                    <div class="c-seg" data-setting="chunk">
                        <button data-value="short">짧게</button><button data-value="normal">보통</button><button data-value="long">길게</button>
                    </div>
                </div>
                <div class="c-set-row"><span>글자 크기</span>
                    <div class="c-seg" data-setting="size">
                        <button data-value="s">작게</button><button data-value="m">보통</button><button data-value="l">크게</button>
                    </div>
                </div>
                <div class="c-set-row"><span>본문 글꼴</span>
                    <div class="c-seg" data-setting="font">
                        <button data-value="sans">고딕</button><button data-value="serif">명조</button>
                    </div>
                </div>
                <div class="c-set-row"><span>화면</span>
                    <div class="c-seg" data-setting="theme">
                        <button data-value="system">시스템</button><button data-value="light">밝게</button><button data-value="dark">어둡게</button>
                    </div>
                </div>
                <label class="c-set-check"><input type="checkbox" data-toggle="auto"> 다 쓰면 알아서 계속 이어 쓰기</label>
                <label class="c-set-check"><input type="checkbox" data-toggle="steps"> 작업 과정 보이기</label>
            </div>
        </header>

        <div class="c-scroll" data-scroll>
            <div class="c-thread" data-thread></div>
        </div>

        <div class="c-composer-wrap">
            <button class="c-jump" data-jump hidden aria-label="맨 아래로">
                <svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 5v14M6 13l6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
            <div class="c-suggest" data-suggest></div>
            <form class="c-composer" data-composer>
                <textarea rows="1" data-input placeholder="‘계속’, ‘3장’, ‘목차’… 그냥 Enter만 눌러도 이어서 읽어요" aria-label="메시지"></textarea>
                <button type="submit" class="c-send" data-send aria-label="보내기">
                    <svg class="i-send" viewBox="0 0 24 24" width="18" height="18"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                    <svg class="i-stop" viewBox="0 0 24 24" width="14" height="14"><rect x="5" y="5" width="14" height="14" rx="2.5" fill="currentColor"/></svg>
                </button>
            </form>
            <p class="c-disclaimer">서재 AI는 원문을 한 글자도 바꾸지 않아요. 지어내는 건 맞장구뿐이에요.</p>
        </div>
    </section>
</div>

<script>
    window.BOOK = {{ Js::from($payload) }};
</script>
<script src="{{ asset('js/chat.js') }}?v={{ filemtime(public_path('js/chat.js')) }}"></script>
</body>
</html>
