<?php

namespace Pterodactyl\Services\Arix;

use Exception;
use Carbon\Carbon;
use Pterodactyl\Models\Server;
use Illuminate\Support\Facades\Log;
use Pterodactyl\Models\Arix\ServerSuspension;
use Illuminate\Contracts\Notifications\Dispatcher;
use Pterodactyl\Services\Servers\SuspensionService;
use Pterodactyl\Services\Servers\ServerDeletionService;
use Pterodactyl\Notifications\ServerDeletedNotification;
use Pterodactyl\Notifications\ServerSuspendedNotification;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;
use Pterodactyl\Notifications\ServerDeletionWarningNotification;

class AutoSuspensionService
{
    public function __construct(
        private SuspensionService $suspensionService,
        private ServerDeletionService $deletionService,
        private SettingsRepositoryInterface $settings,
        private Dispatcher $notificationDispatcher,
    ) {
    }

    /**
     * Set or update the suspension date and settings for a server.
     */
    public function setSuspensionDate(
        Server $server,
        Carbon|string|null $date,
        ?int $deletionDays = null,
        ?string $billingUrl = null,
        ?int $paymenterServiceId = null
    ): ServerSuspension {
        /** @var ServerSuspension $suspension */
        $suspension = ServerSuspension::firstOrNew(['server_id' => $server->id]);

        $carbonDate = null;
        if (!empty($date)) {
            $carbonDate = $date instanceof Carbon ? $date : Carbon::parse($date);
        }

        $suspension->suspension_date = $carbonDate;

        if ($deletionDays !== null) {
            $suspension->deletion_days = $deletionDays;
        }

        if ($billingUrl !== null) {
            $suspension->billing_url = $billingUrl;
        }

        if ($paymenterServiceId !== null) {
            $suspension->paymenter_service_id = $paymenterServiceId;
        }

        if ($carbonDate === null) {
            // Clearing date
            $suspension->notified = false;
            $suspension->deletion_notified = false;

            if ($server->isSuspended() && $suspension->auto_suspended) {
                try {
                    $this->suspensionService->toggle($server, SuspensionService::ACTION_UNSUSPEND);
                } catch (Exception $e) {
                    Log::warning('Failed to unsuspend server during suspension clear: ' . $e->getMessage(), ['server_id' => $server->id]);
                }
                $suspension->auto_suspended = false;
                $suspension->suspended_at = null;
            }
        } elseif ($carbonDate->isFuture()) {
            // Date extended or set to future
            $suspension->notified = false;
            $suspension->deletion_notified = false;

            if ($server->isSuspended() && $suspension->auto_suspended) {
                try {
                    $this->suspensionService->toggle($server, SuspensionService::ACTION_UNSUSPEND);
                } catch (Exception $e) {
                    Log::warning('Failed to auto-unsuspend renewed server: ' . $e->getMessage(), ['server_id' => $server->id]);
                }
                $suspension->auto_suspended = false;
                $suspension->suspended_at = null;
            }
        } else {
            // Date is in the past
            if (!$server->isSuspended()) {
                try {
                    $this->suspensionService->toggle($server, SuspensionService::ACTION_SUSPEND);
                    $suspension->auto_suspended = true;
                    $suspension->suspended_at = Carbon::now();
                    $suspension->notified = true;
                } catch (Exception $e) {
                    Log::error('Failed to suspend expired server: ' . $e->getMessage(), ['server_id' => $server->id]);
                }
            } else {
                if ($suspension->suspended_at === null) {
                    $suspension->suspended_at = Carbon::now();
                }
            }
        }

        $suspension->save();

        return $suspension;
    }

    /**
     * Clear the suspension date for a server.
     */
    public function clearSuspension(Server $server, bool $unsuspend = true): void
    {
        $suspension = ServerSuspension::where('server_id', $server->id)->first();
        if (!$suspension) {
            return;
        }

        if ($unsuspend && $server->isSuspended() && $suspension->auto_suspended) {
            try {
                $this->suspensionService->toggle($server, SuspensionService::ACTION_UNSUSPEND);
            } catch (Exception $e) {
                Log::warning('Failed to unsuspend server: ' . $e->getMessage(), ['server_id' => $server->id]);
            }
        }

        $suspension->delete();
    }

