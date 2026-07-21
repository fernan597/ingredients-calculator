<?php

namespace App\Http\Controllers;

use App\Models\CalculationHistory;
use App\Models\Meal;
use App\Services\UnitConversionService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class IngredientCalculationController extends Controller
{
    public function __construct(protected UnitConversionService $unitConversionService)
    {
    }

    public function calculate(Request $request)
    {
        $data = $request->validate([
            'meals' => ['required', 'array', 'min:1'],
            'meals.*.id' => ['required', 'integer'],
            'meals.*.quantity' => ['required', 'integer', 'min:1'],
        ]);

        $rows = [];

        foreach ($data['meals'] as $mealSelection) {
            $meal = Auth::user()
                ->meals()
                ->whereKey($mealSelection['id'])
                ->with('ingredients.ingredient')
                ->first();

            if (! $meal) {
                continue;
            }

            $multiplier = (int) $mealSelection['quantity'];

            foreach ($meal->ingredients as $mealIngredient) {
                $ingredient = $mealIngredient->ingredient;
                $ingredientType = $ingredient?->type ?? 'unit';
                $baseQuantity = $this->unitConversionService->normalize(
                    $ingredientType,
                    (float) ($mealIngredient->quantity ?? 0),
                    (string) ($mealIngredient->unit ?? $this->unitConversionService->getBaseUnit($ingredientType))
                );

                $normalizedQuantity = $baseQuantity * $multiplier;
                $key = strtolower((string) ($mealIngredient->ingredient_name ?? $ingredient?->name ?? 'sin-nombre'));

                if (! isset($rows[$key])) {
                    $rows[$key] = [
                        'name' => $mealIngredient->ingredient_name ?? $ingredient?->name ?? 'Sin nombre',
                        'quantity' => 0.0,
                        'unit' => $this->unitConversionService->getBaseUnit($ingredientType),
                    ];
                }

                $rows[$key]['quantity'] += $normalizedQuantity;
            }
        }

        $summary = [
            'rows' => array_values(array_map(function (array $row): array {
                return [
                    'name' => $row['name'],
                    'quantity' => (float) round($row['quantity'], 4),
                    'unit' => $row['unit'],
                ];
            }, $rows)),
        ];

        $history = CalculationHistory::create([
            'user_id' => Auth::id(),
            'meals' => $data['meals'],
            'summary' => $summary,
        ]);

        return response()->json(
            [
                'summary' => $summary,
                'history_id' => $history->id,
            ],
            200,
            [],
            JSON_PRESERVE_ZERO_FRACTION
        );
    }
}
