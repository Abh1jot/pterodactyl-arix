<?php

namespace Pterodactyl\Services\Arix;

use Pterodactyl\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

class RecipientResolverService
{
    /**
     * Build the query for recipient users based on the specified targeting criteria.
     */
    public function getQuery(string $targetType, array $filters = [], bool $excludeAdmins = false): Builder
    {
        $query = User::query();

        if ($excludeAdmins) {
            $query->where('root_admin', false);
        }

        switch ($targetType) {
            case 'has_server':
                $query->whereHas('servers');
                break;

            case 'nodes':
                $nodeIds = array_filter(array_map('intval', $filters['node_ids'] ?? []));
                if (!empty($nodeIds)) {
                    $query->whereHas('servers', function ($q) use ($nodeIds) {
                        $q->whereIn('node_id', $nodeIds);
                    });
                } else {
                    $query->whereHas('servers');
                }
                break;

            case 'eggs':
                $eggIds = array_filter(array_map('intval', $filters['egg_ids'] ?? []));
                if (!empty($eggIds)) {
                    $query->whereHas('servers', function ($q) use ($eggIds) {
                        $q->whereIn('egg_id', $eggIds);
                    });
                } else {
                    $query->whereHas('servers');
                }
                break;

            case 'all':
            default:
                // Targets all registered panel users
                break;
        }

        return $query;
    }

    /**
     * Count the total number of unique users matching the criteria.
     */
    public function count(string $targetType, array $filters = [], bool $excludeAdmins = false): int
    {
        return $this->getQuery($targetType, $filters, $excludeAdmins)->count();
    }

    /**
     * Resolve users with server count eager loaded.
     */
    public function resolve(string $targetType, array $filters = [], bool $excludeAdmins = false): Collection
    {
        return $this->getQuery($targetType, $filters, $excludeAdmins)
            ->withCount('servers')
            ->get();
    }
}