    /**
     * Process all expiring, suspended, and overdue servers according to schedule.
     *
     * @return array<string, mixed>
     */
    public function processExpiringServers(): array
    {
        $enabled = (bool) $this->settings->get('settings::arix:suspension_enabled', config('arix.suspension_enabled', true));
        if (!$enabled) {
            return [
                'status' => 'skipped',
                'message' => 'Auto-suspension system is disabled in settings.',
                'suspended' => 0,
                'unsuspended' => 0,
                'warned' => 0,
                'deleted' => 0,
                'errors' => [],
            ];
        }

        $stats = [
            'suspended' => 0,
            'unsuspended' => 0,
            'warned' => 0,
            'deleted' => 0,
            'errors' => [],
        ];

        $globalDeletionDays = (int) $this->settings->get('settings::arix:suspension_deletion_days', config('arix.suspension_deletion_days', 7));
        $warningDays = (int) $this->settings->get('settings::arix:suspension_warning_days', config('arix.suspension_warning_days', 1));
        $notifyUser = (bool) $this->settings->get('settings::arix:suspension_notify_user', config('arix.suspension_notify_user', true));
        $notifyDelete = (bool) $this->settings->get('settings::arix:suspension_notify_delete', config('arix.suspension_notify_delete', true));
        $defaultBillingUrl = (string) $this->settings->get('settings::arix:suspension_default_billing_url', config('arix.suspension_default_billing_url', ''));

        // 1. Process Expired Servers -> Auto-Suspend
        $expiredRecords = ServerSuspension::query()
            ->whereNotNull('suspension_date')
            ->where('suspension_date', '<=', Carbon::now())
            ->whereHas('server', function ($query) {
                $query->whereNull('status')->orWhere('status', '!=', Server::STATUS_SUSPENDED);
            })
            ->with(['server.user'])
            ->get();

        foreach ($expiredRecords as $suspension) {
            $server = $suspension->server;
            if (!$server) {
                continue;
            }

            try {
                $this->suspensionService->toggle($server, SuspensionService::ACTION_SUSPEND);
                $suspension->update([
                    'auto_suspended' => true,
                    'suspended_at' => Carbon::now(),
                    'notified' => true,
                ]);

                $stats['suspended']++;

                if ($notifyUser && $server->user) {
                    $billingUrl = $suspension->billing_url ?: $defaultBillingUrl;
                    $effDeletionDays = $suspension->getEffectiveDeletionDays();
                    $this->notificationDispatcher->send(
                        $server->user,
                        new ServerSuspendedNotification($server, $server->user, $billingUrl, $effDeletionDays)
                    );
                }
            } catch (Exception $e) {
                $stats['errors'][] = "Failed to suspend server {$server->id} ({$server->name}): " . $e->getMessage();
                Log::error($e);
            }
        }

        // 2. Process Renewed Servers -> Auto-Unsuspend if date was extended into the future
        $renewedRecords = ServerSuspension::query()
            ->where('auto_suspended', true)
            ->whereNotNull('suspension_date')
            ->where('suspension_date', '>', Carbon::now())
            ->with('server')
            ->get();

        foreach ($renewedRecords as $suspension) {
            $server = $suspension->server;
            if (!$server) {
                continue;
            }

            try {
                if ($server->isSuspended()) {
                    $this->suspensionService->toggle($server, SuspensionService::ACTION_UNSUSPEND);
                }

                $suspension->update([
                    'auto_suspended' => false,
                    'suspended_at' => null,
                    'notified' => false,
                    'deletion_notified' => false,
                ]);

                $stats['unsuspended']++;
            } catch (Exception $e) {
                $stats['errors'][] = "Failed to auto-unsuspend renewed server {$server->id}: " . $e->getMessage();
                Log::error($e);
            }
        }

        // 3. Process Pending Deletion Warnings
        if ($warningDays > 0) {
            $pendingWarningRecords = ServerSuspension::query()
                ->where('auto_suspended', true)
                ->where('deletion_notified', false)
                ->with(['server.user'])
                ->get();

            foreach ($pendingWarningRecords as $suspension) {
                $server = $suspension->server;
                if (!$server || !$server->isSuspended()) {
                    continue;
                }

                $daysRemaining = $suspension->daysUntilDeletion();
                if ($daysRemaining !== null && $daysRemaining <= $warningDays) {
                    try {
                        if ($notifyUser && $server->user) {
                            $billingUrl = $suspension->billing_url ?: $defaultBillingUrl;
                            $this->notificationDispatcher->send(
                                $server->user,
                                new ServerDeletionWarningNotification($server, $server->user, $daysRemaining, $billingUrl)
                            );
                        }

                        $suspension->update(['deletion_notified' => true]);
                        $stats['warned']++;
                    } catch (Exception $e) {
                        $stats['errors'][] = "Failed to send deletion warning for server {$server->id}: " . $e->getMessage();
                        Log::error($e);
                    }
                }
            }
        }

        // 4. Process Auto-Deletion for Suspended Servers past retention period
        $candidatesForDeletion = ServerSuspension::query()
            ->where('auto_suspended', true)
            ->where('auto_deleted', false)
            ->with(['server.user'])
            ->get();

        foreach ($candidatesForDeletion as $suspension) {
            $server = $suspension->server;
            if (!$server || !$server->isSuspended()) {
                continue;
            }

            $effectiveDeletionDays = $suspension->getEffectiveDeletionDays();
            // If retention days is 0 or less, auto-deletion is disabled
            if ($effectiveDeletionDays <= 0) {
                continue;
            }

            $scheduledDate = $suspension->getScheduledDeletionDate();
            if ($scheduledDate !== null && $scheduledDate->isPast()) {
                $serverName = $server->name;
                $serverUuidShort = $server->uuidShort;
                $user = $server->user;

                try {
                    // Send notification before deleting server record
                    if ($notifyDelete && $user) {
                        $this->notificationDispatcher->send(
                            $user,
                            new ServerDeletedNotification($user, $serverName, $serverUuidShort)
                        );
                    }

                    // Forcibly delete server to clean up Wings container, allocations, and database entries
                    $this->deletionService->withForce(true)->handle($server);
                    $stats['deleted']++;

                    Log::info("Server {$serverName} ({$serverUuidShort}) was permanently auto-deleted due to expired suspension retention ({$effectiveDeletionDays} days).");
                } catch (Exception $e) {
                    $stats['errors'][] = "Failed to auto-delete server {$serverName}: " . $e->getMessage();
                    Log::error($e);
                }
            }
        }

        return $stats;
    }
}
