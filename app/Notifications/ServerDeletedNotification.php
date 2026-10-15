<?php

namespace Pterodactyl\Notifications;

use Pterodactyl\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;

class ServerDeletedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public User $user,
        public string $serverName,
        public string $serverUuidShort,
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
        return (new MailMessage())
            ->subject('Server Deleted: ' . $this->serverName)
            ->greeting('Hello ' . $this->user->username . ',')
            ->line('Your server has been permanently removed due to exceeding the suspension retention period.')
            ->line('Server: ' . $this->serverName . ' (' . $this->serverUuidShort . ')')
            ->line('All data associated with this server has been deleted from our systems.')
            ->action('Visit Client Area', route('index'));
    }
}
