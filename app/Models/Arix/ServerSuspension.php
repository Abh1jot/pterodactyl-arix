<?php

namespace Pterodactyl\Models\Arix;

use Carbon\Carbon;
use Pterodactyl\Models\Server;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $server_id
 * @property \Carbon\Carbon|null $suspension_date
 * @property \Carbon\Carbon|null $suspended_at
 * @property bool $auto_suspended
 * @property int|null $deletion_days
 * @property bool $notified
 * @property bool $auto_deleted
 * @property bool $deletion_notified
 * @property string|null $billing_url
 * @property int|null $paymenter_service_id
 * @property \Carbon\Carbon $created_at
 * @property \Carbon\Carbon $updated_at
 * @property Server $server
 */
class ServerSuspension extends Model
{
    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'server_suspensions';

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'server_id',
        'suspension_date',
        'suspended_at',
        'auto_suspended',
        'deletion_days',
        'notified',
        'auto_deleted',
        'deletion_notified',
        'billing_url',
        'paymenter_service_id',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'server_id' => 'integer',
        'suspension_date' => 'datetime',
        'suspended_at' => 'datetime',
        'auto_suspended' => 'boolean',
        'deletion_days' => 'integer',
        'notified' => 'boolean',
        'auto_deleted' => 'boolean',
        'deletion_notified' => 'boolean',
        'paymenter_service_id' => 'integer',
    ];

    /**
     * Get the server associated with the suspension record.
     */
    public function server(): BelongsTo
    {
        return $this->belongsTo(Server::class, 'server_id');
    }

    /**
     * Determine if the suspension date has passed.
     */
    public function isExpired(): bool
    {
        return $this->suspension_date !== null && $this->suspension_date->isPast();
    }

    /**
     * Determine the effective grace days before deletion for this server.
     */
    public function getEffectiveDeletionDays(): int
    {
        if ($this->deletion_days !== null) {
            return (int) $this->deletion_days;
        }

        return (int) config('arix.suspension.deletion_days', 7);
    }

    /**
     * Calculate the scheduled deletion date.
     */
    public function getScheduledDeletionDate(): ?Carbon
    {
        $days = $this->getEffectiveDeletionDays();

        // If deletion is disabled (days <= 0), no scheduled deletion
        if ($days <= 0) {
            return null;
        }

        if ($this->suspended_at !== null) {
            return $this->suspended_at->copy()->addDays($days);
        }

        if ($this->suspension_date !== null) {
            return $this->suspension_date->copy()->addDays($days);
        }

        return null;
    }

    /**
     * Calculate remaining days until suspension occurs.
     */
    public function daysUntilSuspension(): ?int
    {
        if ($this->suspension_date === null) {
            return null;
        }

        if ($this->suspension_date->isPast()) {
            return 0;
        }

        return (int) ceil(Carbon::now()->floatDiffInDays($this->suspension_date, false));
    }

    /**
     * Calculate remaining days until permanent deletion occurs.
     */
    public function daysUntilDeletion(): ?int
    {
        $deletionDate = $this->getScheduledDeletionDate();

        if ($deletionDate === null) {
            return null;
        }

        if ($deletionDate->isPast()) {
            return 0;
        }

        return (int) ceil(Carbon::now()->floatDiffInDays($deletionDate, false));
    }
}
