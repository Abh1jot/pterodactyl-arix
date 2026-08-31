<?php

namespace Pterodactyl\Http\Requests\Admin\Arix;

use Pterodactyl\Http\Requests\Admin\AdminFormRequest;

class ArixAddonsRequest extends AdminFormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\Rule|array|string>
     */
    public function rules(): array
    {
        return [
            'arix:plugins_enabled' => 'required|in:true,false',
            'arix:plugins_all_minecraft' => 'required|in:true,false',
            'arix:plugins_eggs' => 'nullable|array',
            'arix:plugins_eggs.*' => 'numeric',

            'arix:mods_enabled' => 'required|in:true,false',
            'arix:mods_all_minecraft' => 'required|in:true,false',
            'arix:mods_eggs' => 'nullable|array',
            'arix:mods_eggs.*' => 'numeric',

            'arix:worlds_enabled' => 'required|in:true,false',
            'arix:worlds_all_minecraft' => 'required|in:true,false',
            'arix:worlds_eggs' => 'nullable|array',
            'arix:worlds_eggs.*' => 'numeric',

            'arix:vanillatweaks_enabled' => 'required|in:true,false',
            'arix:vanillatweaks_all_minecraft' => 'required|in:true,false',
            'arix:vanillatweaks_eggs' => 'nullable|array',
            'arix:vanillatweaks_eggs.*' => 'numeric',

            'arix:versions_enabled' => 'required|in:true,false',
            'arix:versions_all_minecraft' => 'required|in:true,false',
            'arix:versions_eggs' => 'nullable|array',
            'arix:versions_eggs.*' => 'numeric',

            'arix:players_enabled' => 'required|in:true,false',
            'arix:players_all_minecraft' => 'required|in:true,false',
            'arix:players_eggs' => 'nullable|array',
            'arix:players_eggs.*' => 'numeric',
        ];
    }
}
