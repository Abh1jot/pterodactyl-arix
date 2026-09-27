<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Migration Profiles (saved source/dest panel configs)
        if (!Schema::hasTable('arix_migration_profiles')) {
            Schema::create('arix_migration_profiles', function (Blueprint $table) {
                $table->id();
                $table->string('name');
                $table->string('source_url');
                $table->text('source_api_key'); // encrypted
                $table->string('dest_url');
                $table->text('dest_api_key'); // encrypted
                $table->unsignedInteger('created_by');
                $table->timestamps();
            });
        }

        // Migration Jobs (one row per server migration attempt)
        if (!Schema::hasTable('arix_migration_jobs')) {
            Schema::create('arix_migration_jobs', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('profile_id');
                $table->string('source_server_id');
                $table->string('source_server_uuid')->nullable();
                $table->string('source_server_name')->nullable();
                $table->string('source_server_external_id')->nullable();
                $table->string('dest_server_id')->nullable();
                $table->string('dest_server_uuid')->nullable();
                $table->string('dest_user_id')->nullable();
                $table->string('dest_user_email')->nullable();
                $table->string('dest_user_temp_password')->nullable(); // encrypted
                $table->string('status')->default('queued'); // queued|running|completed|failed|cancelled
                $table->string('current_stage')->nullable(); // validate|create_user|create_server|stop_source|create_archive|transfer_files|extract|verify|mark_migrated|done
                $table->integer('queue_position')->default(0);
                $table->text('source_checksum')->nullable();
                $table->text('dest_checksum')->nullable();
                $table->unsignedBigInteger('source_size_bytes')->default(0);
                $table->unsignedBigInteger('dest_size_bytes')->default(0);
                $table->text('error_message')->nullable();
                $table->text('migration_report')->nullable(); // JSON pre-flight report
                $table->unsignedInteger('initiated_by');
                $table->timestamp('started_at')->nullable();
                $table->timestamp('completed_at')->nullable();
                $table->timestamps();

                $table->foreign('profile_id')->references('id')->on('arix_migration_profiles')->cascadeOnDelete();
            });
        }

        // Migration Log Entries (append-only, for dashboard display)
        if (!Schema::hasTable('arix_migration_logs')) {
            Schema::create('arix_migration_logs', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('migration_job_id');
                $table->string('level')->default('info'); // info|success|warning|error
                $table->string('stage')->nullable();
                $table->text('message');
                $table->text('context')->nullable(); // JSON extra data
                $table->timestamp('created_at')->useCurrent();

                $table->foreign('migration_job_id')->references('id')->on('arix_migration_jobs')->cascadeOnDelete();
                $table->index(['migration_job_id', 'created_at']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('arix_migration_logs');
        Schema::dropIfExists('arix_migration_jobs');
        Schema::dropIfExists('arix_migration_profiles');
    }
};
