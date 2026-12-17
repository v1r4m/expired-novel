@extends('layouts.app')
@section('title', '즐겨찾기')

@section('content')
<header class="page-head">
    <h1>즐겨찾기</h1>
    <p class="page-desc">책을 읽다가 ☆ 버튼을 누르면 여기에 모여요.</p>
</header>
<div class="grid" data-grid data-only-favorites>
    @foreach ($books as $book)
        <x-book-tile :book="$book" />
    @endforeach
</div>
<div class="empty" data-fav-empty hidden>
    <p>즐겨찾기한 책이 없어요.</p>
    <a class="btn" href="{{ route('shelf') }}">책장으로 가기</a>
</div>
@endsection
