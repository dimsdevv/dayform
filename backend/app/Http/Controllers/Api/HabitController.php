<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Habit;
use App\Services\StreakCalculator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class HabitController extends Controller
{
    public function __construct(
        private readonly StreakCalculator $streakCalculator
    ) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $today = $user->todayInTimezone();
        $status = $request->query('status', 'active');

        $query = $user->habits()->with(['schedules', 'logs' => function ($q) {
            $q->orderBy('completed_date');
        }])->latest();

        if ($status === 'archived') {
            $query->whereNotNull('archived_at');
        } elseif ($status !== 'all') {
            $query->whereNull('archived_at');
        }

        $habits = $query->get()->map(function (Habit $habit) use ($today) {
            $stats = $this->streakCalculator->calculate(
                $habit,
                $habit->logs->pluck('completed_date'),
                $today
            );

            return [
                'habit' => $habit->makeHidden('logs'),
                'stats' => $stats,
            ];
        });

        return response()->json([
            'habits' => $habits,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validateHabit($request);

        $habit = DB::transaction(function () use ($request, $validated) {
            $habit = $request->user()->habits()->create([
                'name' => $validated['name'],
                'description' => $validated['description'] ?? null,
                'category' => $validated['category'] ?? 'general',
                'icon' => $validated['icon'] ?? 'sparkles',
                'color' => $validated['color'] ?? 'blue',
                'frequency_type' => $validated['frequency_type'],
                'target_per_week' => $validated['frequency_type'] === 'weekly_target'
                    ? (int) $validated['target_per_week']
                    : null,
            ]);

            $this->syncSchedules($habit, $validated);

            return $habit->load('schedules');
        });

        return response()->json([
            'message' => 'Kebiasaan berhasil ditambahkan.',
            'habit' => $habit,
        ], 201);
    }

    public function show(Request $request, Habit $habit): JsonResponse
    {
        $this->authorizeOwner($request, $habit);

        $habit->load(['schedules', 'logs' => fn ($q) => $q->orderBy('completed_date')]);
        $today = $request->user()->todayInTimezone();
        $stats = $this->streakCalculator->calculate(
            $habit,
            $habit->logs->pluck('completed_date'),
            $today
        );

        return response()->json([
            'habit' => $habit->makeHidden('logs'),
            'stats' => $stats,
        ]);
    }

    public function update(Request $request, Habit $habit): JsonResponse
    {
        $this->authorizeOwner($request, $habit);
        $validated = $this->validateHabit($request);

        $habit = DB::transaction(function () use ($habit, $validated) {
            $habit->update([
                'name' => $validated['name'],
                'description' => $validated['description'] ?? null,
                'category' => $validated['category'] ?? $habit->category,
                'icon' => $validated['icon'] ?? $habit->icon,
                'color' => $validated['color'] ?? $habit->color,
                'frequency_type' => $validated['frequency_type'],
                'target_per_week' => $validated['frequency_type'] === 'weekly_target'
                    ? (int) $validated['target_per_week']
                    : null,
            ]);

            $this->syncSchedules($habit, $validated);

            return $habit->fresh('schedules');
        });

        return response()->json([
            'message' => 'Kebiasaan berhasil diperbarui.',
            'habit' => $habit,
        ]);
    }

    public function archive(Request $request, Habit $habit): JsonResponse
    {
        $this->authorizeOwner($request, $habit);
        $habit->archive();

        return response()->json([
            'message' => 'Kebiasaan berhasil diarsipkan.',
            'habit' => $habit->fresh('schedules'),
        ]);
    }

    public function restore(Request $request, Habit $habit): JsonResponse
    {
        $this->authorizeOwner($request, $habit);
        $habit->restore();

        return response()->json([
            'message' => 'Kebiasaan berhasil dipulihkan.',
            'habit' => $habit->fresh('schedules'),
        ]);
    }

    public function destroy(Request $request, Habit $habit): JsonResponse
    {
        $this->authorizeOwner($request, $habit);
        $habit->delete();

        return response()->json([
            'message' => 'Kebiasaan dan riwayatnya berhasil dihapus permanen.',
        ]);
    }

    private function authorizeOwner(Request $request, Habit $habit): void
    {
        if ($habit->user_id !== $request->user()->id) {
            abort(403, 'Anda tidak memiliki akses ke kebiasaan ini.');
        }
    }

    private function validateHabit(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'description' => ['nullable', 'string', 'max:500'],
            'category' => ['nullable', 'string', 'max:50'],
            'icon' => ['nullable', 'string', 'max:50'],
            'color' => ['nullable', 'string', 'max:20'],
            'frequency_type' => ['required', Rule::in(['daily', 'specific_days', 'weekly_target'])],
            'target_days' => ['required_if:frequency_type,specific_days', 'array', 'min:1'],
            'target_days.*' => ['integer', 'between:1,7'],
            'target_per_week' => ['required_if:frequency_type,weekly_target', 'nullable', 'integer', 'between:1,7'],
        ], [
            'name.required' => 'Nama kebiasaan wajib diisi.',
            'name.min' => 'Nama kebiasaan minimal 2 karakter.',
            'frequency_type.required' => 'Jenis frekuensi wajib dipilih.',
            'frequency_type.in' => 'Jenis frekuensi tidak valid.',
            'target_days.required_if' => 'Pilih minimal 1 hari untuk jadwal hari tertentu.',
            'target_days.min' => 'Pilih minimal 1 hari.',
            'target_days.*.between' => 'Hari target harus antara 1 (Senin) sampai 7 (Minggu).',
            'target_per_week.required_if' => 'Target per minggu wajib diisi.',
            'target_per_week.between' => 'Target per minggu harus antara 1 sampai 7 kali.',
        ]);
    }

    private function syncSchedules(Habit $habit, array $validated): void
    {
        $habit->schedules()->delete();

        if ($validated['frequency_type'] === 'specific_days' && ! empty($validated['target_days'])) {
            $days = collect($validated['target_days'])
                ->map(fn ($d) => (int) $d)
                ->unique()
                ->sort()
                ->values();

            foreach ($days as $day) {
                $habit->schedules()->create(['day_of_week' => $day]);
            }
        }
    }
}
