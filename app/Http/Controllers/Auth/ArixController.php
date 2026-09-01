<?php

namespace Pterodactyl\Http\Controllers\Auth;

use Illuminate\Http\JsonResponse;

class ArixController extends AbstractLoginController
{
    public function index(): JsonResponse
    {
        return response()->json([
            'status' => 'active',
            'theme'  => 'Azion',
            'author' => 'Azion',
            'version' => config('app.arix', '2.0.7'),
        ]);
    }
}