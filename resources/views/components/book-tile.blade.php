@props(['book'])
<a href="{{ route('read', $book) }}" class="tile" data-slug="{{ $book->slug }}" data-title="{{ $book->title }}">
    <span class="tile-dot" aria-hidden="true"></span>
    <div class="tile-cover">
        <x-cover :book="$book" />
        <span class="tile-fav" title="즐겨찾기" aria-hidden="true">★</span>
    </div>
    <div class="tile-meta">
        <div class="tile-bar"><span class="tile-bar-fill"></span></div>
        <span class="tile-label">{{ $book->readingMinutes() }}분</span>
    </div>
    <div class="tile-caption">
        <strong>{{ $book->title }}</strong>
        <span>{{ $book->author }}</span>
    </div>
</a>
