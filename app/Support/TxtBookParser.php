<?php

namespace App\Support;

/**
 * txt 이북 파서.
 *
 * 선택적인 머리말(헤더) 뒤에 '---' 줄, 그 아래 본문.
 *   제목: 운수 좋은 날
 *   저자: 현진건
 *   분류: 단편
 *   ---
 * '## 제목' 줄은 장(챕터) 구분으로 사용합니다. 헤더가 없으면 파일명이 제목이 됩니다.
 */
class TxtBookParser
{
    private const KEYS = [
        '제목' => 'title', 'title' => 'title',
        '저자' => 'author', '지은이' => 'author', 'author' => 'author',
        '분류' => 'category', 'category' => 'category',
        '연도' => 'year', 'year' => 'year',
        '출처' => 'source_url', 'source' => 'source_url',
    ];

    /** @return array{meta: array<string,string>, chapters: list<array{title:string, content:string}>} */
    public function parse(string $raw, string $filename): array
    {
        $raw = str_replace(["\r\n", "\r"], "\n", $raw);
        $raw = preg_replace('/^\xEF\xBB\xBF/', '', $raw);

        $meta = [];
        $body = $raw;

        if (preg_match('/\A(.*?)\n-{3,}\n(.*)\z/su', $raw, $m)) {
            $headerMeta = $this->parseHeader($m[1]);
            if ($headerMeta !== null) {
                $meta = $headerMeta;
                $body = $m[2];
            }
        }

        $meta['title'] ??= str_replace('_', ' ', pathinfo($filename, PATHINFO_FILENAME));
        $meta['author'] ??= '미상';
        $meta['category'] ??= '기타';

        return ['meta' => $meta, 'chapters' => $this->splitChapters($body, $meta['title'])];
    }

    private function parseHeader(string $header): ?array
    {
        $meta = [];
        foreach (explode("\n", trim($header)) as $line) {
            if (trim($line) === '') {
                continue;
            }
            if (! preg_match('/^\s*([^:：]+)\s*[:：]\s*(.*)$/u', $line, $m)) {
                return null;
            }
            $key = self::KEYS[mb_strtolower(trim($m[1]))] ?? null;
            if ($key === null) {
                return null;
            }
            $meta[$key] = trim($m[2]);
        }

        return $meta ?: null;
    }

    private function splitChapters(string $body, string $title): array
    {
        $chapters = [];
        $current = ['title' => $title, 'content' => ''];

        foreach (explode("\n", $body) as $line) {
            if (preg_match('/^##\s+(.+)$/u', $line, $m)) {
                if (trim($current['content']) !== '') {
                    $chapters[] = $current;
                }
                $current = ['title' => trim($m[1]), 'content' => ''];

                continue;
            }
            $current['content'] .= $line."\n";
        }
        if (trim($current['content']) !== '') {
            $chapters[] = $current;
        }

        return array_map(fn ($c) => [
            'title' => $c['title'],
            'content' => trim(preg_replace("/\n{3,}/", "\n\n", $c['content'])),
        ], $chapters);
    }
}
