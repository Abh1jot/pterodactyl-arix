<?php

namespace Pterodactyl\Http\Requests\Admin\Arix;

use Pterodactyl\Http\Requests\Admin\AdminFormRequest;

class ArixSocialRequest extends AdminFormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\Rule|array|string>
     */
    public function rules(): array
    {
        return [
            'arix:socials' => 'required|array',
            'arix:socialButtons' => 'required|in:true,false',
            'arix:discordBox' => 'required|in:true,false',

            'arix:discord_client_id' => 'nullable|string',
            'arix:discord_client_secret' => 'nullable|string',
            'arix:google_client_id' => 'nullable|string',
            'arix:google_client_secret' => 'nullable|string',
            'arix:github_client_id' => 'nullable|string',
            'arix:github_client_secret' => 'nullable|string',
        ];
    }
}