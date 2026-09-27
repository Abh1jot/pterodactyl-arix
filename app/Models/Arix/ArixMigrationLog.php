<?php

namespace Pterodactyl\Models\Arix;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $migration_job_id
 * @property string $level
 * @property string|null $stage
 * @property string $message
 * @property string|null $context
 * @property \Carbon\Carbon $created_at
 */
class ArixMigrationLog extends Model
{
    protected $table = 'arix_migration_logs';

    public $timestamps = false;

    protected $fillable = [
        'migration_job_id',
        'level',
        'stage',
        'message',
        'context',
    ];

    protected $casts = [
        'created_at' => 'datetime',
    ];

    public function job(): BelongsTo
    {
        return $this->belongsTo(ArixMigrationJob::class, 'migration_job_id');
    }
}
