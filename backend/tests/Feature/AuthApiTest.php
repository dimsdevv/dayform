<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_health_endpoint_returns_ok(): void
    {
        $response = $this->getJson('/api/health');

        $response->assertOk()
            ->assertJson([
                'status' => 'ok',
                'app' => 'Dayform API',
            ]);
    }

    public function test_user_can_register_with_valid_data_and_defaults(): void
    {
        $response = $this->postJson('/api/auth/register', [
            'name' => 'Budi Santoso',
            'email' => 'Budi@Example.com',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
        ]);

        $response->assertCreated()
            ->assertJsonStructure([
                'message',
                'user' => ['id', 'name', 'email', 'timezone', 'locale'],
                'token',
            ])
            ->assertJsonPath('user.email', 'budi@example.com')
            ->assertJsonPath('user.timezone', 'Asia/Jakarta')
            ->assertJsonPath('user.locale', 'id')
            ->assertJsonMissingPath('user.password');

        $this->assertDatabaseHas('users', [
            'email' => 'budi@example.com',
            'timezone' => 'Asia/Jakarta',
            'locale' => 'id',
        ]);
    }

    public function test_register_fails_with_duplicate_email_or_invalid_timezone(): void
    {
        User::factory()->create(['email' => 'budi@example.com']);

        $response = $this->postJson('/api/auth/register', [
            'name' => 'Budi Kedua',
            'email' => 'budi@example.com',
            'password' => '123',
            'password_confirmation' => '456',
            'timezone' => 'Invalid/Zone',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['email', 'password', 'timezone']);
    }

    public function test_user_can_login_access_me_update_settings_and_logout(): void
    {
        $user = User::factory()->create([
            'email' => 'siti@example.com',
            'password' => 'password123',
        ]);

        $loginResponse = $this->postJson('/api/auth/login', [
            'email' => 'siti@example.com',
            'password' => 'password123',
        ]);

        $loginResponse->assertOk()
            ->assertJsonStructure(['user', 'token']);

        $token = $loginResponse->json('token');

        // Akses /me dengan token valid
        $this->withToken($token)
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.id', $user->id);

        // Update settings timezone & locale
        $this->withToken($token)
            ->putJson('/api/settings', [
                'name' => 'Siti Aminah',
                'timezone' => 'Asia/Makassar',
                'locale' => 'en',
            ])
            ->assertOk()
            ->assertJsonPath('user.name', 'Siti Aminah')
            ->assertJsonPath('user.timezone', 'Asia/Makassar')
            ->assertJsonPath('user.locale', 'en');

        // Logout mencabut token
        $this->withToken($token)
            ->postJson('/api/auth/logout')
            ->assertOk();

        // Reset guard cache di dalam test agar pengecekan token ulang akurat
        $this->app['auth']->forgetGuards();

        $this->withToken($token)
            ->getJson('/api/auth/me')
            ->assertUnauthorized();
    }

    public function test_login_fails_with_wrong_password(): void
    {
        User::factory()->create([
            'email' => 'andi@example.com',
            'password' => 'password123',
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email' => 'andi@example.com',
            'password' => 'salah-banget',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['email']);
    }

    public function test_unauthenticated_user_cannot_access_protected_routes(): void
    {
        $this->getJson('/api/auth/me')->assertUnauthorized();
        $this->putJson('/api/settings', [
            'name' => 'Anonim',
            'timezone' => 'Asia/Jakarta',
            'locale' => 'id',
        ])->assertUnauthorized();
    }
}
