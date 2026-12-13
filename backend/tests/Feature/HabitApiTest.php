<?php

namespace Tests\Feature;

use App\Models\Habit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HabitApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_crud_archive_restore_and_delete_habits(): void
    {
        $user = User::factory()->create();

        // Create specific_days habit
        $createRes = $this->actingAs($user)->postJson('/api/habits', [
            'name' => 'Olahraga Pagi',
            'description' => 'Lari atau peregangan 20 menit',
            'category' => 'health',
            'icon' => 'dumbbell',
            'color' => 'green',
            'frequency_type' => 'specific_days',
            'target_days' => [5, 1, 3],
        ]);

        $createRes->assertCreated()
            ->assertJsonPath('habit.name', 'Olahraga Pagi')
            ->assertJsonPath('habit.target_days', [1, 3, 5]);

        $habitId = $createRes->json('habit.id');

        // Show detail
        $this->actingAs($user)
            ->getJson("/api/habits/{$habitId}")
            ->assertOk()
            ->assertJsonPath('habit.id', $habitId)
            ->assertJsonStructure(['habit', 'stats' => ['current_streak', 'best_streak', 'history_7_days']]);

        // Update ke weekly_target (memastikan habit_schedules lama bersih)
        $this->actingAs($user)
            ->putJson("/api/habits/{$habitId}", [
                'name' => 'Olahraga Rutin',
                'frequency_type' => 'weekly_target',
                'target_per_week' => 3,
            ])
            ->assertOk()
            ->assertJsonPath('habit.name', 'Olahraga Rutin')
            ->assertJsonPath('habit.frequency_type', 'weekly_target')
            ->assertJsonPath('habit.target_per_week', 3)
            ->assertJsonPath('habit.target_days', []);

        $this->assertDatabaseCount('habit_schedules', 0);

        // Archive
        $this->actingAs($user)
            ->patchJson("/api/habits/{$habitId}/archive")
            ->assertOk();

        // Tidak muncul di daftar aktif, tapi muncul di status=archived
        $this->actingAs($user)
            ->getJson('/api/habits?status=active')
            ->assertOk()
            ->assertJsonCount(0, 'habits');

        $this->actingAs($user)
            ->getJson('/api/habits?status=archived')
            ->assertOk()
            ->assertJsonCount(1, 'habits');

        // Restore
        $this->actingAs($user)
            ->patchJson("/api/habits/{$habitId}/restore")
            ->assertOk();

        $this->actingAs($user)
            ->getJson('/api/habits?status=active')
            ->assertOk()
            ->assertJsonCount(1, 'habits');

        // Delete permanent
        $this->actingAs($user)
            ->deleteJson("/api/habits/{$habitId}")
            ->assertOk();

        $this->assertDatabaseMissing('habits', ['id' => $habitId]);
    }

    public function test_habit_validation_rejects_invalid_frequency_payload(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->postJson('/api/habits', [
            'name' => '',
            'frequency_type' => 'specific_days',
            'target_days' => [],
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'target_days']);

        $this->actingAs($user)->postJson('/api/habits', [
            'name' => 'Minum Air',
            'frequency_type' => 'weekly_target',
            'target_per_week' => 9,
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['target_per_week']);
    }

    public function test_user_cannot_access_or_modify_another_users_habit(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();

        $habit = Habit::create([
            'user_id' => $owner->id,
            'name' => 'Jurnal Malam',
            'frequency_type' => 'daily',
        ]);

        $this->actingAs($other)->getJson("/api/habits/{$habit->id}")->assertForbidden();
        $this->actingAs($other)->putJson("/api/habits/{$habit->id}", [
            'name' => 'Dibajak',
            'frequency_type' => 'daily',
        ])->assertForbidden();
        $this->actingAs($other)->patchJson("/api/habits/{$habit->id}/archive")->assertForbidden();
        $this->actingAs($other)->deleteJson("/api/habits/{$habit->id}")->assertForbidden();
    }
}
