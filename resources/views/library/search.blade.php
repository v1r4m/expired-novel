@extends('layouts.app')
@section('title', '검색')

@section('content')
<header class="page-head">
    <h1>검색</h1>
    <form class="search-box" action="{{ route('search') }}" method="get" role="search">
        <svg viewBox="0 0 24 24" width="20" height="20"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
        <input type="search" name="q" value="{{ $q }}" placeholder="제목, 작가, 본문 문장으로 찾기" autofocus>
    </form>
</header>

@if ($q === '')
    <div class="chips">
        @foreach (['김유정', '현진건', '이상', '이효석', '나도향', '채만식', '김동인', '인력거', '설렁탕'] as $s)
            <a class="chip" href="{{ route('search', ['q' => $s]) }}">{{ $s }}</a>
        @endforeach
    </div>
@else
    <h2 class="section-title">책 <span>{{ $books->count() }}</span></h2>
    @if ($books->isEmpty())
        <p class="muted pad">제목·작가가 일치하는 책이 없어요.</p>
    @else
        <div class="grid">
            @foreach ($books as $book)
                <x-book-tile :book="$book" />
            @endforeach
        </div>
    @endif

    @if ($passages->isNotEmpty())
        <h2 class="section-title">본문 <span>{{ $passages->count() }}</span></h2>
        <ul class="passages">
            @foreach ($passages as $p)
                <li>
                    <a href="{{ route('read', $p['chapter']->book) }}?chapter={{ $p['chapter']->position }}&q={{ urlencode($q) }}">
                        <strong>{{ $p['chapter']->book->title }}</strong>
                        <span class="muted">{{ $p['chapter']->book->author }}@if ($p['chapter']->book->chapter_count > 1) · {{ $p['chapter']->title }}@endif</span>
                        <p>{!! str_ireplace(e($q), '<mark>'.e($q).'</mark>', e($p['snippet'])) !!}</p>
                    </a>
                </li>
            @endforeach
        </ul>
    @endif
@endif
@endsection
