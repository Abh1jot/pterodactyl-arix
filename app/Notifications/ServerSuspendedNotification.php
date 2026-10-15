<?php

namespace Pterodactyl\Notifications;

use Pterodactyl\Models\User;
use Illuminate\Bus\Queueable;
use Pterodactyl\Models\Server;
use Illuminate\Notifications\Notification;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;

class ServerSuspendedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public Server $server,
        public User $user,
        public ?string $billingUrl = null,
        public int $deletionDays = 0,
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
            ->subject('Server Suspended: ' . $this->server->name)
            ->greeting('Hello ' . $this->user->username . ',')
            ->line('Your server has reached its expiration date and has been automatically suspended.')
            ->line('Server: ' . $this->server->name . ' (' . $this->server->uuidShort . ')');

        if ($this->deletionDays > 0) {
            $mail->line('Please note that suspended servers are retained for ' . $this->deletionDays . ' day(s) before being permanently removed from the system.');
        }

        if (!empty($this->billingUrl)) {
            $mail->action('Renew Server', $this->billingUrl);
        } else {
            $mail->action('View Server', route('index'));
        }

        $mail->line('If you believe this is an error or need assistance, please contact support.');

        return $mail;
    }
}
