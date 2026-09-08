<?php

namespace Pterodactyl\Http\Controllers\Api\Client\Servers;

use Pterodactyl\Models\Server;
use Pterodactyl\Facades\Activity;
use Pterodactyl\Services\Servers\StartupCommandService;
use Pterodactyl\Repositories\Eloquent\ServerVariableRepository;
use Pterodactyl\Transformers\Api\Client\EggVariableTransformer;
use Pterodactyl\Http\Controllers\Api\Client\ClientApiController;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Pterodactyl\Http\Requests\Api\Client\Servers\Startup\GetStartupRequest;
use Pterodactyl\Http\Requests\Api\Client\Servers\Startup\UpdateStartupVariableRequest;

class StartupController extends ClientApiController
{
    /**
     * StartupController constructor.
     */
    public function __construct(
        private StartupCommandService $startupCommandService,
        private ServerVariableRepository $repository,
    ) {
        parent::__construct();
    }

    /**
     * Returns the startup information for the server including all the variables.
     */
    public function index(GetStartupRequest $request, Server $server): array
    {
        $startup = $this->startupCommandService->handle($server);

        return $this->fractal->collection(
            $server->variables()->where('user_viewable', true)->get()
        )
            ->transformWith($this->getTransformer(EggVariableTransformer::class))
            ->addMeta([
                'startup_command' => $startup,
                'docker_images' => $server->egg->docker_images,
                'raw_startup_command' => $server->startup,
            ])
            ->toArray();
    }

    /**
     * Updates a single variable for a server.
     *
     * @throws \Illuminate\Validation\ValidationException
     * @throws \Pterodactyl\Exceptions\Model\DataValidationException
     * @throws \Pterodactyl\Exceptions\Repository\RecordNotFoundException
     */
    public function update(UpdateStartupVariableRequest $request, Server $server): array
    {
        $variable = $server->variables()->where('env_variable', $request->input('key'))->first();

        if (is_null($variable) || !$variable->user_viewable) {
            throw new BadRequestHttpException('The environment variable you are trying to edit does not exist.');
        } elseif (!$variable->user_editable) {
            throw new BadRequestHttpException('The environment variable you are trying to edit is read-only.');
        }

        $original = $variable->server_value;

        // Revalidate the variable value using the egg variable specific validation rules for it.
        $this->validate($request, ['value' => $variable->rules]);

        $this->repository->updateOrCreate([
            'server_id' => $server->id,
            'variable_id' => $variable->id,
        ], [
            'variable_value' => $request->input('value') ?? '',
        ]);

        $variable = $variable->refresh();
        $variable->server_value = $request->input('value');

        $startup = $this->startupCommandService->handle($server);

        if ($original !== $request->input('value')) {
            Activity::event('server:startup.edit')
                ->subject($variable)
                ->property([
                    'variable' => $variable->env_variable,
                    'old' => $original,
                    'new' => $request->input('value') ?? '',
                ])
                ->log();
        }

        return $this->fractal->item($variable)
            ->transformWith($this->getTransformer(EggVariableTransformer::class))
            ->addMeta([
                'startup_command' => $startup,
                'raw_startup_command' => $server->startup,
            ])
            ->toArray();
    }

