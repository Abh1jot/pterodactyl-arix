<?php

namespace Pterodactyl\Models\Arix;

use Pterodactyl\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property string $subject
 * @property string|null $sender_name
 * @property string|null $reply_to
 * @property string $target_type
 * @property string|null $target_filters
 * @property int $total_recipients
 * @property int $sent_count
 * @property int $failed_count
 * @property string $status
 * @property string|null $error_log
 * @property int|null $sent_by_user_id
 * @property \Carbon\Carbon $created_at
 * @property \Carbon\Carbon $updated_at
 * @property \Pterodactyl\Models\User|null $sender
 */
class ArixMailCampaign extends Model
{
    protected $table = 'arix_mail_campaigns';

    protected $fillable = [
        'subject',
        'sender_name',
        'reply_to',
        'target_type',
        'target_filters',
        'total_recipients',
        'sent_count',
        'failed_count',
        'status',
        'error_log',
        'sent_by_user_id',
    ];

    protected $casts = [
        'target_filters'   => 'array',
        'total_recipients' => 'integer',
        'sent_count'       => 'integer',
        'failed_count'     => 'integer',
    ];

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sent_by_user_id');
    }
}
