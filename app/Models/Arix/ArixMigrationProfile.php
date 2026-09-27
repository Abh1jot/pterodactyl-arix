<?php

namespace Pterodactyl\Models\Arix;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property string $name
 * @property string $source_url
 * @property string $source_api_key
 * @property string $dest_url
 * @property string $dest_api_key
 * @property int $created_by
 * @property \Carbon\Carbon $created_at
 * @property \Carbon\Carbon $updated_at
 */
class ArixMigrationProfile extends Model
{
    protected $table = 'arix_migration_profiles';

    protected $fillable = [
        'name',
        'source_url',
        'source_api_key',
        'dest_url',
        'dest_api_key',
        'created_by',
    ];

    protected $hidden = [
        'source_api_key',
        'dest_api_key',
    ];

    public function jobs(): HasMany
    {
        return $this->hasMany(ArixMigrationJob::class, 'profile_id');
    }
}
