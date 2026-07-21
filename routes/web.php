<?php

use App\Http\Controllers\IngredientCalculationController;
use App\Http\Controllers\IngredientController;
use App\Http\Controllers\MealController;
use App\Http\Controllers\PdfController;
use App\Http\Controllers\ProfileController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('Welcome', [
        'canLogin' => Route::has('login'),
        'canRegister' => Route::has('register'),
        'laravelVersion' => Application::VERSION,
        'phpVersion' => PHP_VERSION,
    ]);
});

Route::get('/dashboard', function () {
    $ingredients = Auth::user()
        ?->ingredients()
        ->where('is_active', true)
        ->orderBy('name')
        ->get()
        ->map(fn ($ingredient) => [
            'id' => $ingredient->id,
            'name' => $ingredient->name,
            'description' => $ingredient->description,
            'type' => $ingredient->type,
            'unit' => $ingredient->unit,
        ])
        ->values();

    $meals = Auth::user()
        ?->meals()
        ->with('ingredients')
        ->orderBy('name')
        ->get()
        ->map(fn ($meal) => [
            'id' => $meal->id,
            'name' => $meal->name,
            'description' => $meal->description,
            'portions' => $meal->portions,
            'time' => $meal->preparation_time,
            'ingredients' => $meal->ingredients->map(fn ($item) => [
                'id' => $item->ingredient_id,
                'name' => $item->ingredient_name ?? $item->ingredient?->name,
                'quantity' => $item->quantity,
                'unit' => $item->unit,
                'type' => $item->ingredient?->type ?? 'unit',
            ])->values(),
        ])
        ->values();

    return Inertia::render('Dashboard', [
        'ingredients' => $ingredients ?? [],
        'meals' => $meals ?? [],
    ]);
})->middleware(['auth', 'verified'])->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    Route::post('/comidas', [MealController::class, 'store'])->name('comidas.store');
    Route::post('/ingredientes', [IngredientController::class, 'store'])->name('ingredientes.store');
    Route::post('/calculos/ingredientes', [IngredientCalculationController::class, 'calculate'])->name('calculos.ingredientes');
    Route::get('/historial/calculos', [App\Http\Controllers\CalculationHistoryController::class, 'index'])->name('historial.calculos.index');
    Route::get('/historial/calculos/{calculationHistory}', [App\Http\Controllers\CalculationHistoryController::class, 'show'])->name('historial.calculos.show');
    Route::post('/pdf/upload', [PdfController::class, 'store'])->name('pdf.upload');
});

require __DIR__.'/auth.php';