    /**
     * Switches the server's egg to match the selected Minecraft engine (e.g. Paper, Fabric, Purpur, Forge).
     */
    public function switchEgg(\Pterodactyl\Http\Requests\Api\Client\Servers\Startup\SwitchEggRequest $request, Server $server): \Illuminate\Http\JsonResponse
    {
        $software = strtolower($request->input('software'));
        $eggId = $request->input('egg_id');

        $egg = null;

        if ($eggId) {
            $egg = \Pterodactyl\Models\Egg::where('nest_id', $server->nest_id)->find($eggId);
        }

        if (!$egg) {
            // Find an egg in the same nest matching the software name
            $egg = \Pterodactyl\Models\Egg::where('nest_id', $server->nest_id)
                ->where(function ($q) use ($software) {
                    $q->where('name', 'LIKE', "%{$software}%")
                      ->orWhere('description', 'LIKE', "%{$software}%");
                })
                ->first();
        }

        if (!$egg) {
            // Global fallback: find matching egg across any nest (e.g. Bedrock nest)
            $egg = \Pterodactyl\Models\Egg::where(function ($q) use ($software) {
                    $q->where('name', 'LIKE', "%{$software}%")
                      ->orWhere('description', 'LIKE', "%{$software}%");
                })
                ->first();
        }

        if ($egg) {
            $isEggChanged = $egg->id !== $server->egg_id;
            $oldEggId = $server->egg_id;

            if ($isEggChanged) {
                // Pick default docker image from target egg
                $defaultDockerImage = is_array($egg->docker_images) ? (array_values($egg->docker_images)[0] ?? $server->image) : $server->image;

                $server->update([
                    'nest_id' => $egg->nest_id,
                    'egg_id' => $egg->id,
                    'startup' => $egg->startup,
                    'image' => $defaultDockerImage,
                ]);

                // Ensure all variables from the new egg exist in server_variables
                foreach ($egg->variables as $var) {
                    \Pterodactyl\Models\ServerVariable::query()->firstOrCreate(
                        [
                            'server_id' => $server->id,
                            'variable_id' => $var->id,
                        ],
                        [
                            'variable_value' => $var->default_value ?? '',
                        ]
                    );
                }

                Activity::event('server:startup.egg_switch')
                    ->property([
                        'old_egg' => $oldEggId,
                        'new_egg' => $egg->id,
                        'software' => $software,
                    ])
                    ->log();
            }

            // Sync version, jarfile, and dl_path into the server variables safely in backend
            $versionVal = $request->input('version');
            $jarfileVal = $request->input('jarfile');
            $dlPathVal = $request->input('dl_path');

            if (!empty($versionVal) || !empty($jarfileVal) || !empty($dlPathVal)) {
                $serverVars = \Pterodactyl\Models\ServerVariable::where('server_id', $server->id)
                    ->with('variable')
                    ->get();

                $hasDlPath = false;
                foreach ($serverVars as $sv) {
                    $env = $sv->variable->env_variable ?? '';
                    if (!empty($versionVal) && in_array($env, ['BEDROCK_VERSION', 'MINECRAFT_VERSION', 'MC_VERSION', 'VERSION', 'VANILLA_VERSION'])) {
                        $sv->update(['variable_value' => $versionVal]);
                    }
                    if (!empty($jarfileVal) && $env === 'SERVER_JARFILE') {
                        $sv->update(['variable_value' => $jarfileVal]);
                    }
                    if ($env === 'DL_PATH') {
                        $hasDlPath = true;
                        if (!empty($dlPathVal)) {
                            $sv->update(['variable_value' => $dlPathVal]);
                        }
                    }
                }

                // If DL_PATH is defined on the egg but not yet attached to the server, attach it now
                if (!$hasDlPath && !empty($dlPathVal)) {
                    $dlVar = \Pterodactyl\Models\EggVariable::where('egg_id', $egg->id)
                        ->where('env_variable', 'DL_PATH')
                        ->first();
                    if ($dlVar) {
                        \Pterodactyl\Models\ServerVariable::create([
                            'server_id' => $server->id,
                            'variable_id' => $dlVar->id,
                            'variable_value' => $dlPathVal,
                        ]);
                    }
                }
            }

            return new \Illuminate\Http\JsonResponse([
                'success' => true,
                'switched' => $isEggChanged,
                'egg_id' => $egg->id,
                'egg_name' => $egg->name,
                'startup' => $server->startup,
                'image' => $server->image,
            ]);
        }

        return new \Illuminate\Http\JsonResponse([
            'success' => true,
            'switched' => false,
            'egg_id' => $server->egg_id,
            'message' => 'Current egg already matched or no dedicated egg found; startup command preserved.',
        ]);
    }
}
