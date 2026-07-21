<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class IngredientStoreTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_user_can_store_an_ingredient(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user);

        $response = $this->post('/ingredientes', [
            'name' => 'Tomate',
            'description' => 'Ingrediente base',
        ]);

        $response->assertRedirect('/dashboard');
        $this->assertDatabaseHas('ingredients', [
            'user_id' => $user->id,
            'name' => 'Tomate',
        ]);
    }
}
