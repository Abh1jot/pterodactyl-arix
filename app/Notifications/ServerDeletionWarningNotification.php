<?php

namespace Pterodactyl\Notifications;

use Pterodactyl\Models\User;
use Illuminate\Bus\Queueable;
use Pterodactyl\Models\Server;
use Illuminate\Notifications\Notification;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;

class ServerDeletionWarningNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public Server $server,
        public User $user,
        public int $daysRemaining,
        public ?string $billingUrl = null,
    ) {
    }

    /**
     * Get the notification delivery channels.
     */
    public function via(): array
    {
        return ['mail'];
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(): MailMessage
    {
        $mail = (new MailMessage())
            ->subject('Important: Pending Deletion Warning - ' . $this->server->name)
            ->greeting('Hello ' . $this->user->username . ',')
            ->line('This is a final reminder that your suspended server is scheduled for permanent deletion.')
            ->line('Server: ' . $this->server->name . ' (' . $this->server->uuidShort . ')')
            ->line('Time remaining before deletion: approximately ' . $this->daysRemaining . ' day(s).')
            ->line('Once deleted, all server files, configurations, and associated databases will be permanently destroyed and cannot be recovered.');

        if (!empty($this->billingUrl)) {
            $mail->action('Renew Server Now', $this->billingUrl);
        } else {
            $mail->action('Open Panel', route('index'));
        }

        return $mail;
    }
}
