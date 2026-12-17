<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Book extends Model
{
    protected $guarded = [];

    public function chapters(): HasMany
    {
        return $this->hasMany(Chapter::class)->orderBy('position');
    }

    public function getRouteKeyName(): string
    {
        return 'slug';
    }

    /** 표지 디자인 변형 (0~5) — 책마다 고정 */
    public function coverStyle(): int
    {
        return crc32($this->slug) % 6;
    }

    /** 표지 색상 팔레트 — 책마다 고정 */
    public function coverPalette(): array
    {
        $palettes = [
            ['#1f3a5f', '#f4efe6', '#c9a227'],
            ['#7a1f2b', '#f6ede4', '#e8c07d'],
            ['#21473b', '#eef3ea', '#b7d3a8'],
            ['#2b2b2b', '#f2f0eb', '#e0533d'],
            ['#f2e8d5', '#3b2f2a', '#a0522d'],
            ['#e9eef2', '#1d2b36', '#3d7ea6'],
            ['#4b3869', '#f3eff8', '#d9b8ff'],
            ['#c8553d', '#fff6ee', '#2d3047'],
            ['#f7f3e9', '#2f4f4f', '#00a86b'],
            ['#0f4c5c', '#f1faee', '#e9c46a'],
        ];

        return $palettes[crc32('p'.$this->slug) % count($palettes)];
    }

    public function readingMinutes(): int
    {
        return max(1, (int) round($this->char_count / 500));
    }

    public function toShelfArray(): array
    {
        return [
            'slug' => $this->slug,
            'title' => $this->title,
            'author' => $this->author,
            'category' => $this->category,
            'year' => $this->year,
        ];
    }
}
