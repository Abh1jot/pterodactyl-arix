<?php

namespace Pterodactyl\Models\Arix;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $name
 * @property string|null $description
 * @property string $subject
 * @property string $content_html
 * @property \Carbon\Carbon $created_at
 * @property \Carbon\Carbon $updated_at
 */
class ArixMailTemplate extends Model
{
    protected $table = 'arix_mail_templates';

    protected $fillable = [
        'name',
        'description',
        'subject',
        'content_html',
    ];
}
