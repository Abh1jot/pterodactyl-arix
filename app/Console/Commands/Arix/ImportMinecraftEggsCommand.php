<?php

namespace Pterodactyl\Console\Commands\Arix;

use Exception;
use DirectoryIterator;
use Pterodactyl\Models\Egg;
use Pterodactyl\Models\Nest;
use Illuminate\Console\Command;
use Illuminate\Http\UploadedFile;
use Pterodactyl\Services\Eggs\Sharing\EggImporterService;
use Pterodactyl\Services\Eggs\Sharing\EggUpdateImporterService;

class ImportMinecraftEggsCommand extends Command
{
    protected $signature = 'arix:import-eggs {--force : Force overwrite without confirmation}';

    protected $description = 'Imports and updates all Minecraft software eggs (Paper, Purpur, Fabric, Forge, Bedrock, Velocity, BungeeCord, Sponge, Vanilla) into the Minecraft nest.';

    public function __construct(
        private EggImporterService $importerService,
        private EggUpdateImporterService $updateImporterService,
    ) {
        parent::__construct();
    }

    public function handle(): int
    {
        $this->info('Starting Minecraft Eggs Importer...');

        // Find Minecraft Nest
        $nest = Nest::query()
            ->where('name', 'Minecraft')
            ->orWhere('name', 'LIKE', '%Minecraft%')
            ->first();

        if (!$nest) {
            $this->error('Could not find a Nest named "Minecraft". Please create the nest first in Admin -> Nests.');
            return 1;
        }

        $this->info("Target Nest found: [ID: {$nest->id}] {$nest->name}");

        $eggDir = database_path('Seeders/eggs/minecraft');
        if (!is_dir($eggDir)) {
            $this->error("Egg directory does not exist: {$eggDir}");
            return 1;
        }

        $files = new DirectoryIterator($eggDir);
        $importedCount = 0;
        $updatedCount = 0;

        foreach ($files as $file) {
            if (!$file->isFile() || $file->getExtension() !== 'json') {
                continue;
            }

            try {
                $rawContent = file_get_contents($file->getRealPath());
                $decoded = json_decode($rawContent, true, 512, JSON_THROW_ON_ERROR);
                $eggName = $decoded['name'] ?? $file->getFilename();

                $uploadedFile = new UploadedFile($file->getPathname(), $file->getFilename(), 'application/json');

                // Check if egg already exists in this nest
                $egg = $nest->eggs()
                    ->where('name', $eggName)
                    ->first();

                if ($egg instanceof Egg) {
                    $this->updateImporterService->handle($egg, $uploadedFile);
                    $this->line("<fg=yellow>↻</> Updated Egg: <fg=cyan>{$eggName}</> (ID: {$egg->id})");
                    $updatedCount++;
                } else {
                    $newEgg = $this->importerService->handle($uploadedFile, $nest->id);
                    $this->line("<fg=green>✓</> Created Egg: <fg=cyan>{$eggName}</> (ID: {$newEgg->id})");
                    $importedCount++;
                }
            } catch (Exception $e) {
                $this->error("Error importing {$file->getFilename()}: {$e->getMessage()}");
            }
        }

        $this->alert("Finished importing eggs! Imported: {$importedCount}, Updated: {$updatedCount}.");

        return 0;
    }
}
