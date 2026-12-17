<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('books', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('title');
            $table->string('author')->index();
            $table->string('category')->default('기타')->index();
            $table->string('year')->nullable();
            $table->string('source_url')->nullable();
            $table->string('source_file');
            $table->unsignedInteger('char_count')->default(0);
            $table->unsignedInteger('chapter_count')->default(0);
            $table->timestamps();
        });

        Schema::create('chapters', function (Blueprint $table) {
            $table->id();
            $table->foreignId('book_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('position');
            $table->string('title');
            $table->longText('content');
            $table->unsignedInteger('char_count')->default(0);
            $table->unique(['book_id', 'position']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('chapters');
        Schema::dropIfExists('books');
    }
};
