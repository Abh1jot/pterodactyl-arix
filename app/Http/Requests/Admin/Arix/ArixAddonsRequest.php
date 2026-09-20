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

            'arix:properties_enabled' => 'required|in:true,false',
            'arix:properties_all_minecraft' => 'required|in:true,false',
            'arix:properties_eggs' => 'nullable|array',
            'arix:properties_eggs.*' => 'numeric',

            'arix:server_icon_enabled' => 'required|in:true,false',
            'arix:server_icon_all_minecraft' => 'required|in:true,false',
            'arix:server_icon_eggs' => 'nullable|array',
            'arix:server_icon_eggs.*' => 'numeric',

            'arix:crossplay_enabled' => 'required|in:true,false',
            'arix:crossplay_all_minecraft' => 'required|in:true,false',
            'arix:crossplay_eggs' => 'nullable|array',
            'arix:crossplay_eggs.*' => 'numeric',

            'arix:env_enabled' => 'required|in:true,false',
            'arix:env_all_bots' => 'required|in:true,false',
            'arix:env_eggs' => 'nullable|array',
            'arix:env_eggs.*' => 'numeric',

            'arix:packages_enabled' => 'required|in:true,false',
            'arix:packages_all_bots' => 'required|in:true,false',
            'arix:packages_eggs' => 'nullable|array',
            'arix:packages_eggs.*' => 'numeric',

            'arix:bot_templates_enabled' => 'required|in:true,false',
            'arix:bot_templates_all_bots' => 'required|in:true,false',
            'arix:bot_templates_eggs' => 'nullable|array',
            'arix:bot_templates_eggs.*' => 'numeric',

            'arix:git_enabled' => 'required|in:true,false',
            'arix:git_all_bots' => 'required|in:true,false',
            'arix:git_eggs' => 'nullable|array',
            'arix:git_eggs.*' => 'numeric',
        ];
    }
}
