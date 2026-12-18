<?php

namespace App\Http\Controllers;

use App\Models\Book;
use App\Models\Chapter;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class LibraryController extends Controller
{
    public const CATEGORIES = ['단편', '중편', '장편'];

    public function shelf(Request $request)
    {
        $category = in_array($request->query('category'), self::CATEGORIES, true) ? $request->query('category') : null;
        $books = Book::query()
            ->when($category, fn ($q) => $q->where('category', $category))
            ->orderBy('title')
            ->get();

        return view('library.shelf', [
            'books' => $books,
            'category' => $category,
            'counts' => Book::query()->selectRaw('category, count(*) as n')->groupBy('category')->pluck('n', 'category'),
            'total' => Book::count(),
            'tab' => 'shelf',
        ]);
    }

    public function favorites()
    {
        return view('library.favorites', [
            'books' => Book::orderBy('title')->get(),
            'tab' => 'favorites',
        ]);
    }

    public function search(Request $request)
    {
        $q = trim((string) $request->query('q', ''));
        $books = collect();
        $passages = collect();

        if (mb_strlen($q) >= 1) {
            $like = '%'.addcslashes($q, '%_\\').'%';
            $books = Book::where('title', 'like', $like)->orWhere('author', 'like', $like)->orderBy('title')->get();

            if (mb_strlen($q) >= 2) {
                $passages = Chapter::with('book')
                    ->where('content', 'like', $like)
                    ->limit(30)
                    ->get()
                    ->map(function (Chapter $c) use ($q) {
                        $pos = mb_stripos($c->content, $q);
                        $start = max(0, $pos - 40);
                        $snippet = ($start > 0 ? '…' : '').mb_substr($c->content, $start, 120).'…';

                        return ['chapter' => $c, 'snippet' => preg_replace('/\s+/u', ' ', $snippet)];
                    });
            }
        }

        return view('library.search', compact('q', 'books', 'passages') + ['tab' => 'search']);
    }

    public function authors()
    {
        $authors = Book::orderBy('title')->get()->groupBy('author')->sortKeys();

        return view('library.authors', ['authors' => $authors, 'tab' => 'authors']);
    }

    public function read(Book $book)
    {
        return view('reader', ['book' => $book, 'payload' => $this->payload($book)]);
    }

    public function chat(Book $book)
    {
        return view('chat', ['book' => $book, 'payload' => $this->payload($book) + [
            'year' => $book->year,
            'category' => $book->category,
            'minutes' => $book->readingMinutes(),
            'readUrl' => route('read', $book),
            'shelfUrl' => route('shelf'),
        ]]);
    }

    public function sheet(Book $book)
    {
        return view('sheet', ['book' => $book, 'payload' => $this->payload($book) + [
            'year' => $book->year,
            'category' => $book->category,
            'shelfUrl' => route('shelf'),
        ]]);
    }

    private function payload(Book $book): array
    {
        $chapters = $book->chapters()->get(['id', 'position', 'title', 'char_count']);

        return [
            'slug' => $book->slug,
            'title' => $book->title,
            'author' => $book->author,
            'api' => url('/api/books/'.rawurlencode($book->slug).'/chapters'),
            'readUrl' => route('read', $book),
            'chatUrl' => route('chat', $book),
            'sheetUrl' => route('sheet', $book),
            'chapters' => $chapters->map(fn ($c) => ['title' => $c->title, 'chars' => $c->char_count])->values(),
        ];
    }

    public function chapter(Book $book, int $position)
    {
        $chapter = $book->chapters()->where('position', $position)->firstOrFail();

        return response()->json([
            'position' => $chapter->position,
            'title' => $chapter->title,
            'paragraphs' => $chapter->paragraphs(),
        ])->header('Cache-Control', 'public, max-age=3600');
    }

    public function download(Book $book)
    {
        $text = $book->chapters->map(fn ($c) => ($book->chapter_count > 1 ? "## {$c->title}\n\n" : '').$c->content)->implode("\n\n");

        return response($text, 200, [
            'Content-Type' => 'text/plain; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="'.Str::ascii($book->slug).'.txt"; filename*=UTF-8\'\''.rawurlencode($book->title.'.txt'),
        ]);
    }
}
