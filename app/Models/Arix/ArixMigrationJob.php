<?php

namespace Pterodactyl\Models\Arix;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $profile_id
 * @property string $source_server_id
 * @property string|null $source_server_uuid
 * @property string|null $source_server_name
 * @property string|null $source_server_external_id
 * @property string|null $dest_server_id
 * @property string|null $dest_server_uuid
 * @property string|null $dest_user_id
 * @property string|null $dest_user_email
 * @property string|null $dest_user_temp_password
 * @property string $status
 * @property string|null $current_stage
 * @property int $queue_position
 * @property string|null $source_checksum
 * @property string|null $dest_checksum
 * @property int $source_size_bytes
 * @property int $dest_size_bytes
 * @property string|null $error_message
 * @property string|null $migration_report
 * @property int $initiated_by
 * @property \Carbon\Carbon|null $started_at
 * @property \Carbon\Carbon|null $completed_at
 * @property \Carbon\Carbon $created_at
 * @property \Carbon\Carbon $updated_at
 */
class ArixMigrationJob extends Model
{
    protected $table = 'arix_migration_jobs';

    protected $fillable = [
        'profile_id',
        'source_server_id',
        'source_server_uuid',
        'source_server_name',
        'source_server_external_id',
        'dest_server_id',
        'dest_server_uuid',
        'dest_user_id',
        'dest_user_email',
        'dest_user_temp_password',
        'status',
        'current_stage',
        'queue_position',
        'source_checksum',
        'dest_checksum',
        'source_size_bytes',
        'dest_size_bytes',
        'error_message',
        'migration_report',
        'initiated_by',
        'started_at',
        'completed_at',
    ];

    protected $casts = [
        'source_size_bytes' => 'integer',
        'dest_size_bytes' => 'integer',
        'queue_position' => 'integer',
        'started_at' => 'datetime',
        'completed_at' => 'datetime',
    ];

    protected $hidden = [
        'dest_user_temp_password',
    ];

    // Status constants
    const STATUS_QUEUED = 'queued';
    const STATUS_RUNNING = 'running';
    const STATUS_COMPLETED = 'completed';
    const STATUS_FAILED = 'failed';
    const STATUS_CANCELLED = 'cancelled';

    // Stage constants
    const STAGE_VALIDATE = 'validate';
    const STAGE_CREATE_USER = 'create_user';
    const STAGE_CREATE_SERVER = 'create_server';
    const STAGE_STOP_SOURCE = 'stop_source';
    const STAGE_CREATE_ARCHIVE = 'create_archive';
    const STAGE_TRANSFER_FILES = 'transfer_files';
    const STAGE_EXTRACT = 'extract';
    const STAGE_VERIFY = 'verify';
    const STAGE_START_DEST = 'start_dest';
    const STAGE_MARK_MIGRATED = 'mark_migrated';
    const STAGE_DONE = 'done';

    public function profile(): BelongsTo
    {
        return $this->belongsTo(ArixMigrationProfile::class, 'profile_id');
    }

    public function logs(): HasMany
    {
        return $this->hasMany(ArixMigrationLog::class, 'migration_job_id')->orderBy('created_at');
    }

    public function isFailed(): bool
    {
        return $this->status === self::STATUS_FAILED;
    }

    public function isCompleted(): bool
    {
        return $this->status === self::STATUS_COMPLETED;
    }

    public function isRunning(): bool
    {
        return $this->status === self::STATUS_RUNNING;
    }

    public function checksumMatch(): bool
    {
        return !empty($this->source_checksum)
            && !empty($this->dest_checksum)
            && $this->source_checksum === $this->dest_checksum;
    }
}
