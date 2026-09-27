import React, { useEffect, useState } from 'react';
import { ServerContext } from '@/state/server';
import { useStoreState } from 'easy-peasy';
import { ApplicationStore } from '@/state';
import http from '@/api/http';

interface MigrationStatus {
    migrated: boolean;
    dest_url?: string;
    dest_uuid?: string;
    completed_at?: string;
}

/**
 * MigrationBanner
 *
 * Displayed on the server page if this server has been successfully migrated
 * to another panel. All interactive buttons (files, console, etc.) still work
 * on the source panel, but a prominent banner tells the user their server has
 * moved and provides a direct link to the new panel.
 *
 * The component polls /admin/arix/migration/server/{uuid}/check every 30s
 * to detect a newly-migrated state without requiring a page refresh.
 */
export default function MigrationBanner() {
    const uuid = ServerContext.useStoreState((s) => s.server.data?.uuid);
    const panelUrl = useStoreState((s: ApplicationStore) => s.settings.data?.arix ?? '');

    const [status, setStatus] = useState<MigrationStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [dismissed, setDismissed] = useState(false);

    const checkMigration = async () => {
        if (!uuid) return;
        try {
            const { data } = await http.get<MigrationStatus>(`/api/client/servers/${uuid}/migration-status`);
            setStatus(data);
        } catch {
            // API may not be available — silently fail
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        checkMigration();
        const interval = setInterval(checkMigration, 30_000);
        return () => clearInterval(interval);
    }, [uuid]);

    if (loading || !status?.migrated || dismissed) {
        return null;
    }

    const destUrl = status.dest_url ?? '';
    const destServerUrl = destUrl && status.dest_uuid
        ? `${destUrl}/server/${status.dest_uuid}`
        : destUrl;

    const completedDate = status.completed_at
        ? new Date(status.completed_at).toLocaleDateString()
        : 'recently';

    return (
        <div
            style={{
                position: 'relative',
                background: 'linear-gradient(135deg, rgba(108,92,231,0.18) 0%, rgba(0,184,148,0.12) 100%)',
                border: '1px solid rgba(108,92,231,0.4)',
                borderRadius: '10px',
                padding: '18px 20px',
                margin: '0 0 20px 0',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '16px',
            }}
        >
            {/* Icon */}
            <div style={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                background: 'rgba(108,92,231,0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                fontSize: 20,
            }}>
                🚀
            </div>

            {/* Content */}
            <div style={{ flex: 1 }}>
                <div style={{
                    fontWeight: 700,
                    fontSize: 14,
                    color: '#a29bfe',
                    marginBottom: 4,
                }}>
                    This server has been migrated
                </div>
                <div style={{
                    fontSize: 13,
                    color: 'rgba(255,255,255,0.65)',
                    lineHeight: 1.6,
                    marginBottom: 12,
                }}>
                    This server was successfully migrated to a new panel on <strong style={{ color: 'rgba(255,255,255,0.85)' }}>{completedDate}</strong>.
                    Your server files, configuration, and environment variables have been transferred.
                    Please access your server from the new panel going forward.
                    {' '}
                    <em style={{ opacity: 0.7 }}>This server on the original panel has been suspended.</em>
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    {destServerUrl && (
                        <a
                            href={destServerUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                                background: 'rgba(108,92,231,0.7)',
                                color: '#fff',
                                textDecoration: 'none',
                                padding: '8px 16px',
                                borderRadius: 7,
                                fontSize: 12.5,
                                fontWeight: 600,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                transition: 'background 0.2s',
                            }}
                        >
                            → Open Server on New Panel
                        </a>
                    )}
                    {destUrl && (
                        <a
                            href={destUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                                background: 'rgba(255,255,255,0.07)',
                                color: 'rgba(255,255,255,0.7)',
                                textDecoration: 'none',
                                padding: '8px 16px',
                                borderRadius: 7,
                                fontSize: 12.5,
                                fontWeight: 600,
                                border: '1px solid rgba(255,255,255,0.1)',
                            }}
                        >
                            Open New Panel Dashboard
                        </a>
                    )}
                </div>
            </div>

            {/* Dismiss */}
            <button
                onClick={() => setDismissed(true)}
                title="Dismiss (this session only)"
                style={{
                    position: 'absolute',
                    top: 10,
                    right: 10,
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'rgba(255,255,255,0.3)',
                    fontSize: 16,
                    lineHeight: 1,
                    padding: 4,
                }}
            >
                ✕
            </button>
        </div>
    );
}
