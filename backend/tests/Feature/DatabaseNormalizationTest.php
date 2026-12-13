<?php

namespace Tests\Feature;

use App\Models\Habit;
use App\Models\HabitLog;
use App\Models\HabitSchedule;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DatabaseNormalizationTest extends TestCase
{
    use RefreshDatabase;

    public function test_habit_schedules_enforces_1nf_unique_day_per_habit(): void
    {
        $user = User::factory()->create();
        $habit = Habit::create([
            'user_id' => $user->id,
            'name' => 'Olahraga Pagi',
            'frequency_type' => 'specific_days',
        ]);

        HabitSchedule::create(['habit_id' => $habit->id, 'day_of_week' => 1]);
        HabitSchedule::create(['habit_id' => $habit->id, 'day_of_week' => 3]);

        $this->assertEquals([1, 3], $habit->fresh('schedules')->target_days);

        $this->expectException(QueryException::class);
        HabitSchedule::create(['habit_id' => $habit->id, 'day_of_week' => 1]);
    }

    public function test_habit_logs_enforces_unique_checkin_per_habit_and_date(): void
    {
        $user = User::factory()->create();
        $habit = Habit::create([
            'user_id' => $user->id,
            'name' => 'Baca Buku',
            'frequency_type' => 'daily',
        ]);

        HabitLog::create([
            'habit_id' => $habit->id,
            'completed_date' => '2026-12-08',
        ]);

        $this->expectException(QueryException::class);
        HabitLog::create([
            'habit_id' => $habit->id,
            'completed_date' => '2026-12-08',
        ]);
    }

    public function test_deleting_user_cascades_to_habits_schedules_and_logs(): void
    {
        $user = User::factory()->create();
        $habit = Habit::create([
            'user_id' => $user->id,
            'name' => 'Meditasi',
            'frequency_type' => 'specific_days',
        ]);

        HabitSchedule::create(['habit_id' => $habit->id, 'day_of_week' => 5]);
        HabitLog::create([
            'habit_id' => $habit->id,
            'completed_date' => '2026-12-08',
        ]);

        $user->delete();

        $this->assertDatabaseCount('users', 0);
        $this->assertDatabaseCount('habits', 0);
        $this->assertDatabaseCount('habit_schedules', 0);
        $this->assertDatabaseCount('habit_logs', 0);
    }
}
