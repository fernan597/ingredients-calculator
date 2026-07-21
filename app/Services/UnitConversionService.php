<?php

namespace App\Services;

class UnitConversionService
{
    /**
     * @var array<string, array<string, array{label: string, factor_to_base: float}>>
     */
    protected array $definitions = [];

    public function __construct()
    {
        $this->definitions = [
            'weight' => [
                'g' => ['label' => 'gramos', 'factor_to_base' => 1.0],
                'kg' => ['label' => 'kilogramos', 'factor_to_base' => 1000.0],
            ],
            'volume' => [
                'ml' => ['label' => 'mililitros', 'factor_to_base' => 1.0],
                'l' => ['label' => 'litros', 'factor_to_base' => 1000.0],
            ],
            'unit' => [
                'unit' => ['label' => 'unidad', 'factor_to_base' => 1.0],
                'docena' => ['label' => 'docena', 'factor_to_base' => 12.0],
            ],
        ];
    }

    public function getAllowedUnits(string $ingredientType): array
    {
        return array_map(
            fn (string $unit, array $definition) => [
                'value' => $unit,
                'label' => $definition['label'],
            ],
            array_keys($this->definitions[$ingredientType] ?? []),
            $this->definitions[$ingredientType] ?? []
        );
    }

    public function getBaseUnit(string $ingredientType): string
    {
        return match ($ingredientType) {
            'weight' => 'g',
            'volume' => 'ml',
            'unit' => 'unit',
            default => 'unit',
        };
    }

    public function isCompatible(?string $ingredientType, ?string $unit): bool
    {
        if ($unit === null || $unit === '') {
            return false;
        }

        $resolvedType = $this->resolveIngredientType($ingredientType, $unit);
        $normalizedUnit = $this->normalizeUnitKey($unit);

        return array_key_exists($normalizedUnit, $this->definitions[$resolvedType] ?? []);
    }

    public function normalize(?string $ingredientType, float $quantity, string $unit): float
    {
        $normalizedUnit = $this->normalizeUnitKey($unit);
        $resolvedType = $this->resolveIngredientType($ingredientType, $normalizedUnit);

        if (! $this->isCompatible($ingredientType, $normalizedUnit)) {
            throw new \InvalidArgumentException('La unidad seleccionada no es compatible con este ingrediente.');
        }

        $factor = $this->definitions[$resolvedType][$normalizedUnit]['factor_to_base'] ?? 0.0;

        return round($quantity * $factor, 4);
    }

    public function convertForDisplay(float $quantity, string $ingredientType): array
    {
        $normalizedQuantity = max(0, $quantity);

        return match ($ingredientType) {
            'weight' => $this->convertWeight($normalizedQuantity),
            'volume' => $this->convertVolume($normalizedQuantity),
            default => ['quantity' => round($normalizedQuantity, 2), 'unit' => 'unidad'],
        };
    }

    public function getUnitLabel(string $unit): string
    {
        $normalizedUnit = $this->normalizeUnitKey($unit);

        foreach ($this->definitions as $definitions) {
            if (isset($definitions[$normalizedUnit]['label'])) {
                return $definitions[$normalizedUnit]['label'];
            }
        }

        return $normalizedUnit;
    }

    public function normalizeUnitKey(string $unit): string
    {
        $normalized = strtolower(trim($unit));

        return match ($normalized) {
            'gramos', 'gramo', 'g' => 'g',
            'kilogramos', 'kilogramo', 'kg' => 'kg',
            'mililitros', 'mililitro', 'ml' => 'ml',
            'litros', 'litro', 'l' => 'l',
            'unidad', 'unidades', 'u' => 'unit',
            'docena', 'docenas' => 'docena',
            default => $normalized,
        };
    }

    public function registerUnit(string $ingredientType, string $unit, float $factorToBase, ?string $label = null): void
    {
        $normalizedUnit = $this->normalizeUnitKey($unit);

        $this->definitions[$ingredientType][$normalizedUnit] = [
            'label' => $label ?? $normalizedUnit,
            'factor_to_base' => $factorToBase,
        ];
    }

    public function resolveIngredientType(?string $ingredientType, ?string $unit): string
    {
        if ($ingredientType && in_array($ingredientType, ['weight', 'volume'], true)) {
            return $ingredientType;
        }

        if ($unit === null || $unit === '') {
            return 'unit';
        }

        $normalizedUnit = $this->normalizeUnitKey($unit);

        foreach ($this->definitions as $type => $units) {
            if (array_key_exists($normalizedUnit, $units)) {
                return $type;
            }
        }

        return 'unit';
    }

    protected function convertWeight(float $quantity): array
    {
        if ($quantity >= 1000) {
            return ['quantity' => round($quantity / 1000, 2), 'unit' => 'kg'];
        }

        return ['quantity' => round($quantity, 2), 'unit' => 'g'];
    }

    protected function convertVolume(float $quantity): array
    {
        if ($quantity >= 1000) {
            return ['quantity' => round($quantity / 1000, 2), 'unit' => 'L'];
        }

        return ['quantity' => round($quantity, 2), 'unit' => 'ml'];
    }
}
