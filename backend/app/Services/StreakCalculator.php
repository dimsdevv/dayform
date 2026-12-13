<?php

namespace App\Services;

use App\Models\Habit;
use Carbon\Carbon;
use Illuminate\Support\Collection;

class StreakCalculator
{
    /**
     * Menghitung current_streak, best_streak, dan ringkasan 7 hari terakhir.
     *
     * @param  Habit  $habit
     * @param  Collection<int, string>|array<int, string>  $completedDates  Format Y-m-d
     * @param  Carbon  $today  Tanggal hari ini di zona waktu lokal user (startOfDay)
     * @return array<string, mixed>
     */
    public function calculate(Habit $habit, Collection|array $completedDates, Carbon $today): array
    {
        $today = $today->copy()->startOfDay();
        $dates = collect($completedDates)
            ->map(fn ($d) => $d instanceof Carbon ? $d->format('Y-m-d') : substr((string) $d, 0, 10))
            ->unique()
            ->sort()
            ->values();

        if ($habit->frequency_type === 'weekly_target') {
            $streaks = $this->calculateWeeklyStreak($habit, $dates, $today);
        } else {
            $streaks = $this->calculateDailyStreak($habit, $dates, $today);
        }

        $sevenDays = $this->buildSevenDaysSummary($habit, $dates, $today);

        return [
            'current_streak' => $streaks['current_streak'],
            'best_streak' => $streaks['best_streak'],
            'streak_unit' => $habit->frequency_type === 'weekly_target' ? 'weeks' : 'days',
            'completed_days_7d' => $sevenDays['completed_days_7d'],
            'scheduled_days_7d' => $sevenDays['scheduled_days_7d'],
            'completion_rate_7d' => $sevenDays['completion_rate_7d'],
            'history_7_days' => $sevenDays['history_7_days'],
        ];
    }

    private function calculateDailyStreak(Habit $habit, Collection $dates, Carbon $today): array
    {
        if ($dates->isEmpty()) {
            return ['current_streak' => 0, 'best_streak' => 0];
        }

        $completedSet = array_flip($dates->all());
        $earliestDate = Carbon::parse($dates->first(), $today->timezone)->startOfDay();

        // Current streak: jika hari ini terjadwal & sudah selesai, mulai dari hari ini;
        // jika belum selesai hari ini, cek mulai dari kemarin agar streak berjalan tidak langsung putus sebelum hari berakhir.
        $cursor = $today->copy();
        $todayKey = $today->format('Y-m-d');
        if (! $habit->isScheduledOn($today) || ! isset($completedSet[$todayKey])) {
            $cursor->subDay();
        }

        $currentStreak = 0;
        while ($cursor->greaterThanOrEqualTo($earliestDate)) {
            if (! $habit->isScheduledOn($cursor)) {
                $cursor->subDay();
                continue;
            }

            if (isset($completedSet[$cursor->format('Y-m-d')])) {
                $currentStreak++;
                $cursor->subDay();
            } else {
                break;
            }
        }

        // Best streak: iterasi maju dari log pertama sampai hari ini
        $bestStreak = 0;
        $running = 0;
        $scan = $earliestDate->copy();
        while ($scan->lessThanOrEqualTo($today)) {
            if (! $habit->isScheduledOn($scan)) {
                $scan->addDay();
                continue;
            }

            if (isset($completedSet[$scan->format('Y-m-d')])) {
                $running++;
                if ($running > $bestStreak) {
                    $bestStreak = $running;
                }
            } else {
                $running = 0;
            }

            $scan->addDay();
        }

        return [
            'current_streak' => $currentStreak,
            'best_streak' => max($bestStreak, $currentStreak),
        ];
    }

    private function calculateWeeklyStreak(Habit $habit, Collection $dates, Carbon $today): array
    {
        if ($dates->isEmpty()) {
            return ['current_streak' => 0, 'best_streak' => 0];
        }

        $target = max(1, (int) ($habit->target_per_week ?? 1));
        $weekCounts = [];

        foreach ($dates as $dateStr) {
            $weekStart = Carbon::parse($dateStr, $today->timezone)
                ->startOfWeek(Carbon::MONDAY)
                ->format('Y-m-d');
            $weekCounts[$weekStart] = ($weekCounts[$weekStart] ?? 0) + 1;
        }

        $currentWeekStart = $today->copy()->startOfWeek(Carbon::MONDAY);
        $earliestWeekStart = Carbon::parse($dates->first(), $today->timezone)->startOfWeek(Carbon::MONDAY);

        $cursor = $currentWeekStart->copy();
        if (($weekCounts[$currentWeekStart->format('Y-m-d')] ?? 0) < $target) {
            $cursor->subWeek();
        }

        $currentStreak = 0;
        while ($cursor->greaterThanOrEqualTo($earliestWeekStart)) {
            if (($weekCounts[$cursor->format('Y-m-d')] ?? 0) >= $target) {
                $currentStreak++;
                $cursor->subWeek();
            } else {
                break;
            }
        }

        $bestStreak = 0;
        $running = 0;
        $scan = $earliestWeekStart->copy();
        while ($scan->lessThanOrEqualTo($currentWeekStart)) {
            if (($weekCounts[$scan->format('Y-m-d')] ?? 0) >= $target) {
                $running++;
                if ($running > $bestStreak) {
                    $bestStreak = $running;
                }
            } else {
                $running = 0;
            }

            $scan->addWeek();
        }

        return [
            'current_streak' => $currentStreak,
            'best_streak' => max($bestStreak, $currentStreak),
        ];
    }

    private function buildSevenDaysSummary(Habit $habit, Collection $dates, Carbon $today): array
    {
        $completedSet = array_flip($dates->all());
        $history = [];
        $completedCount = 0;
        $scheduledCount = 0;

        for ($i = 6; $i >= 0; $i--) {
            $day = $today->copy()->subDays($i);
            $dateKey = $day->format('Y-m-d');
            $isScheduled = $habit->isScheduledOn($day);
            $isCompleted = isset($completedSet[$dateKey]);

            if ($isScheduled) {
                $scheduledCount++;
                if ($isCompleted) {
                    $completedCount++;
                }
            }

            $history[] = [
                'date' => $dateKey,
                'day_of_week' => $day->dayOfWeekIso,
                'is_scheduled' => $isScheduled,
                'is_completed' => $isCompleted,
                'is_today' => $i === 0,
            ];
        }

        if ($habit->frequency_type === 'weekly_target') {
            $weekStart = $today->copy()->startOfWeek(Carbon::MONDAY);
            $completedThisWeek = $dates->filter(function ($dateStr) use ($weekStart, $today) {
                $d = Carbon::parse($dateStr, $today->timezone)->startOfDay();
                return $d->greaterThanOrEqualTo($weekStart) && $d->lessThanOrEqualTo($today);
            })->count();

            $target = max(1, (int) ($habit->target_per_week ?? 1));
            $rate = min(100, (int) round(($completedThisWeek / $target) * 100));

            return [
                'completed_days_7d' => $completedThisWeek,
                'scheduled_days_7d' => $target,
                'completion_rate_7d' => $rate,
                'history_7_days' => $history,
            ];
        }

        $rate = $scheduledCount > 0
            ? min(100, (int) round(($completedCount / $scheduledCount) * 100))
            : 0;

        return [
            'completed_days_7d' => $completedCount,
            'scheduled_days_7d' => $scheduledCount,
            'completion_rate_7d' => $rate,
            'history_7_days' => $history,
        ];
    }
}
