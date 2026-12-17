<?php

namespace App\Console\Commands;

use App\Models\Book;
use App\Support\TxtBookParser;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ImportBooks extends Command
{
    protected $signature = 'books:import {path? : txt 파일이 있는 폴더 (기본: books/)} {--fresh : 기존 책을 모두 지우고 다시 가져오기}';

    protected $description = '폴더의 txt 이북을 책장으로 가져옵니다';

    public function handle(TxtBookParser $parser): int
    {
        $dir = $this->argument('path') ?? base_path('books');
        if (! is_dir($dir)) {
            $this->error("폴더가 없습니다: {$dir}");

            return self::FAILURE;
        }

        if ($this->option('fresh')) {
            Book::query()->delete();
        }

        $files = glob(rtrim($dir, '/').'/*.txt') ?: [];
        sort($files);
        $count = 0;

        foreach ($files as $file) {
            $raw = file_get_contents($file);
            if (! mb_check_encoding($raw, 'UTF-8')) {
                $raw = mb_convert_encoding($raw, 'UTF-8', 'CP949');
            }
            $parsed = $parser->parse($raw, basename($file));
            if ($parsed['chapters'] === []) {
                $this->warn('본문이 없어 건너뜀: '.basename($file));

                continue;
            }

            $meta = $parsed['meta'];
            // 한글을 그대로 둔 주소용 이름 + 파일명 해시(겹침 방지). 예: 운수-좋은-날-1a2b3c
            $slug = trim(Str::limit(Str::slug($meta['title'], '-', null), 40, '').'-'.substr(md5(basename($file)), 0, 6), '-');

            DB::transaction(function () use ($meta, $parsed, $file, $slug) {
                $book = Book::updateOrCreate(['source_file' => basename($file)], [
                    'slug' => $slug,
                    'title' => $meta['title'],
                    'author' => $meta['author'],
                    'category' => $meta['category'],
                    'year' => $meta['year'] ?? null,
                    'source_url' => $meta['source_url'] ?? null,
                    'chapter_count' => count($parsed['chapters']),
                    'char_count' => array_sum(array_map(fn ($c) => mb_strlen($c['content']), $parsed['chapters'])),
                ]);
                $book->chapters()->delete();
                foreach ($parsed['chapters'] as $i => $c) {
                    $book->chapters()->create([
                        'position' => $i,
                        'title' => $c['title'],
                        'content' => $c['content'],
                        'char_count' => mb_strlen($c['content']),
                    ]);
                }
            });
            $count++;
        }

        $this->info("{$count}권을 가져왔습니다.");

        return self::SUCCESS;
    }
}
