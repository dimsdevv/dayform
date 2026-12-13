<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Habit;
use App\Services\StreakCalculator;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CheckinController extends Controller
{
    public function __construct(
        private readonly StreakCalculator $streakCalculator
    ) {}

    public function today(Request $request): JsonResponse
    {
        $user = $request->user();
        $today = $user->todayInTimezone();
        $todayStr = $today->format('Y-m-d');

        $activeHabits = $user->habits()
            ->whereNull('archived_at')
            ->with(['schedules', 'logs' => fn ($q) => $q->orderBy('completed_date')])
            ->latest()
            ->get();

        $dueHabits = $activeHabits
            ->filter(fn (Habit $habit) => $habit->isScheduledOn($today))
            ->values()
            ->map(function (Habit $habit) use ($today, $todayStr) {
                $dates = $habit->logs->pluck('completed_date');
                $isCompletedToday = $dates->contains(
                    fn ($d) => ($d instanceof Carbon ? $d->format('Y-m-d') : substr((string) $d, 0, 10)) === $todayStr
                );
                $stats = $this->streakCalculator->calculate($habit, $dates, $today);

                return [
                    'habit' => $habit->makeHidden('logs'),
                    'is_completed_today' => $isCompletedToday,
                    'stats' => $stats,
                ];
            });

        $total = $dueHabits->count();
        $completed = $dueHabits->where('is_completed_today', true)->count();

        return response()->json([
            'date' => $todayStr,
            'timezone' => $user->timezone,
            'summary' => [
                'total' => $total,
                'completed' => $completed,
                'percentage' => $total > 0 ? (int) round(($completed / $total) * 100) : 0,
            ],
            'habits' => $dueHabits,
        ]);
    }

    public function toggle(Request $request, Habit $habit): JsonResponse
    {
        if ($habit->user_id !== $request->user()->id) {
            abort(403, 'Anda tidak memiliki akses ke kebiasaan ini.');
        }

        if ($habit->isArchived()) {
            return response()->json([
                'message' => 'Kebiasaan yang diarsipkan tidak dapat di-check-in. Pulihkan terlebih dahulu.',
            ], 422);
        }

        $validated = $request->validate([
            'date' => ['nullable', 'date_format:Y-m-d'],
            'note' => ['nullable', 'string', 'max:255'],
        ], [
            'date.date_format' => 'Format tanggal harus YYYY-MM-DD.',
        ]);

        $today = $request->user()->todayInTimezone();
        $targetDate = isset($validated['date'])
            ? Carbon::createFromFormat('Y-m-d', $validated['date'], $today->timezone)->startOfDay()
            : $today->copy();

        $minAllowedDate = $today->copy()->subDays(7);

        if ($targetDate->greaterThan($today)) {
            return response()->json([
                'message' => 'Tidak dapat check-in untuk tanggal masa depan.',
                'errors' => ['date' => ['Tidak dapat check-in untuk tanggal masa depan.']],
            ], 422);
        }

        if ($targetDate->lessThan($minAllowedDate)) {
            return response()->json([
                'message' => 'Check-in hanya dapat diubah maksimal 7 hari ke belakang.',
                'errors' => ['date' => ['Check-in hanya dapat diubah maksimal 7 hari ke belakang.']],
            ], 422);
        }

        $dateStr = $targetDate->format('Y-m-d');
        $existingLog = $habit->logs()->whereDate('completed_date', $dateStr)->first();

        if ($existingLog) {
            $existingLog->delete();
            $completed = false;
            $message = 'Check-in berhasil dibatalkan.';
        } else {
            $habit->logs()->create([
                'completed_date' => $dateStr,
                'note' => $validated['note'] ?? null,
            ]);
            $completed = true;
            $message = 'Check-in berhasil dicatat.';
        }

        $habit->load(['schedules', 'logs' => fn ($q) => $q->orderBy('completed_date')]);
        $stats = $this->streakCalculator->calculate(
            $habit,
            $habit->logs->pluck('completed_date'),
            $today
        );

        return response()->json([
            'message' => $message,
            'date' => $dateStr,
            'completed' => $completed,
            'stats' => $stats,
        ]);
    }
}
