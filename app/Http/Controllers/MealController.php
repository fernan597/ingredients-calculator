<?php

namespace App\Http\Controllers;

use App\Models\Meal;
use App\Models\MealIngredient;
use App\Services\UnitConversionService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;

class MealController extends Controller
{
    public function store(Request $request, UnitConversionService $unitConversionService)
    {
        $data = $request->validate([
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('meals')->where(fn ($query) => $query->where('user_id', Auth::id())),
            ],
            'description' => ['nullable', 'string'],
            'portions' => ['nullable', 'integer'],
            'time' => ['nullable', 'string', 'max:50'],
            'ingredients' => ['required', 'array', 'min:1'],
            'ingredients.*.id' => [
                'required',
                'integer',
                Rule::exists('ingredients', 'id')->where(fn ($query) => $query->where('user_id', Auth::id())),
            ],
            'ingredients.*.name' => ['required', 'string', 'max:255'],
            'ingredients.*.quantity' => ['required', 'numeric', 'gt:0'],
            'ingredients.*.unit' => ['required', 'string', 'max:50'],
        ]);

        $ingredientKeys = collect($data['ingredients'])->map(fn ($ingredient) => strtolower((string) ($ingredient['id'] ?? '') . ':' . ($ingredient['name'] ?? '')));

        if ($ingredientKeys->count() !== $ingredientKeys->unique()->count()) {
            return redirect()->back()->withErrors(['ingredients' => 'No puedes repetir el mismo ingrediente dentro de una misma receta.']);
        }

        $existingMeal = Meal::where('user_id', Auth::id())
            ->where('name', $data['name'])
            ->first();

        if ($existingMeal) {
            return redirect()->back()->withErrors(['name' => 'La comida ya existe. Elige otro nombre o selecciona la comida guardada desde el dashboard.']);
        }

        $meal = Meal::create([
            'user_id' => Auth::id(),
            'name' => $data['name'],
            'description' => $data['description'] ?? null,
            'portions' => $data['portions'] ?? null,
            'preparation_time' => $data['time'] ?? null,
        ]);

        foreach ($data['ingredients'] as $index => $ingredientData) {
            $ingredient = Auth::user()->ingredients()->findOrFail($ingredientData['id']);
            $resolvedType = $unitConversionService->resolveIngredientType($ingredient->type, $ingredientData['unit']);

            if (! $unitConversionService->isCompatible($ingredient->type, $ingredientData['unit'])) {
                return redirect()->back()->withErrors(['ingredients.' . $index . '.unit' => 'La unidad seleccionada no es compatible con este ingrediente.']);
            }

            $normalizedQuantity = $unitConversionService->normalize(
                $resolvedType,
                (float) $ingredientData['quantity'],
                $ingredientData['unit']
            );

            MealIngredient::create([
                'meal_id' => $meal->id,
                'ingredient_id' => $ingredient->id,
                'ingredient_name' => $ingredient->name,
                'quantity' => $normalizedQuantity,
                'unit' => $unitConversionService->getBaseUnit($ingredient->type),
                'position' => $index,
            ]);
        }

        return redirect()->route('dashboard')->with('success', 'Comida guardada correctamente.');
    }
}
