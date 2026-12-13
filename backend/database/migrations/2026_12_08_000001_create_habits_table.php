<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('habits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name', 120);
            $table->text('description')->nullable();
            $table->string('category', 50)->default('general');
            $table->string('icon', 50)->default('sparkles');
            $table->string('color', 20)->default('blue');
            $table->enum('frequency_type', ['daily', 'specific_days', 'weekly_target'])->default('daily');
            $table->unsignedTinyInteger('target_per_week')->nullable();
            $table->timestamp('archived_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'archived_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('habits');
    }
};
