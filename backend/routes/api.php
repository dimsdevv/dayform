<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CheckinController;
use App\Http\Controllers\Api\HabitController;
use App\Http\Controllers\Api\SettingsController;
use Illuminate\Support\Facades\Route;

Route::get('/health', function () {
    return response()->json([
        'status' => 'ok',
        'app' => 'Dayform API',
    ]);
});

Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });
});

Route::middleware('auth:sanctum')->group(function () {
    Route::put('/settings', [SettingsController::class, 'update']);

    Route::get('/today', [CheckinController::class, 'today']);

    Route::get('/habits', [HabitController::class, 'index']);
    Route::post('/habits', [HabitController::class, 'store']);
    Route::get('/habits/{habit}', [HabitController::class, 'show']);
    Route::put('/habits/{habit}', [HabitController::class, 'update']);
    Route::patch('/habits/{habit}/archive', [HabitController::class, 'archive']);
    Route::patch('/habits/{habit}/restore', [HabitController::class, 'restore']);
    Route::delete('/habits/{habit}', [HabitController::class, 'destroy']);

    Route::post('/habits/{habit}/checkin', [CheckinController::class, 'toggle']);
});
