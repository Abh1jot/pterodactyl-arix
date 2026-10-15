<?php

namespace Pterodactyl\Console\Commands\Arix;

use Illuminate\Console\Command;
use Pterodactyl\Services\Arix\AutoSuspensionService;

class ProcessAutoSuspensionCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'p:server:auto-suspend';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Processes server expiration dates, automatically suspending expired servers, warning owners, and deleting servers past retention period.';

    public function __construct(private AutoSuspensionService $autoSuspensionService)
    {
        parent::__construct();
    }

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $this->info('Starting automated server suspension & deletion processor...');

        $results = $this->autoSuspensionService->processExpiringServers();

        if (isset($results['status']) && $results['status'] === 'skipped') {
            $this->warn($results['message']);
            return 0;
        }

        $this->line(sprintf('  - Servers Suspended:    <fg=yellow>%d</>', $results['suspended']));
        $this->line(sprintf('  - Servers Unsuspended:  <fg=green>%d</>', $results['unsuspended']));
        $this->line(sprintf('  - Deletion Warnings:    <fg=magenta>%d</>', $results['warned']));
        $this->line(sprintf('  - Servers Auto-Deleted: <fg=red>%d</>', $results['deleted']));

        if (!empty($results['errors'])) {
            $this->error('Encountered ' . count($results['errors']) . ' error(s) during processing:');
            foreach ($results['errors'] as $error) {
                $this->error("  * {$error}");
            }
        }

        $this->info('Automated server suspension processing completed successfully.');

        return 0;
    }
}
