<?php

use App\Http\Controllers\LibraryController;
use Illuminate\Support\Facades\Route;

Route::controller(LibraryController::class)->group(function () {
    Route::get('/', 'shelf')->name('shelf');
    Route::get('/favorites', 'favorites')->name('favorites');
    Route::get('/search', 'search')->name('search');
    Route::get('/authors', 'authors')->name('authors');
    Route::get('/books/{book}', 'read')->name('read');
    Route::get('/books/{book}/chat', 'chat')->name('chat');
    Route::get('/books/{book}/sheet', 'sheet')->name('sheet');
    Route::get('/books/{book}/download', 'download')->name('download');
    Route::get('/api/books/{book}/chapters/{position}', 'chapter')->whereNumber('position')->name('chapter');
});
