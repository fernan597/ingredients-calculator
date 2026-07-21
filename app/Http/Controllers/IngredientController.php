<?php

namespace App\Http\Controllers;

use App\Services\UnitConversionService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class IngredientController extends Controller
{
    public function store(Request $request, UnitConversionService $unitConversionService)
    {
        $data = $request->validate([
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('ingredients')->where(fn ($query) => $query->where('user_id', $request->user()->id)),
            ],
            'description' => ['nullable', 'string'],
            'type' => ['nullable', 'string', 'in:weight,volume,unit'],
            'unit' => ['nullable', 'string', 'max:50'],
        ]);

        $type = $data['type'] ?? null;
        $unit = $data['unit'] ?? null;
        $resolvedType = $unitConversionService->resolveIngredientType($type, $unit);

        if ($unit !== null && $unit !== '' && ! $unitConversionService->isCompatible($type ?: $resolvedType, $unit)) {
            return redirect()->back()->withErrors(['unit' => 'La unidad seleccionada no es compatible con el tipo de ingrediente.']);
        }

        $request->user()->ingredients()->create([
            'name' => $data['name'],
            'description' => $data['description'] ?? null,
            'type' => $resolvedType,
            'unit' => $unitConversionService->normalizeUnitKey($unit ?? $unitConversionService->getBaseUnit($resolvedType)),
            'is_active' => true,
        ]);

        return redirect()->route('dashboard')->with('success', 'Ingrediente guardado correctamente.');
    }
}
