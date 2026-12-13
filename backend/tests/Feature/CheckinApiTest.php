<?php

namespace Tests\Feature;

use App\Models\Habit;
use App\Models\HabitSchedule;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CheckinApiTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_today_endpoint_respects_user_timezone_and_schedule(): void
    {
        // Set waktu UTC: 2026-12-08 20:00 UTC
        // Di Asia/Jakarta (+7) -> Rabu 2026-12-09 03:00 (dayOfWeekIso = 3)
        // Di America/New_York (-5) -> Selasa 2026-12-08 15:00 (dayOfWeekIso = 2)
        Carbon::setTestNow(Carbon::create(2026, 12, 8, 20, 0, 0, 'UTC'));

        $jakartaUser = User::factory()->create(['timezone' => 'Asia/Jakarta']);
        $nyUser = User::factory()->create(['timezone' => 'America/New_York']);

        // Habit khusus hari Rabu (3)
        $wedHabit = Habit::create([
            'user_id' => $jakartaUser->id,
            'name' => 'Belajar Laravel',
            'frequency_type' => 'specific_days',
        ]);
        HabitSchedule::create(['habit_id' => $wedHabit->id, 'day_of_week' => 3]);

        // Habit khusus hari Rabu (3) untuk user NY (sekarang masih Selasa di NY, jadi tidak tampil)
        $nyWedHabit = Habit::create([
            'user_id' => $nyUser->id,
            'name' => 'Gym Rabu',
            'frequency_type' => 'specific_days',
        ]);
        HabitSchedule::create(['habit_id' => $nyWedHabit->id, 'day_of_week' => 3]);

        $this->actingAs($jakartaUser)
            ->getJson('/api/today')
            ->assertOk()
            ->assertJsonPath('date', '2026-12-09')
            ->assertJsonCount(1, 'habits');

        $this->actingAs($nyUser)
            ->getJson('/api/today')
            ->assertOk()
            ->assertJsonPath('date', '2026-12-08')
            ->assertJsonCount(0, 'habits');
    }

    public function test_user_can_toggle_today_and_backfill_up_to_7_days(): void
    {
        Carbon::setTestNow(Carbon::create(2026, 12, 8, 10, 0, 0, 'Asia/Jakarta'));

        $user = User::factory()->create(['timezone' => 'Asia/Jakarta']);
        $habit = Habit::create([
            'user_id' => $user->id,
            'name' => 'Baca Buku',
            'frequency_type' => 'daily',
        ]);

        // Check-in hari ini
        $this->actingAs($user)
            ->postJson("/api/habits/{$habit->id}/checkin")
            ->assertOk()
            ->assertJsonPath('completed', true)
            ->assertJsonPath('date', '2026-12-08')
            ->assertJsonPath('stats.current_streak', 1);

        // Toggle ulang -> membatalkan check-in
        $this->actingAs($user)
            ->postJson("/api/habits/{$habit->id}/checkin")
            ->assertOk()
            ->assertJsonPath('completed', false)
            ->assertJsonPath('stats.current_streak', 0);

        // Backfill 7 hari ke belakang (2026-12-01) -> diizinkan
        $this->actingAs($user)
            ->postJson("/api/habits/{$habit->id}/checkin", ['date' => '2026-12-01'])
            ->assertOk()
            ->assertJsonPath('completed', true)
            ->assertJsonPath('date', '2026-12-01');

        // Backfill 8 hari ke belakang (2026-11-30) -> ditolak 422
        $this->actingAs($user)
            ->postJson("/api/habits/{$habit->id}/checkin", ['date' => '2026-11-30'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['date']);

        // Tanggal masa depan (2026-12-09) -> ditolak 422
        $this->actingAs($user)
            ->postJson("/api/habits/{$habit->id}/checkin", ['date' => '2026-12-09'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['date']);
    }

    public function test_archived_habit_cannot_be_checked_in_and_other_user_is_forbidden(): void
    {
        $owner = User::factory()->create(['timezone' => 'Asia/Jakarta']);
        $other = User::factory()->create(['timezone' => 'Asia/Jakarta']);

        $habit = Habit::create([
            'user_id' => $owner->id,
            'name' => 'Meditasi',
            'frequency_type' => 'daily',
            'archived_at' => now(),
        ]);

        $this->actingAs($owner)
            ->postJson("/api/habits/{$habit->id}/checkin")
            ->assertStatus(422);

        $this->actingAs($other)
            ->postJson("/api/habits/{$habit->id}/checkin")
            ->assertForbidden();
    }
}
