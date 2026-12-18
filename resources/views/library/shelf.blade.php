@extends('layouts.app')
@section('title', '책장')

@section('content')
<header class="page-head">
    <h1>책장</h1>
    <div class="page-sub">
        <label class="lib-select">
            <span class="lib-select-label">{{ $category ? $category.'소설' : '전체' }} <b>{{ $category ? ($counts[$category] ?? 0) : $total }}</b></span>
            <svg viewBox="0 0 24 24" width="16" height="16"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2"/></svg>
            <select onchange="location.href=this.value" aria-label="분류">
                <option value="{{ route('shelf') }}" @selected(! $category)>전체 ({{ $total }})</option>
                @foreach (\App\Http\Controllers\LibraryController::CATEGORIES as $c)
                    <option value="{{ route('shelf', ['category' => $c]) }}" @selected($category === $c)>{{ $c }}소설 ({{ $counts[$c] ?? 0 }})</option>
                @endforeach
            </select>
        </label>
        <div class="seg" data-sort>
            <button type="button" data-sort-key="recent">최근 읽은 순</button>
            <button type="button" data-sort-key="title">제목순</button>
        </div>
    </div>
    <div class="reader-pick" data-reader-pick>
        <span>리더기</span>
        <div class="seg">
            <button type="button" data-kind="classic">책 리더</button>
            <button type="button" data-kind="chat">AI 채팅</button>
            <button type="button" data-kind="sheet">스프레드시트</button>
        </div>
        <small data-reader-desc></small>
    </div>
</header>

<section class="continue" data-continue hidden>
    <h2>이어 읽기</h2>
    <a class="continue-card" href="#">
        <div class="continue-cover"></div>
        <div class="continue-body">
            <strong class="continue-title"></strong>
            <span class="continue-author"></span>
            <div class="continue-bar"><span></span></div>
            <span class="continue-pct"></span>
        </div>
    </a>
</section>

@if ($books->isEmpty())
    <div class="empty">
        <p>아직 책이 없어요.</p>
        <p class="muted"><code>books/</code> 폴더에 txt 파일을 넣고 <code>php artisan books:import</code>를 실행하세요.</p>
    </div>
@else
    <div class="grid" data-grid>
        @foreach ($books as $book)
            <x-book-tile :book="$book" />
        @endforeach
    </div>
@endif
@endsection
