@extends('layouts.app')
@section('title', '작가별')

@section('content')
<header class="page-head">
    <h1>작가별</h1>
    <p class="page-desc">{{ $authors->count() }}명의 작가</p>
</header>
@foreach ($authors as $author => $books)
    <section class="author-row">
        <h2 class="section-title">{{ $author }} <span>{{ $books->count() }}</span></h2>
        <div class="hscroll">
            @foreach ($books as $book)
                <x-book-tile :book="$book" />
            @endforeach
        </div>
    </section>
@endforeach
@endsection
