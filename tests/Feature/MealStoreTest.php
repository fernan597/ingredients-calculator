<?php

namespace Tests\Feature;

use App\Models\Ingredient;
use App\Models\Meal;
use App\Models\MealIngredient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MealStoreTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_user_can_store_a_meal_with_existing_ingredients(): void
    {
        $user = User::factory()->create();
        $ingredient = $user->ingredients()->create([
            'name' => 'Lechuga',
            'description' => 'Verdura fresca',
            'is_active' => true,
        ]);

        $this->actingAs($user);

        $response = $this->post('/comidas', [
            'name' => 'Ensalada César',
            'description' => 'Una comida ligera',
            'portions' => 2,
            'time' => '15 min',
            'ingredients' => [
                ['id' => $ingredient->id, 'name' => $ingredient->name, 'quantity' => 1, 'unit' => 'kg'],
            ],
        ]);

        $response->assertRedirect('/dashboard');
        $this->assertDatabaseHas('meals', [
            'user_id' => $user->id,
            'name' => 'Ensalada César',
        ]);
        $this->assertDatabaseHas('meal_ingredients', [
            'ingredient_id' => $ingredient->id,
        ]);
    }

    public function test_it_normalizes_the_quantity_to_the_base_unit_when_storing_a_meal(): void
    {
        $user = User::factory()->create();
        $ingredient = $user->ingredients()->create([
            'name' => 'Harina',
            'description' => 'Harina para recetas',
            'type' => 'weight',
            'unit' => 'g',
            'is_active' => true,
        ]);

        $this->actingAs($user);

        $this->post('/comidas', [
            'name' => 'Pan',
            'ingredients' => [
                ['id' => $ingredient->id, 'name' => $ingredient->name, 'quantity' => 1, 'unit' => 'kg'],
            ],
        ]);

        $this->assertDatabaseHas('meal_ingredients', [
            'ingredient_id' => $ingredient->id,
            'quantity' => '1000.0000',
            'unit' => 'g',
        ]);
    }

    public function test_user_cannot_store_a_meal_with_duplicate_ingredients_in_the_same_recipe(): void
    {
        $user = User::factory()->create();
        $ingredient = $user->ingredients()->create([
            'name' => 'Tomate',
            'description' => 'Ingrediente base',
            'type' => 'unit',
            'unit' => 'unit',
            'is_active' => true,
        ]);

        $this->actingAs($user);

        $response = $this->post('/comidas', [
            'name' => 'Sándwich',
            'ingredients' => [
                ['id' => $ingredient->id, 'name' => $ingredient->name, 'quantity' => 2, 'unit' => 'unit'],
                ['id' => $ingredient->id, 'name' => $ingredient->name, 'quantity' => 1, 'unit' => 'unit'],
            ],
        ]);

        $response->assertSessionHasErrors(['ingredients']);
    }

    public function test_it_calculates_ingredient_totals_from_selected_meals(): void
    {
        $user = User::factory()->create();
        $ingredient = $user->ingredients()->create([
            'name' => 'Harina',
            'description' => 'Harina para recetas',
            'type' => 'weight',
            'unit' => 'g',
            'is_active' => true,
        ]);

        $mealOne = $user->meals()->create(['name' => 'Pizza', 'description' => 'Pizza', 'portions' => 1, 'preparation_time' => '20 min']);
        $mealTwo = $user->meals()->create(['name' => 'Empanadas', 'description' => 'Empanadas', 'portions' => 1, 'preparation_time' => '30 min']);

        MealIngredient::create(['meal_id' => $mealOne->id, 'ingredient_id' => $ingredient->id, 'ingredient_name' => $ingredient->name, 'quantity' => 500, 'unit' => 'g', 'position' => 0]);
        MealIngredient::create(['meal_id' => $mealTwo->id, 'ingredient_id' => $ingredient->id, 'ingredient_name' => $ingredient->name, 'quantity' => 300, 'unit' => 'g', 'position' => 0]);

        $this->actingAs($user);

        $response = $this->post('/calculos/ingredientes', [
            'meals' => [
                ['id' => $mealOne->id, 'quantity' => 2],
                ['id' => $mealTwo->id, 'quantity' => 3],
            ],
        ]);

        $response->assertOk();
        $response->assertJsonPath('summary.rows.0.name', 'Harina');
        $response->assertJsonPath('summary.rows.0.quantity', 1900.0);
    }

    public function test_user_cannot_store_a_meal_with_a_non_existing_ingredient_id(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user);

        $response = $this->post('/comidas', [
            'name' => 'Ensalada César',
            'ingredients' => [
                ['id' => 999999, 'name' => 'Ingrediente inventado', 'quantity' => 1, 'unit' => 'u'],
            ],
        ]);

        $response->assertSessionHasErrors(['ingredients.0.id']);
    }

    public function test_user_cannot_store_a_duplicate_meal_name(): void
    {
        $user = User::factory()->create();
        $ingredient = $user->ingredients()->create([
            'name' => 'Lechuga',
            'description' => 'Verdura fresca',
            'is_active' => true,
        ]);

        $this->actingAs($user);

        $this->post('/comidas', [
            'name' => 'Ensalada César',
            'ingredients' => [
                ['id' => $ingredient->id, 'name' => $ingredient->name, 'quantity' => 1, 'unit' => 'kg'],
            ],
        ]);

        $response = $this->post('/comidas', [
            'name' => 'Ensalada César',
            'ingredients' => [
                ['id' => $ingredient->id, 'name' => $ingredient->name, 'quantity' => 1, 'unit' => 'kg'],
            ],
        ]);

        $response->assertSessionHasErrors(['name']);
    }
}
