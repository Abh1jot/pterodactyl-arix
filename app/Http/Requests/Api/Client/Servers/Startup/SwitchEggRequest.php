<?php

namespace Pterodactyl\Http\Requests\Api\Client\Servers\Startup;

use Pterodactyl\Models\Permission;
use Pterodactyl\Http\Requests\Api\Client\ClientApiRequest;

class SwitchEggRequest extends ClientApiRequest
{
    public function permission(): string
    {
        return Permission::ACTION_STARTUP_UPDATE;
    }

    public function rules(): array
    {
        return [
            'software' => 'required|string',
            'egg_id' => 'nullable|integer',
            'version' => 'nullable|string|max:100',
            'jarfile' => 'nullable|string|max:100',
            'dl_path' => 'nullable|string',
        ];
    }
}
