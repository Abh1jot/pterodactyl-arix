<?php

namespace Pterodactyl\Http\Controllers\Admin\Arix;

use Illuminate\View\View;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Validator;
use Prologue\Alerts\AlertsMessageBag;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Models\User;
use Pterodactyl\Models\Server;
use Pterodactyl\Models\Node;
use Pterodactyl\Models\Nest;
use Pterodactyl\Models\Arix\ArixMailTemplate;
use Pterodactyl\Models\Arix\ArixMailCampaign;
use Pterodactyl\Services\Arix\RecipientResolverService;
use Pterodactyl\Services\Arix\MailComposerService;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;

class ArixMailManagerController extends Controller
{
    public function __construct(
        private AlertsMessageBag $alert,
        private RecipientResolverService $resolver,
        private MailComposerService $composer,
        private SettingsRepositoryInterface $settings,
    ) {
    }

    /**
     * GET /admin/arix/mail-manager
     */
    public function index(Request $request): View
    {
        // Load nodes with server count
        $nodes = Node::with('location')->withCount('servers')->orderBy('name')->get();

        // Load nests and their eggs with server count
        $nests = Nest::with(['eggs' => function ($q) {
            $q->withCount('servers')->orderBy('name');
        }])->orderBy('name')->get();

        // Load saved email templates
        $templates = ArixMailTemplate::orderBy('id', 'desc')->get();

        // Load recent campaigns
        $campaigns = ArixMailCampaign::with('sender')->orderBy('id', 'desc')->take(25)->get();

        // Load branding & mail settings
        $mailSettings = $this->composer->getAllMailSettings();

        // High-level panel statistics
        $stats = [
            'total_users'   => User::count(),
            'server_owners' => User::whereHas('servers')->count(),
            'total_servers' => Server::count(),
            'total_sent'    => (int) ArixMailCampaign::sum('sent_count'),
            'total_nodes'   => $nodes->count(),
        ];

        return view('admin.arix.mail-manager', [
            'nodes'     => $nodes,
            'nests'     => $nests,
            'templates' => $templates,
            'campaigns' => $campaigns,
            'settings'  => $mailSettings,
            'stats'     => $stats,
        ]);
    }

    /**
     * POST /admin/arix/mail-manager/calculate-recipients
     */
    public function calculateRecipients(Request $request): JsonResponse
    {
        $targetType    = $request->input('target_type', 'all');
        $nodeIds       = (array) $request->input('node_ids', []);
        $eggIds        = (array) $request->input('egg_ids', []);
        $excludeAdmins = filter_var($request->input('exclude_admins', false), FILTER_VALIDATE_BOOLEAN);

        $filters = [
            'node_ids' => $nodeIds,
            'egg_ids'  => $eggIds,
        ];

        $count = $this->resolver->count($targetType, $filters, $excludeAdmins);

        return response()->json([
            'success' => true,
            'count'   => $count,
        ]);
    }

