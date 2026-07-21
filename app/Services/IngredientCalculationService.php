<?php

namespace App\Services;

use App\Models\Meal;
use App\Models\MealIngredient;

class IngredientCalculationService
{
    public function __construct(protected UnitConversionService $unitConversionService)
    {
    }

    /**
     * @param array<int, array{id: int, quantity: int|float|string, unit: string|null}> $ingredients
     * @return array<int, array{name: string, quantity: float, unit: string}>
     */
    public function calculateForMeals(array $meals, array $ingredients): array
    {
        $totals = [];

        foreach ($meals as $mealSelection) {
            $meal = Meal::find($mealSelection['id']);

            if (! $meal) {
                continue;
            }

            $preparations = max(1, (int) ($mealSelection['quantity'] ?? 1));

            foreach ($meal->ingredients as $mealIngredient) {
                $ingredient = $mealIngredient->ingredient;
                $ingredientType = $ingredient?->type ?? 'unit';
                $baseQuantity = $this->unitConversionService->normalize(
                    $ingredientType,
                    (float) ($mealIngredient->quantity ?? 0),
                    (string) ($mealIngredient->unit ?? $this->unitConversionService->getBaseUnit($ingredientType))
                );

                $normalizedQuantity = $baseQuantity * $preparations;
                $key = strtolower((string) ($mealIngredient->ingredient_name ?? $ingredient?->name ?? 'sin-nombre'));

                if (! isset($totals[$key])) {
                    $totals[$key] = [
                        'name' => $mealIngredient->ingredient_name ?? $ingredient?->name ?? 'Sin nombre',
                        'quantity' => 0.0,
                        'unit' => $this->unitConversionService->getBaseUnit($ingredientType),
                    ];
                }

                $totals[$key]['quantity'] += $normalizedQuantity;
            }
        }

        return array_values(array_map(function (array $item): array {
            return [
                'name' => $item['name'],
                'quantity' => round($item['quantity'], 4),
                'unit' => $item['unit'],
            ];
        }, $totals));
    }
}
