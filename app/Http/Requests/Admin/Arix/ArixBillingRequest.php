<?php

namespace Pterodactyl\Http\Requests\Admin\Arix;

use Pterodactyl\Http\Requests\Admin\AdminFormRequest;

class ArixBillingRequest extends AdminFormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\Rule|array|string>
     */
    public function rules(): array
    {
        return [
            // Paymenter
            'arix:paymenter_enabled' => 'required|in:true,false',
            'arix:paymenter_url' => 'nullable|string|max:255',
            'arix:paymenter_api_key' => 'nullable|string|max:500',
            'arix:paymenter_renew_days' => 'required|integer|min:1|max:30',
            'arix:paymenter_console_banner' => 'required|in:true,false',
            'arix:paymenter_show_price' => 'required|in:true,false',

            // WHMCS
            'arix:whmcs_enabled' => 'required|in:true,false',
            'arix:whmcs_url' => 'nullable|string|max:255',
            'arix:whmcs_api_identifier' => 'nullable|string|max:255',
            'arix:whmcs_api_secret' => 'nullable|string|max:500',
            'arix:whmcs_currency' => 'nullable|string|max:10',
        ];
    }
}
