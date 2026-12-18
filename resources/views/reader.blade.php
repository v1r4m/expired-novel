<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <title>{{ $book->title }} · 고전서재</title>
    <script>
        // 마지막으로 고른 리더기로 엽니다. ?classic 이 붙으면 기본 리더를 고른 것으로 기억합니다.
        try {
            const q = new URLSearchParams(location.search);
            if (q.has('classic')) localStorage.setItem('readerKind', 'classic');
            else {
                const to = { chat: {{ Js::from(route('chat', $book)) }}, sheet: {{ Js::from(route('sheet', $book)) }} }[localStorage.getItem('readerKind')];
                if (to) location.replace(to + location.search);
            }
        } catch (e) {}
    </script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&family=Noto+Serif+KR:wght@400;600;700;900&family=Gowun+Batang:wght@400;700&family=Nanum+Myeongjo:wght@400;700&family=Nanum+Gothic:wght@400;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="{{ asset('css/app.css') }}?v={{ filemtime(public_path('css/app.css')) }}">
    <link rel="stylesheet" href="{{ asset('css/reader.css') }}?v={{ filemtime(public_path('css/reader.css')) }}">
</head>
<body class="reader">
<div class="r-app" data-chrome="on">
    <header class="r-top">
        <a class="r-icon" href="{{ route('shelf') }}" aria-label="책장으로">
            <svg viewBox="0 0 24 24" width="24" height="24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </a>
        <div class="r-heading">
            <strong>{{ $book->title }}</strong>
            <span data-chapter-label>{{ $book->author }}</span>
        </div>
        <div class="r-actions">
            <button class="r-icon" data-open="toc" aria-label="목차" title="목차">
                <svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 6h16M4 12h16M4 18h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
            </button>
            <button class="r-icon" data-tts-toggle aria-label="듣기" title="소리내어 읽기">
                <svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
            </button>
            <button class="r-icon" data-fav aria-label="즐겨찾기" title="즐겨찾기">
                <svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>
            </button>
            <button class="r-icon r-aa" data-open="settings" aria-label="보기 설정" title="보기 설정">가<small>가</small></button>
        </div>
    </header>

    <main class="r-stage">
        <div class="r-viewport" data-viewport>
            <article class="r-content" data-content></article>
        </div>
        <button class="r-zone r-zone-prev" data-prev aria-label="이전 쪽"></button>
        <button class="r-zone r-zone-mid" data-mid aria-label="메뉴 보이기"></button>
        <button class="r-zone r-zone-next" data-next aria-label="다음 쪽"></button>
    </main>

    <footer class="r-bottom">
        <div class="r-tts" data-tts-bar hidden>
            <button data-tts-play aria-label="일시정지">❚❚</button>
            <button data-tts-stop aria-label="정지">■</button>
            <label>속도 <select data-tts-rate>
                <option value="0.8">0.8×</option><option value="1" selected>1.0×</option><option value="1.2">1.2×</option><option value="1.5">1.5×</option><option value="1.8">1.8×</option>
            </select></label>
            <span class="r-tts-note" data-tts-note></span>
        </div>
        <div class="r-progress">
            <span class="r-page" data-page-label>-</span>
            <input type="range" min="0" max="0" value="0" step="1" data-slider aria-label="읽은 위치">
            <span class="r-pct" data-pct>0%</span>
        </div>
    </footer>

    <div class="r-scrim" data-scrim hidden></div>

    <aside class="r-panel r-toc" data-panel="toc" hidden>
        <div class="r-panel-head">
            <div class="r-book-info">
                <div class="r-book-cover"><x-cover :book="$book" /></div>
                <div>
                    <strong>{{ $book->title }}</strong>
                    <span>{{ $book->author }}@if ($book->year) · {{ $book->year }}@endif</span>
                    <span>{{ $book->category }}소설 · 약 {{ $book->readingMinutes() }}분</span>
                    <span class="r-book-links">
                        <a href="{{ route('chat', $book) }}">대화로 읽기</a>
                        <a href="{{ route('download', $book) }}">txt 받기</a>
                        @if ($book->source_url)<a href="{{ $book->source_url }}" target="_blank" rel="noopener">원문 출처</a>@endif
                    </span>
                </div>
            </div>
        </div>
        <ol class="r-toc-list" data-toc></ol>
    </aside>

    <aside class="r-panel r-settings" data-panel="settings" hidden>
        <h3>리더기</h3>
        <div class="r-kinds">
            <span class="is-on"><i class="k-book"></i><b>책 리더</b><small>쪽 넘김 · 스크롤 · 세로쓰기</small></span>
            <a href="{{ route('chat', $book) }}"><i class="k-chat"></i><b>AI 채팅</b><small>대화하듯 이어서 읽기</small></a>
            <a href="{{ route('sheet', $book) }}"><i class="k-sheet"></i><b>스프레드시트</b><small>표 속에 숨어서 읽기</small></a>
        </div>

        <h3>보기 방식</h3>
        <div class="r-modes" data-setting="mode">
            <button data-value="page"><i class="m-page"></i>한 쪽 넘김</button>
            <button data-value="spread"><i class="m-spread"></i>펼침 두 쪽</button>
            <button data-value="scroll"><i class="m-scroll"></i>스크롤</button>
            <button data-value="vertical"><i class="m-vertical"></i>세로쓰기</button>
        </div>

        <h3>배경</h3>
        <div class="r-themes" data-setting="theme">
            <button data-value="white" style="--sw:#ffffff;--tx:#222">가</button>
            <button data-value="paper" style="--sw:#f6efe0;--tx:#4a3b2a">가</button>
            <button data-value="mint" style="--sw:#e3f1e6;--tx:#24402e">가</button>
            <button data-value="gray" style="--sw:#4a4b4f;--tx:#e8e8e8">가</button>
            <button data-value="dark" style="--sw:#111214;--tx:#b9b9b9">가</button>
        </div>

        <h3>글꼴</h3>
        <div class="r-chips" data-setting="font">
            <button data-value="serif" style="font-family:'Noto Serif KR'">본명조</button>
            <button data-value="batang" style="font-family:'Gowun Batang'">고운바탕</button>
            <button data-value="myeongjo" style="font-family:'Nanum Myeongjo'">나눔명조</button>
            <button data-value="sans" style="font-family:'Noto Sans KR'">본고딕</button>
            <button data-value="gothic" style="font-family:'Nanum Gothic'">나눔고딕</button>
        </div>

        <div class="r-steppers">
            <div class="r-stepper" data-step="size"><span>글자 크기</span><button data-d="-1">가−</button><output></output><button data-d="1">가+</button></div>
            <div class="r-stepper" data-step="leading"><span>줄 간격</span><button data-d="-1">−</button><output></output><button data-d="1">+</button></div>
            <div class="r-stepper" data-step="margin"><span>여백</span><button data-d="-1">−</button><output></output><button data-d="1">+</button></div>
        </div>

        <div class="r-toggles">
            <label><input type="checkbox" data-toggle="justify"> 양쪽 정렬</label>
            <label><input type="checkbox" data-toggle="indent"> 첫 줄 들여쓰기</label>
            <label><input type="checkbox" data-toggle="animate"> 넘김 효과</label>
        </div>
    </aside>
</div>

<script>
    window.BOOK = {{ Js::from($payload) }};
</script>
<script src="{{ asset('js/reader.js') }}?v={{ filemtime(public_path('js/reader.js')) }}"></script>
</body>
</html>
