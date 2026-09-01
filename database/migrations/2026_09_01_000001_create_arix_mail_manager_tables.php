<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Templates Table
        if (!Schema::hasTable('arix_mail_templates')) {
            Schema::create('arix_mail_templates', function (Blueprint $table) {
                $table->id();
                $table->string('name');
                $table->string('description')->nullable();
                $table->string('subject');
                $table->longText('content_html');
                $table->timestamps();
            });
        }

        // 2. Campaigns Table
        if (!Schema::hasTable('arix_mail_campaigns')) {
            Schema::create('arix_mail_campaigns', function (Blueprint $table) {
                $table->id();
                $table->string('subject');
                $table->string('sender_name')->nullable();
                $table->string('reply_to')->nullable();
                $table->string('target_type')->default('all');
                $table->text('target_filters')->nullable();
                $table->integer('total_recipients')->default(0);
                $table->integer('sent_count')->default(0);
                $table->integer('failed_count')->default(0);
                $table->string('status')->default('completed');
                $table->longText('error_log')->nullable();
                $table->unsignedInteger('sent_by_user_id')->nullable();
                $table->timestamps();
            });
        }

        // Seed starter email templates
        $starterTemplates = [
            [
                'name'         => 'Scheduled Maintenance',
                'description'  => 'Notify users about planned node or system maintenance.',
                'subject'      => 'Scheduled Maintenance Notice for {{panel_name}}',
                'content_html' => '<h2 style="color:#1e293b;margin-top:0;font-size:22px;font-weight:700;">Upcoming Scheduled Maintenance</h2>
<p style="font-size:15px;line-height:1.6;color:#475569;">Hello <strong>{{user_name}}</strong>,</p>
<p style="font-size:15px;line-height:1.6;color:#475569;">We will be performing scheduled infrastructure maintenance on our hardware nodes to improve stability and performance.</p>

<div style="background-color:#f1f5f9;border-left:4px solid #4a35cf;padding:16px;border-radius:6px;margin:20px 0;">
    <p style="margin:0 0 8px 0;font-weight:600;color:#1e293b;font-size:14px;">Maintenance Schedule:</p>
    <ul style="margin:0;padding-left:20px;color:#475569;font-size:14px;line-height:1.6;">
        <li><strong>Start Time:</strong> Scheduled within the next 24 hours</li>
        <li><strong>Expected Downtime:</strong> Approximately 15–30 minutes</li>
        <li><strong>Impact:</strong> Running game servers may temporarily restart</li>
    </ul>
</div>

<p style="font-size:15px;line-height:1.6;color:#475569;">Your server data, databases, and backups are completely safe and will resume normal operations as soon as maintenance concludes.</p>

<div style="text-align:center;margin:30px 0;">
    <a href="{{panel_url}}" style="background-color:#4a35cf;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:6px;font-weight:600;font-size:15px;display:inline-block;">Visit Panel Dashboard</a>
</div>

<p style="font-size:14px;color:#64748b;margin-bottom:0;">Thank you for your patience and understanding,<br><strong>The {{panel_name}} Team</strong></p>',
            ],
            [
                'name'         => 'General Announcement',
                'description'  => 'Broad announcement for all platform users.',
                'subject'      => 'Important Update from {{panel_name}}',
                'content_html' => '<h2 style="color:#1e293b;margin-top:0;font-size:22px;font-weight:700;">Exciting News & Platform Updates</h2>
<p style="font-size:15px;line-height:1.6;color:#475569;">Greetings <strong>{{user_name}}</strong>,</p>
<p style="font-size:15px;line-height:1.6;color:#475569;">We have released significant updates and improvements to our game server infrastructure on <strong>{{panel_name}}</strong>.</p>

<div style="background-color:#eff6ff;border:1px solid #bfdbfe;padding:18px;border-radius:8px;margin:24px 0;">
    <h4 style="margin:0 0 10px 0;color:#1e40af;font-size:16px;">What has changed:</h4>
    <ul style="margin:0;padding-left:20px;color:#1e3a8a;font-size:14px;line-height:1.6;">
        <li>Enhanced network routing and lower latency across all locations</li>
        <li>Updated server software images and newest game egg versions</li>
        <li>Faster backup upload and download speeds</li>
    </ul>
</div>

<p style="font-size:15px;line-height:1.6;color:#475569;">Check out your servers and explore the new enhancements directly in your panel.</p>

<div style="text-align:center;margin:30px 0;">
    <a href="{{panel_url}}" style="background-color:#4a35cf;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:6px;font-weight:600;font-size:15px;display:inline-block;">Open My Servers</a>
</div>

<p style="font-size:14px;color:#64748b;">Best regards,<br><strong>{{panel_name}} Team</strong></p>',
            ],
            [
                'name'         => 'Service Relocation / Migration',
                'description'  => 'Information regarding IP changes, node relocation or server moves.',
                'subject'      => 'Server Migration Notice — Action May Be Required',
                'content_html' => '<h2 style="color:#1e293b;margin-top:0;font-size:22px;font-weight:700;">Notice of Node Migration</h2>
<p style="font-size:15px;line-height:1.6;color:#475569;">Hello <strong>{{user_name}}</strong>,</p>
<p style="font-size:15px;line-height:1.6;color:#475569;">We are upgrading our host nodes to newer, higher performance hardware. Your server is scheduled to be migrated seamlessly.</p>

<div style="background-color:#fffbeb;border-left:4px solid #f59e0b;padding:16px;border-radius:6px;margin:20px 0;">
    <p style="margin:0 0 8px 0;font-weight:600;color:#92400e;font-size:14px;">Important Note Regarding Server Address:</p>
    <p style="margin:0;color:#b45309;font-size:14px;line-height:1.5;">If your server uses a domain (SRV / A record), please check your server network allocation on the panel after the migration is complete.</p>
</div>

<p style="font-size:15px;line-height:1.6;color:#475569;">All server configuration files, worlds, and plugins will remain intact. No files will be deleted.</p>

<div style="text-align:center;margin:30px 0;">
    <a href="{{panel_url}}" style="background-color:#4a35cf;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:6px;font-weight:600;font-size:15px;display:inline-block;">View Server Status</a>
</div>

<p style="font-size:14px;color:#64748b;">Thank you,<br><strong>{{panel_name}} Support</strong></p>',
            ],
            [
                'name'         => 'Security Advisory',
                'description'  => 'Urgent security advice or password reset notifications.',
                'subject'      => 'Security Advisory: Recommended Account Actions',
                'content_html' => '<h2 style="color:#b91c1c;margin-top:0;font-size:22px;font-weight:700;">Account Security Advisory</h2>
<p style="font-size:15px;line-height:1.6;color:#475569;">Dear <strong>{{user_name}}</strong>,</p>
<p style="font-size:15px;line-height:1.6;color:#475569;">Security and privacy of your servers are our highest priority. We strongly recommend all users review their account credentials and enable Two-Factor Authentication (2FA).</p>

<div style="background-color:#fef2f2;border:1px solid #fecaca;padding:18px;border-radius:8px;margin:20px 0;">
    <h4 style="margin:0 0 8px 0;color:#991b1b;font-size:15px;">Recommended Security Checklist:</h4>
    <ol style="margin:0;padding-left:20px;color:#7f1d1d;font-size:14px;line-height:1.6;">
        <li>Enable Two-Factor Authentication (2FA) in Account Settings</li>
        <li>Update your account password to a strong, unique passphrase</li>
        <li>Review active API keys and revoke unused tokens</li>
        <li>Verify sub-users permitted on your servers</li>
    </ol>
</div>

<div style="text-align:center;margin:30px 0;">
    <a href="{{panel_url}}/account" style="background-color:#b91c1c;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:6px;font-weight:600;font-size:15px;display:inline-block;">Configure Account Security</a>
</div>

<p style="font-size:14px;color:#64748b;">Stay safe,<br><strong>{{panel_name}} Security Operations</strong></p>',
            ]
        ];

        foreach ($starterTemplates as $tpl) {
            $exists = DB::table('arix_mail_templates')
                ->where('name', $tpl['name'])
                ->exists();

            if (!$exists) {
                DB::table('arix_mail_templates')->insert([
                    'name'         => $tpl['name'],
                    'description'  => $tpl['description'],
                    'subject'      => $tpl['subject'],
                    'content_html' => $tpl['content_html'],
                    'created_at'   => now(),
                    'updated_at'   => now(),
                ]);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('arix_mail_campaigns');
        Schema::dropIfExists('arix_mail_templates');
    }
};
