<?php

namespace Pterodactyl\Http\Controllers\Admin\Arix;

use Exception;
use Carbon\Carbon;
use Illuminate\View\View;
use Illuminate\Http\Request;
use Pterodactyl\Models\Server;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Prologue\Alerts\AlertsMessageBag;
use Pterodactyl\Models\Arix\ServerSuspension;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Services\Arix\AutoSuspensionService;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;

class ArixSuspensionController extends Controller
{
    public function __construct(
        private AlertsMessageBag $alert,
        private SettingsRepositoryInterface $settings,
        private AutoSuspensionService $autoSuspensionService,
    ) {
    }

    /**
     * Render the admin Auto-Suspension & Auto-Deletion management dashboard.
     */
    public function index(Request $request): View
    {
        $enabled = (bool) $this->settings->get('settings::arix:suspension_enabled', config('arix.suspension_enabled', true));
        $deletionDays = (int) $this->settings->get('settings::arix:suspension_deletion_days', config('arix.suspension_deletion_days', 7));
        $warningDays = (int) $this->settings->get('settings::arix:suspension_warning_days', config('arix.suspension_warning_days', 1));
        $notifyUser = (bool) $this->settings->get('settings::arix:suspension_notify_user', config('arix.suspension_notify_user', true));
        $notifyDelete = (bool) $this->settings->get('settings::arix:suspension_notify_delete', config('arix.suspension_notify_delete', true));
        $defaultBillingUrl = (string) $this->settings->get('settings::arix:suspension_default_billing_url', config('arix.suspension_default_billing_url', ''));

        // Query Servers with filters
        $serversQuery = Server::query()->with(['user', 'node', 'suspension']);

        $filter = $request->input('filter', 'all');
        if ($filter === 'expired') {
            $serversQuery->whereHas('suspension', function ($q) {
                $q->whereNotNull('suspension_date')->where('suspension_date', '<=', Carbon::now());
            });
        } elseif ($filter === 'suspended') {
            $serversQuery->where('status', Server::STATUS_SUSPENDED);
        } elseif ($filter === 'expiring_soon') {
            $serversQuery->whereHas('suspension', function ($q) {
                $q->whereNotNull('suspension_date')
                    ->where('suspension_date', '>', Carbon::now())
                    ->where('suspension_date', '<=', Carbon::now()->addDays(7));
            });
        } elseif ($filter === 'pending_deletion') {
            $serversQuery->where('status', Server::STATUS_SUSPENDED)->whereHas('suspension', function ($q) {
                $q->where('auto_suspended', true);
            });
        }

        if ($request->filled('search')) {
            $search = trim($request->input('search'));
            $serversQuery->where(function ($q) use ($search) {
                $q->where('name', 'LIKE', "%{$search}%")
                    ->orWhere('uuid', 'LIKE', "%{$search}%")
                    ->orWhere('uuidShort', 'LIKE', "%{$search}%")
                    ->orWhereHas('user', function ($uq) use ($search) {
                        $uq->where('username', 'LIKE', "%{$search}%")
                            ->orWhere('email', 'LIKE', "%{$search}%");
                    });
            });
        }

        $servers = $serversQuery->orderBy('id', 'desc')->paginate(20)->withQueryString();

        // Statistics
        $totalServers = Server::count();
        $totalSuspended = Server::where('status', Server::STATUS_SUSPENDED)->count();
        $totalAutoSuspended = ServerSuspension::where('auto_suspended', true)->count();
        $totalExpiringSoon = ServerSuspension::whereNotNull('suspension_date')
            ->where('suspension_date', '>', Carbon::now())
            ->where('suspension_date', '<=', Carbon::now()->addDays(7))
            ->count();
        $totalWithExpiry = ServerSuspension::whereNotNull('suspension_date')->count();

        // Real panel URL
        $panelUrl = rtrim(config('app.url') ?? url('/'), '/');

        return view('admin.arix.suspension', [
            'suspension_enabled' => $enabled,
            'suspension_deletion_days' => $deletionDays,
            'suspension_warning_days' => $warningDays,
            'suspension_notify_user' => $notifyUser,
            'suspension_notify_delete' => $notifyDelete,
            'suspension_default_billing_url' => $defaultBillingUrl,
            'servers' => $servers,
            'stats' => [
                'total' => $totalServers,
                'with_expiry' => $totalWithExpiry,
                'suspended' => $totalSuspended,
                'auto_suspended' => $totalAutoSuspended,
                'expiring_soon' => $totalExpiringSoon,
            ],
            'filter' => $filter,
            'search' => $request->input('search', ''),
            'panelUrl' => $panelUrl,
        ]);
    }

