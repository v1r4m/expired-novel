<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="theme-color" content="#ffffff">
    <title>@yield('title', '책장') · 고전서재</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;800&family=Noto+Serif+KR:wght@400;600;700;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="{{ asset('css/app.css') }}?v={{ filemtime(public_path('css/app.css')) }}">
</head>
<body class="library">
    <div class="app">
        <main class="app-main">
            @yield('content')
        </main>

        <nav class="tabbar" aria-label="메뉴">
            @php
                $tabs = [
                    'shelf' => ['책장', route('shelf'), '<path d="M5 4h3v16H5zM10 4h3v16h-3zM15.2 4.6l2.9-.8 3.9 15.5-2.9.8z"/>'],
                    'favorites' => ['즐겨찾기', route('favorites'), '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>'],
                    'search' => ['검색', route('search'), '<circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'],
                    'authors' => ['작가별', route('authors'), '<path d="M3 9.5L12 4l9 5.5v1H3zM5 12h2v6H5zM11 12h2v6h-2zM17 12h2v6h-2zM3 19.5h18V21H3z"/>'],
                ];
            @endphp
            @foreach ($tabs as $key => [$label, $href, $icon])
                <a href="{{ $href }}" class="tab {{ ($tab ?? '') === $key ? 'is-active' : '' }}">
                    <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true">{!! $icon !!}</svg>
                    <span>{{ $label }}</span>
                </a>
            @endforeach
        </nav>
    </div>
    <script src="{{ asset('js/library.js') }}?v={{ filemtime(public_path('js/library.js')) }}"></script>
</body>
</html>
