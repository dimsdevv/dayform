<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Habit extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'name',
        'description',
        'category',
        'icon',
        'color',
        'frequency_type',
        'target_per_week',
        'archived_at',
    ];

    protected $casts = [
        'target_per_week' => 'integer',
        'archived_at' => 'datetime',
    ];

    protected $appends = [
        'target_days',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function schedules(): HasMany
    {
        return $this->hasMany(HabitSchedule::class)->orderBy('day_of_week');
    }

    public function logs(): HasMany
    {
        return $this->hasMany(HabitLog::class);
    }

    public function getTargetDaysAttribute(): array
    {
        return $this->schedules
            ->pluck('day_of_week')
            ->map(fn ($day) => (int) $day)
            ->values()
            ->all();
    }

    /**
     * Menentukan apakah kebiasaan dijadwalkan pada tanggal tertentu.
     * Untuk weekly_target, kebiasaan dapat dicatat di hari apa pun dalam minggu tersebut.
     */
    public function isScheduledOn(Carbon $date): bool
    {
        if ($this->frequency_type === 'specific_days') {
            return in_array($date->dayOfWeekIso, $this->target_days, true);
        }

        return true;
    }

    public function archive(): void
    {
        $this->update(['archived_at' => now()]);
    }

    public function restore(): void
    {
        $this->update(['archived_at' => null]);
    }

    public function isArchived(): bool
    {
        return $this->archived_at !== null;
    }
}