    /**
     * Save the global auto-suspension & deletion settings.
     */
    public function saveSettings(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'suspension_enabled' => 'required|in:true,false,1,0',
            'suspension_deletion_days' => 'required|integer|min:0|max:365',
            'suspension_warning_days' => 'required|integer|min:0|max:30',
            'suspension_notify_user' => 'required|in:true,false,1,0',
            'suspension_notify_delete' => 'required|in:true,false,1,0',
            'suspension_default_billing_url' => 'nullable|string|max:500',
        ]);

        $this->settings->set('settings::arix:suspension_enabled', filter_var($validated['suspension_enabled'], FILTER_VALIDATE_BOOLEAN));
        $this->settings->set('settings::arix:suspension_deletion_days', (int) $validated['suspension_deletion_days']);
        $this->settings->set('settings::arix:suspension_warning_days', (int) $validated['suspension_warning_days']);
        $this->settings->set('settings::arix:suspension_notify_user', filter_var($validated['suspension_notify_user'], FILTER_VALIDATE_BOOLEAN));
        $this->settings->set('settings::arix:suspension_notify_delete', filter_var($validated['suspension_notify_delete'], FILTER_VALIDATE_BOOLEAN));
        $this->settings->set('settings::arix:suspension_default_billing_url', $validated['suspension_default_billing_url'] ?? '');

        $this->alert->success('Auto-suspension and deletion configuration has been saved successfully.')->flash();

        return redirect()->route('admin.arix.suspension');
    }

    /**
     * Set or update expiry date for a server.
     */
    public function setDate(Request $request): JsonResponse|RedirectResponse
    {
        $validated = $request->validate([
            'server_id' => 'required|integer|exists:servers,id',
            'suspension_date' => 'nullable|date',
            'preset_days' => 'nullable|integer',
            'deletion_days' => 'nullable|integer|min:0|max:365',
            'billing_url' => 'nullable|string|max:500',
        ]);

        $server = Server::findOrFail($validated['server_id']);

        $date = null;
        if (!empty($validated['preset_days'])) {
            $date = Carbon::now()->addDays((int) $validated['preset_days']);
        } elseif (!empty($validated['suspension_date'])) {
            $date = Carbon::parse($validated['suspension_date']);
        }

        $deletionDays = isset($validated['deletion_days']) && $validated['deletion_days'] !== ''
            ? (int) $validated['deletion_days']
            : null;

        $suspension = $this->autoSuspensionService->setSuspensionDate(
            $server,
            $date,
            $deletionDays,
            $validated['billing_url'] ?? null
        );

        $msg = $date
            ? "Suspension date for {$server->name} set to {$suspension->suspension_date->format('Y-m-d H:i')}."
            : "Suspension date for {$server->name} cleared.";

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => $msg,
                'suspension_date' => $suspension->suspension_date?->toIso8601String(),
                'days_remaining' => $suspension->daysUntilSuspension(),
            ]);
        }

        $this->alert->success($msg)->flash();

        return redirect()->back();
    }

    /**
     * Clear the suspension date for a server.
     */
    public function clearDate(Request $request): JsonResponse|RedirectResponse
    {
        $validated = $request->validate([
            'server_id' => 'required|integer|exists:servers,id',
        ]);

        $server = Server::findOrFail($validated['server_id']);
        $this->autoSuspensionService->clearSuspension($server);

        $msg = "Auto-suspension schedule removed and server {$server->name} unsuspended.";

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => $msg,
            ]);
        }

        $this->alert->success($msg)->flash();

        return redirect()->back();
    }

    /**
     * Immediately execute the auto-suspension and deletion processor.
     */
    public function processNow(Request $request): JsonResponse|RedirectResponse
    {
        try {
            $stats = $this->autoSuspensionService->processExpiringServers();

            if (isset($stats['status']) && $stats['status'] === 'skipped') {
                $msg = 'Auto-suspension is currently disabled in settings.';
                if ($request->wantsJson()) {
                    return response()->json(['success' => false, 'message' => $msg]);
                }
                $this->alert->warning($msg)->flash();
                return redirect()->back();
            }

            $msg = sprintf(
                'Auto-suspension execution completed. Suspended: %d, Unsuspended: %d, Warnings sent: %d, Deleted: %d.',
                $stats['suspended'],
                $stats['unsuspended'],
                $stats['warned'],
                $stats['deleted']
            );

            if ($request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'message' => $msg,
                    'stats' => $stats,
                ]);
            }

            $this->alert->success($msg)->flash();
        } catch (Exception $e) {
            $msg = 'Execution failed: ' . $e->getMessage();
            if ($request->wantsJson()) {
                return response()->json(['success' => false, 'message' => $msg], 500);
            }
            $this->alert->danger($msg)->flash();
        }

        return redirect()->back();
    }
}
