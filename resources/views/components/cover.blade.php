@props(['book', 'size' => 'md'])
@php
    [$bg, $fg, $accent] = $book->coverPalette();
    $style = $book->coverStyle();
    $len = mb_strlen($book->title);
    $titleSize = $len <= 3 ? 'xl' : ($len <= 6 ? 'lg' : ($len <= 10 ? 'md' : 'sm'));
@endphp
<div {{ $attributes->class(["cover cover--s{$style} cover--{$size}"]) }}
     style="--bg: {{ $bg }}; --fg: {{ $fg }}; --accent: {{ $accent }};">
    @switch($style)
        @case(0)
            <div class="cover-frame">
                <span class="cover-cat">{{ $book->category }}소설</span>
                <h3 class="cover-title t-{{ $titleSize }}">{{ $book->title }}</h3>
                <span class="cover-rule"></span>
                <span class="cover-author">{{ $book->author }}</span>
            </div>
            @break
        @case(1)
            <div class="cover-band"></div>
            <h3 class="cover-title t-{{ $titleSize }}">{{ $book->title }}</h3>
            <span class="cover-author">{{ $book->author }} 지음</span>
            @break
        @case(2)
            <h3 class="cover-title cover-vertical t-{{ $titleSize }}">{{ $book->title }}</h3>
            <span class="cover-author cover-vertical">{{ $book->author }}</span>
            <span class="cover-seal">{{ mb_substr($book->author, 0, 1) }}</span>
            @break
        @case(3)
            <span class="cover-glyph" aria-hidden="true">{{ mb_substr($book->title, 0, 1) }}</span>
            <div class="cover-bottom">
                <h3 class="cover-title t-{{ $titleSize }}">{{ $book->title }}</h3>
                <span class="cover-author">{{ $book->author }}</span>
            </div>
            @break
        @case(4)
            <span class="cover-sun" aria-hidden="true"></span>
            <span class="cover-author">{{ $book->author }}</span>
            <h3 class="cover-title t-{{ $titleSize }}">{{ $book->title }}</h3>
            @break
        @default
            <div class="cover-double">
                <span class="cover-orn">❦</span>
                <h3 class="cover-title t-{{ $titleSize }}">{{ $book->title }}</h3>
                <span class="cover-author">{{ $book->author }}</span>
                <span class="cover-year">{{ $book->year ?: '한국 근대문학' }}</span>
            </div>
    @endswitch
</div>