    /**
     * POST /admin/arix/mail-manager/test-email
     */
    public function sendTestEmail(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'test_email'   => 'required|email',
            'subject'      => 'required|string|max:255',
            'content_html' => 'required|string',
            'from_name'    => 'nullable|string|max:100',
            'reply_to'     => 'nullable|email',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
            ], 422);
        }

        $testEmail   = $request->input('test_email');
        $subject     = '[TEST PREVIEW] ' . $request->input('subject');
        $contentHtml = $request->input('content_html');
        $fromName    = $request->input('from_name') ?: $this->settings->get('settings::arix:mail_default_from_name', config('mail.from.name', 'Server Admin'));
        $replyTo     = $request->input('reply_to') ?: $this->settings->get('settings::arix:mail_default_reply_to', '');

        // Compile HTML for the current user (admin) as sample
        $currentUser  = $request->user();
        $compiledHtml = $this->composer->compileForUser($contentHtml, $currentUser);

        try {
            Mail::send([], [], function ($message) use ($testEmail, $subject, $compiledHtml, $fromName, $replyTo) {
                $message->to($testEmail)
                        ->subject($subject)
                        ->html($compiledHtml);

                if (!empty($fromName)) {
                    $defaultAddr = config('mail.from.address', 'no-reply@example.com');
                    $message->from($defaultAddr, $fromName);
                }

                if (!empty($replyTo) && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) {
                    $message->replyTo($replyTo);
                }
            });

            return response()->json([
                'success' => true,
                'message' => "Test email successfully sent to {$testEmail}.",
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to send email: ' . $e->getMessage(),
            ], 422);
        }
    }

    /**
     * POST /admin/arix/mail-manager/preview
     */
    public function renderLivePreview(Request $request): JsonResponse
    {
        try {
            $contentHtml = $request->input('content_html', '');
            $currentUser = $request->user();

            if (empty(trim((string) $contentHtml))) {
                $contentHtml = '<div style="text-align: left; padding: 6px 0;">'
                    . '<h2 style="color: #0f172a; margin-top: 0; font-size: 20px; font-weight: 700;">Scheduled Node Maintenance Notice</h2>'
                    . '<p style="color: #334155; font-size: 15px; line-height: 1.6;">Hello <strong>{{user_name}}</strong>,</p>'
                    . '<p style="color: #334155; font-size: 15px; line-height: 1.6;">We are performing scheduled maintenance on our hosting infrastructure to ensure top-tier reliability, network throughput, and low-latency performance for all your servers.</p>'
                    . '<div style="background-color: #f1f5f9; border-left: 4px solid #6366f1; padding: 14px 18px; margin: 20px 0; border-radius: 6px;">'
                    . '<p style="margin: 0; font-size: 13.5px; color: #334155; line-height: 1.6;"><strong>Window:</strong> {{date}}<br><strong>Estimated Duration:</strong> ~15 minutes<br><strong>Status:</strong> All your server files, databases, and configurations remain 100% safe.</p>'
                    . '</div>'
                    . '<p style="color: #334155; font-size: 15px; line-height: 1.6;">You can track real-time server and node health right from your client dashboard at any time:</p>'
                    . '<div style="margin: 24px 0;"><a href="{{panel_url}}" style="background-color: #4f46e5; color: #ffffff; padding: 12px 26px; text-decoration: none; border-radius: 8px; font-weight: 700; display: inline-block; box-shadow: 0 4px 12px rgba(79, 70, 229, 0.25);">Open Control Panel</a></div>'
                    . '<p style="color: #64748b; font-size: 13px; margin-bottom: 0;">Thank you for hosting with us,<br><strong>{{panel_name}} Team</strong></p>'
                    . '</div>';
            }

            $compiled = $this->composer->compileForUser($contentHtml, $currentUser);

            return response()->json([
                'success' => true,
                'html'    => $compiled,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'error'   => $e->getMessage(),
                'html'    => '<div style="padding: 24px; color: #b91c1c; background: #fef2f2; border: 1px solid #f87171; border-radius: 8px; font-family: sans-serif;"><strong>Preview Error:</strong> ' . htmlspecialchars($e->getMessage()) . '</div>',
            ]);
        }
    }

    /**
     * GET /admin/arix/mail-manager/templates/{id}
     */
    public function getTemplate(int $id): JsonResponse
    {
        $template = ArixMailTemplate::find($id);

        if (!$template) {
            return response()->json(['success' => false, 'message' => 'Template not found.'], 404);
        }

        return response()->json([
            'success'  => true,
            'template' => $template,
        ]);
    }

    /**
     * POST /admin/arix/mail-manager/templates/save
     */
    public function saveTemplate(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'id'           => 'nullable|integer|exists:arix_mail_templates,id',
            'name'         => 'required|string|max:191',
            'description'  => 'nullable|string|max:255',
            'subject'      => 'required|string|max:255',
            'content_html' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
            ], 422);
        }

        $id = $request->input('id');

        $template = $id ? ArixMailTemplate::find($id) : new ArixMailTemplate();
        $template->name         = $request->input('name');
        $template->description  = $request->input('description');
        $template->subject      = $request->input('subject');
        $template->content_html = $request->input('content_html');
        $template->save();

        return response()->json([
            'success'  => true,
            'message'  => 'Template saved successfully.',
            'template' => $template,
        ]);
    }

    /**
     * DELETE /admin/arix/mail-manager/templates/{id}
     */
    public function deleteTemplate(int $id): JsonResponse
    {
        $template = ArixMailTemplate::find($id);

        if (!$template) {
            return response()->json(['success' => false, 'message' => 'Template not found.'], 404);
        }

        $template->delete();

        return response()->json([
            'success' => true,
            'message' => 'Template deleted successfully.',
        ]);
    }

    /**
     * POST /admin/arix/mail-manager/broadcast
     */
    public function broadcast(Request $request): RedirectResponse
    {
        $validator = Validator::make($request->all(), [
            'subject'       => 'required|string|max:255',
            'content_html'  => 'required|string',
            'target_type'   => 'required|in:all,has_server,nodes,eggs',
            'node_ids'      => 'nullable|array',
            'egg_ids'       => 'nullable|array',
            'from_name'     => 'nullable|string|max:100',
            'reply_to'      => 'nullable|email',
        ]);

        if ($validator->fails()) {
            $this->alert->danger($validator->errors()->first())->flash();
            return redirect()->route('admin.arix.mailmanager')->withInput();
        }

        $subject       = $request->input('subject');
        $contentHtml   = $request->input('content_html');
        $targetType    = $request->input('target_type');
        $nodeIds       = (array) $request->input('node_ids', []);
        $eggIds        = (array) $request->input('egg_ids', []);
        $excludeAdmins = $request->has('exclude_admins');
        $fromName      = $request->input('from_name') ?: $this->settings->get('settings::arix:mail_default_from_name', config('mail.from.name', 'Server Admin'));
        $replyTo       = $request->input('reply_to') ?: $this->settings->get('settings::arix:mail_default_reply_to', '');

        $filters = [
            'node_ids'       => $nodeIds,
            'egg_ids'        => $eggIds,
            'exclude_admins' => $excludeAdmins,
        ];

        // Resolve recipients
        $recipients = $this->resolver->resolve($targetType, $filters, $excludeAdmins);
        $totalCount = $recipients->count();

        if ($totalCount === 0) {
            $this->alert->warning('No matching recipients found for the selected targeting criteria.')->flash();
            return redirect()->route('admin.arix.mailmanager');
        }

        // Create campaign record
        $campaign = ArixMailCampaign::create([
            'subject'          => $subject,
            'sender_name'      => $fromName,
            'reply_to'         => $replyTo,
            'target_type'      => $targetType,
            'target_filters'   => $filters,
            'total_recipients' => $totalCount,
            'sent_count'       => 0,
            'failed_count'     => 0,
            'status'           => 'processing',
            'sent_by_user_id'  => $request->user()->id,
        ]);

        $sentCount = 0;
        $failedCount = 0;
        $errors = [];

        $batchSize   = (int) $this->settings->get('settings::arix:mail_batch_size', 50);
        $batchPause  = (int) $this->settings->get('settings::arix:mail_batch_pause_seconds', 1);

        $defaultAddr = config('mail.from.address', 'no-reply@example.com');

        foreach ($recipients->chunk($batchSize) as $chunk) {
            foreach ($chunk as $user) {
                try {
                    $compiledHtml = $this->composer->compileForUser($contentHtml, $user);

                    Mail::send([], [], function ($message) use ($user, $subject, $compiledHtml, $fromName, $replyTo, $defaultAddr) {
                        $message->to($user->email, $user->username)
                                ->subject($subject)
                                ->html($compiledHtml);

                        if (!empty($fromName)) {
                            $message->from($defaultAddr, $fromName);
                        }

                        if (!empty($replyTo) && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) {
                            $message->replyTo($replyTo);
                        }
                    });

                    $sentCount++;
                } catch (\Throwable $e) {
                    $failedCount++;
                    $errors[] = "[{$user->email}] " . $e->getMessage();
                }
            }

            if ($batchPause > 0) {
                sleep($batchPause);
            }
        }

        $campaign->update([
            'sent_count'   => $sentCount,
            'failed_count' => $failedCount,
            'status'       => $failedCount === 0 ? 'completed' : ($sentCount > 0 ? 'partial' : 'failed'),
            'error_log'    => !empty($errors) ? implode("\n", array_slice($errors, 0, 50)) : null,
        ]);

        $this->alert->success("Email campaign dispatched successfully! {$sentCount} sent, {$failedCount} failed out of {$totalCount} recipients.")->flash();

        return redirect()->route('admin.arix.mailmanager');
    }

    /**
     * POST /admin/arix/mail-manager/settings
     */
    public function saveSettings(Request $request): RedirectResponse
    {
        $fields = [
            'mail_brand_name'          => 'brand_name',
            'mail_color'               => 'brand_color',
            'mail_logo'                => 'logo_url',
            'mail_header_title'        => 'header_title',
            'mail_header_banner_url'   => 'header_banner_url',
            'mail_footer_copyright'    => 'footer_copyright',
            'mail_footer_disclaimer'   => 'footer_disclaimer',
            'mail_support'             => 'support_url',
            'mail_discord'             => 'discord_url',
            'mail_default_from_name'   => 'default_from_name',
            'mail_default_reply_to'    => 'default_reply_to',
            'mail_batch_size'          => 'batch_size',
            'mail_batch_pause_seconds' => 'batch_pause_seconds',
        ];

        foreach ($fields as $settingKey => $inputKey) {
            $this->settings->set('settings::arix:' . $settingKey, (string) $request->input($inputKey, ''));
        }

        $this->alert->success('Email branding & delivery settings updated successfully.')->flash();

        return redirect()->route('admin.arix.mailmanager');
    }
}
