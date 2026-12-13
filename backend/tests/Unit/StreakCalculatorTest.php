<?php

namespace Tests\Unit;

use App\Models\Habit;
use App\Models\HabitSchedule;
use App\Services\StreakCalculator;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Tests\TestCase;

class StreakCalculatorTest extends TestCase
{
    private StreakCalculator $calculator;

    protected function setUp(): void
    {
        parent::setUp();
        $this->calculator = new StreakCalculator();
    }

    public function test_daily_streak_keeps_running_if_today_not_checked_yet_and_tracks_best_streak(): void
    {
        $habit = new Habit(['frequency_type' => 'daily']);
        $habit->setRelation('schedules', new Collection());

        // Hari ini: 2026-12-08 (belum check-in), kemarin & lusa selesai (2 hari berturut),
        // sebelumnya sempat putus, lalu ada 4 hari berturut-turut di bulan November.
        $today = Carbon::create(2026, 12, 8, 0, 0, 0, 'Asia/Jakarta');
        $dates = [
            '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13',
            '2026-12-06', '2026-12-07',
        ];

        $result = $this->calculator->calculate($habit, $dates, $today);

        $this->assertSame(2, $result['current_streak']);
        $this->assertSame(4, $result['best_streak']);
        $this->assertSame('days', $result['streak_unit']);
        $this->assertCount(7, $result['history_7_days']);
    }

    public function test_specific_days_streak_skips_unscheduled_days(): void
    {
        $habit = new Habit(['frequency_type' => 'specific_days']);
        $habit->setRelation('schedules', new Collection([
            new HabitSchedule(['day_of_week' => 1]), // Senin
            new HabitSchedule(['day_of_week' => 3]), // Rabu
            new HabitSchedule(['day_of_week' => 5]), // Jumat
        ]));

        // Selasa 2026-12-08 (tidak terjadwal)
        // Jadwal sebelumnya: Senin 7 Des, Jumat 4 Des, Rabu 2 Des -> 3 hari terjadwal berturut-turut
        $today = Carbon::create(2026, 12, 8, 0, 0, 0, 'Asia/Jakarta');
        $dates = ['2026-12-02', '2026-12-04', '2026-12-07'];

        $result = $this->calculator->calculate($habit, $dates, $today);

        $this->assertSame(3, $result['current_streak']);
        $this->assertSame(3, $result['best_streak']);
        $this->assertSame(100, $result['completion_rate_7d']);
    }

    public function test_weekly_target_streak_uses_monday_week_start(): void
    {
        $habit = new Habit([
            'frequency_type' => 'weekly_target',
            'target_per_week' => 2,
        ]);
        $habit->setRelation('schedules', new Collection());

        // Selasa 2026-12-08 (minggu berjalan mulai Senin 7 Des: baru 1x, belum memenuhi target 2x)
        // Minggu lalu (30 Nov - 6 Des): 2x -> terpenuhi
        // 2 minggu lalu (23 Nov - 29 Nov): 3x -> terpenuhi
        $today = Carbon::create(2026, 12, 8, 0, 0, 0, 'Asia/Jakarta');
        $dates = [
            '2026-11-23', '2026-11-25', '2026-11-28',
            '2026-12-01', '2026-12-05',
            '2026-12-08',
        ];

        $result = $this->calculator->calculate($habit, $dates, $today);

        $this->assertSame(2, $result['current_streak']);
        $this->assertSame(2, $result['best_streak']);
        $this->assertSame('weeks', $result['streak_unit']);
        $this->assertSame(1, $result['completed_days_7d']);
        $this->assertSame(2, $result['scheduled_days_7d']);
        $this->assertSame(50, $result['completion_rate_7d']);
    }
}
