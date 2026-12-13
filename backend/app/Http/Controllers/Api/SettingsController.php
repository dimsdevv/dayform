<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingsController extends Controller
{
    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:100'],
            'timezone' => ['required', 'string', 'timezone'],
            'locale' => ['required', 'string', 'in:id,en'],
        ], [
            'name.required' => 'Nama lengkap wajib diisi.',
            'name.min' => 'Nama lengkap minimal 2 karakter.',
            'timezone.required' => 'Zona waktu wajib dipilih.',
            'timezone.timezone' => 'Zona waktu tidak valid.',
            'locale.required' => 'Bahasa wajib dipilih.',
            'locale.in' => 'Pilihan bahasa hanya mendukung id atau en.',
        ]);

        $user = $request->user();
        $user->update($validated);

        return response()->json([
            'message' => 'Pengaturan akun berhasil diperbarui.',
            'user' => $user->fresh(),
        ]);
    }
}
