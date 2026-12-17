<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Chapter extends Model
{
    public $timestamps = false;

    protected $guarded = [];

    public function book(): BelongsTo
    {
        return $this->belongsTo(Book::class);
    }

    /**
     * 문단 목록. 빈 줄로 문단을 나누고, 문단 안의 줄바꿈은
     * 문장이 끝난 줄(. ? ! ” 등)이면 새 문단, 아니면(강제 줄바꿈) 이어 붙입니다.
     *
     * @return list<string>
     */
    public function paragraphs(): array
    {
        $out = [];
        foreach (preg_split('/\n\s*\n/u', trim($this->content)) ?: [] as $block) {
            $buf = '';
            foreach (explode("\n", $block) as $line) {
                $line = trim($line);
                if ($line === '') {
                    continue;
                }
                $buf = $buf === '' ? $line : $buf.' '.$line;
                if (preg_match('/[.?!。…”"’\'」』）)\]—―~]$/u', $line)) {
                    $out[] = $buf;
                    $buf = '';
                }
            }
            if ($buf !== '') {
                $out[] = $buf;
            }
        }

        return $out;
    }
}
