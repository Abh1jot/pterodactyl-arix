<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (!Schema::hasTable('server_suspensions')) {
            Schema::create('server_suspensions', function (Blueprint $table) {
                $table->id();
                $table->unsignedInteger('server_id')->unique();
                $table->dateTime('suspension_date')->nullable()->index();
                $table->dateTime('suspended_at')->nullable()->index();
                $table->boolean('auto_suspended')->default(false)->index();
                $table->unsignedInteger('deletion_days')->nullable();
                $table->boolean('notified')->default(false);
                $table->boolean('auto_deleted')->default(false)->index();
                $table->boolean('deletion_notified')->default(false);
                $table->string('billing_url')->nullable();
                $table->unsignedBigInteger('paymenter_service_id')->nullable();
                $table->timestamps();

                $table->foreign('server_id')
                    ->references('id')
                    ->on('servers')
                    ->onDelete('cascade');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('server_suspensions');
    }
};
