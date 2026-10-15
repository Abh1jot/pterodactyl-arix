<?php

namespace Pterodactyl\Http\Requests\Api\Application\Servers;

use Pterodactyl\Services\Acl\Api\AdminAcl;
use Pterodactyl\Http\Requests\Api\Application\ApplicationApiRequest;

class SetServerSuspensionRequest extends ApplicationApiRequest
{
    protected ?string $resource = AdminAcl::RESOURCE_SERVERS;

    protected int $permission = AdminAcl::WRITE;

    public function rules(): array
    {
        return [
            'suspension_date' => 'nullable|date',
            'deletion_days' => 'nullable|integer|min:0|max:365',
            'billing_url' => 'nullable|string|max:500',
            'paymenter_service_id' => 'nullable|integer',
        ];
    }
}
