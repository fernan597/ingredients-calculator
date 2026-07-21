<?php

namespace App\Http\Controllers;

use App\Models\CalculationHistory;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class CalculationHistoryController extends Controller
{
    public function index(Request $request)
    {
        $histories = Auth::user()
            ->calculationHistories()
            ->latest()
            ->get()
            ->map(fn (CalculationHistory $history) => [
                'id' => $history->id,
                'created_at' => $history->created_at->format('Y-m-d H:i'),
                'meals' => $history->meals,
                'summary' => $history->summary,
            ]);

        return response()->json(['histories' => $histories]);
    }

    public function show(CalculationHistory $calculationHistory)
    {
        abort_unless(Auth::id() === $calculationHistory->user_id, 403);

        return response()->json([
            'history' => [
                'id' => $calculationHistory->id,
                'created_at' => $calculationHistory->created_at->format('Y-m-d H:i'),
                'meals' => $calculationHistory->meals,
                'summary' => $calculationHistory->summary,
            ],
        ]);
    }
}
