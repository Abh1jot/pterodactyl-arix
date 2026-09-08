import React, { useEffect, useState, useCallback } from 'react';
import { useStoreState } from 'easy-peasy';
import { ApplicationStore } from '@/state';
import { Dialog } from '@/components/elements/dialog';
import { Button } from '@/components/elements/button/index';
import classNames from 'classnames';

const STORAGE_KEY_LAST = 'arix_tp_last_prompt';
const STORAGE_KEY_VERSION = 'arix_tp_prompt_version';

export default () => {
    const arixSettings = useStoreState((state: ApplicationStore) => state.settings.data?.arix);

    const trustpilotUrl = arixSettings?.trustpilot_url || '';
    const buttonEnabled = arixSettings?.trustpilot_button_enabled ?? false;
    const buttonText = arixSettings?.trustpilot_button_text || 'Review us on Trustpilot';
    const buttonPosition = arixSettings?.trustpilot_button_position || 'bottom-right';
    const buttonBg = arixSettings?.trustpilot_button_bg || '#00b67a';
    const buttonFg = arixSettings?.trustpilot_button_fg || '#ffffff';
    const buttonAction = arixSettings?.trustpilot_button_action || 'modal';

    const popupEnabled = arixSettings?.trustpilot_popup_enabled ?? false;
    const popupFrequency = Math.max(1, parseInt(String(arixSettings?.trustpilot_popup_frequency || 7), 10));
    const promptVersion = arixSettings?.trustpilot_prompt_version || 1;
    const popupTitle = arixSettings?.trustpilot_popup_title || 'Enjoying our server hosting?';
    const popupMessage = arixSettings?.trustpilot_popup_message || 'We would really appreciate it if you could take 30 seconds to leave us a quick review on Trustpilot!';
    const popupDismiss = arixSettings?.trustpilot_popup_dismiss || 'Maybe Later';

    const [showPopup, setShowPopup] = useState(false);

    // Synchronize prompt version: if admin bumped version to reset timers for all users, clear prompt cache
    useEffect(() => {
        try {
            const storedVersion = localStorage.getItem(STORAGE_KEY_VERSION);
            const currentVersionStr = String(promptVersion);
            if (storedVersion && storedVersion !== currentVersionStr) {
                // Version changed on server: reset local timer so user sees prompt again
                localStorage.removeItem(STORAGE_KEY_LAST);
                localStorage.setItem(STORAGE_KEY_VERSION, currentVersionStr);
            } else if (!storedVersion) {
                localStorage.setItem(STORAGE_KEY_VERSION, currentVersionStr);
            }
        } catch {
            // LocalStorage inaccessible
        }
    }, [promptVersion]);

    // Check timer and display popup if due
    const evaluateTimer = useCallback((delayMs = 2500) => {
        if (!trustpilotUrl || !popupEnabled) return;

        try {
            const lastPromptStr = localStorage.getItem(STORAGE_KEY_LAST);
            const now = Date.now();
            const intervalMs = popupFrequency * 24 * 60 * 60 * 1000;

            let isDue = false;

            if (!lastPromptStr) {
                // First panel visit or timer reset
                isDue = true;
            } else {
                const lastPrompt = parseInt(lastPromptStr, 10);
                if (isNaN(lastPrompt) || lastPrompt > now) {
                    // Corrupt or invalid timestamp: heal and trigger
                    isDue = true;
                } else if ((now - lastPrompt) >= intervalMs) {
                    // Configured interval has elapsed
                    isDue = true;
                }
            }

            if (isDue) {
                const timer = setTimeout(() => {
                    setShowPopup(true);
                }, delayMs);
                return () => clearTimeout(timer);
            }
        } catch {
            // LocalStorage fallback
        }
    }, [trustpilotUrl, popupEnabled, popupFrequency]);

    // Initial check on mount or settings change
    useEffect(() => {
        const cleanup = evaluateTimer(2500);
        return () => {
            if (cleanup) cleanup();
        };
    }, [evaluateTimer]);

    // Visibility / tab focus listener: re-check when user wakes PC or switches back to panel tab
    useEffect(() => {
        const handleFocusOrVisibility = () => {
            if (document.visibilityState === 'visible') {
                evaluateTimer(1500);
            }
        };

        document.addEventListener('visibilitychange', handleFocusOrVisibility);
        window.addEventListener('focus', handleFocusOrVisibility);

        // Also check periodically every 15 minutes for long-lived tabs
        const ticker = setInterval(() => {
            evaluateTimer(1000);
        }, 15 * 60 * 1000);

        return () => {
            document.removeEventListener('visibilitychange', handleFocusOrVisibility);
            window.removeEventListener('focus', handleFocusOrVisibility);
            clearInterval(ticker);
        };
    }, [evaluateTimer]);

    // Expose window debugging and custom DOM events for on-demand trigger & testing
    useEffect(() => {
        const handleShowEvent = () => setShowPopup(true);
        const handleResetEvent = () => {
            try {
                localStorage.removeItem(STORAGE_KEY_LAST);
            } catch {}
            setShowPopup(true);
        };

        // Attach global window utilities
        (window as any).arixShowReviewPopup = () => setShowPopup(true);
        (window as any).arixResetReviewTimer = () => {
            try {
                localStorage.removeItem(STORAGE_KEY_LAST);
            } catch {}
            setShowPopup(true);
        };
        (window as any).arixGetReviewTimerStatus = () => {
            try {
                const lastPromptStr = localStorage.getItem(STORAGE_KEY_LAST);
                const now = Date.now();
                const intervalMs = popupFrequency * 24 * 60 * 60 * 1000;
                if (!lastPromptStr) {
                    return { isDue: true, remainingDays: 0, remainingHours: 0, lastPrompt: null };
                }
                const lastPrompt = parseInt(lastPromptStr, 10);
                const elapsed = now - lastPrompt;
                const remainingMs = Math.max(0, intervalMs - elapsed);
                return {
                    isDue: remainingMs === 0,
                    remainingDays: Math.ceil(remainingMs / (24 * 60 * 60 * 1000)),
                    remainingHours: Math.ceil(remainingMs / (60 * 60 * 1000)),
                    lastPrompt: new Date(lastPrompt),
                };
            } catch {
                return { isDue: true, remainingDays: 0, remainingHours: 0, lastPrompt: null };
            }
        };

        window.addEventListener('arix:show-review-popup', handleShowEvent);
        window.addEventListener('arix:reset-review-timer', handleResetEvent);

        return () => {
            window.removeEventListener('arix:show-review-popup', handleShowEvent);
            window.removeEventListener('arix:reset-review-timer', handleResetEvent);
        };
    }, [popupFrequency]);

    const handleDismiss = () => {
        try {
            localStorage.setItem(STORAGE_KEY_LAST, Date.now().toString());
        } catch {}
        setShowPopup(false);
    };

    const handleReviewClick = () => {
        try {
            localStorage.setItem(STORAGE_KEY_LAST, Date.now().toString());
        } catch {}
        setShowPopup(false);
        window.open(trustpilotUrl, '_blank', 'noopener,noreferrer');
    };

    const handleFloatingButtonClick = (e: React.MouseEvent) => {
        if (buttonAction === 'modal') {
            e.preventDefault();
            setShowPopup(true);
        }
    };

    if (!trustpilotUrl) {
        return null;
    }

    // Position CSS classes for floating button with mobile safe spacing
    const positionClasses = {
        'bottom-right': 'bottom-4 right-4 sm:bottom-6 sm:right-6',
        'bottom-left': 'bottom-4 left-4 sm:bottom-6 sm:left-6',
        'top-right': 'top-16 right-4 sm:top-20 sm:right-6',
        'top-left': 'top-16 left-4 sm:top-20 sm:left-6',
    }[buttonPosition] || 'bottom-4 right-4 sm:bottom-6 sm:right-6';

    return (
        <>
            {/* Floating Review Pill Button */}
            {buttonEnabled && (
                <a
                    href={trustpilotUrl}
                    target={'_blank'}
                    rel={'noopener noreferrer'}
                    onClick={handleFloatingButtonClick}
                    title={buttonAction === 'modal' ? `${buttonText} (Click to open review prompt)` : buttonText}
                    className={classNames(
                        'fixed z-40 inline-flex items-center gap-2 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-full font-semibold text-xs transition duration-300 transform hover:-translate-y-1 hover:scale-105 shadow-lg backdrop-blur-md cursor-pointer',
                        positionClasses
                    )}
                    style={{
                        backgroundColor: buttonBg,
                        color: buttonFg,
                        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
                    }}
                >
                    {/* Trustpilot Star Icon SVG */}
                    <svg className={'w-4 h-4 flex-shrink-0'} viewBox={'0 0 24 24'} fill={'currentColor'}>
                        <path d={'M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z'} />
                    </svg>
                    <span className={'truncate max-w-[180px] sm:max-w-none'}>{buttonText}</span>
                </a>
            )}

            {/* Periodic Review Prompt Dialog */}
            <Dialog
                open={showPopup}
                onClose={handleDismiss}
                title={''}
            >
                <div className={'text-center p-1 sm:p-2'}>
                    {/* Trustpilot 5 Stars Banner Graphic */}
                    <div className={'flex items-center justify-center gap-1.5 mb-4 text-[#00b67a]'}>
                        {[...Array(5)].map((_, i) => (
                            <div key={i} className={'w-7 h-7 sm:w-8 sm:h-8 rounded bg-[#00b67a] text-white flex items-center justify-center shadow-md'}>
                                <svg className={'w-4 h-4 sm:w-5 sm:h-5'} viewBox={'0 0 24 24'} fill={'currentColor'}>
                                    <path d={'M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z'} />
                                </svg>
                            </div>
                        ))}
                    </div>

                    <h3 className={'text-base sm:text-lg font-bold text-gray-100 mb-2'}>{popupTitle}</h3>
                    <p className={'text-xs sm:text-sm text-gray-300 leading-relaxed mb-4 max-w-md mx-auto'}>
                        {popupMessage}
                    </p>

                    <p className={'text-[11px] text-gray-400 mb-5'}>
                        You will be reminded again in <span className={'font-semibold text-gray-200'}>{popupFrequency} {popupFrequency === 1 ? 'day' : 'days'}</span>.
                    </p>

                    <div className={'flex flex-col-reverse sm:flex-row items-center justify-center gap-2.5 pt-1'}>
                        <Button.Text onClick={handleDismiss} className={'w-full sm:w-auto text-xs text-gray-400 hover:text-gray-200 py-2'}>
                            {popupDismiss}
                        </Button.Text>
                        <button
                            onClick={handleReviewClick}
                            className={'w-full sm:w-auto px-5 py-2.5 rounded-component text-xs font-bold text-white transition duration-200 shadow-md flex items-center justify-center gap-2'}
                            style={{ backgroundColor: buttonBg }}
                        >
                            <svg className={'w-4 h-4'} viewBox={'0 0 24 24'} fill={'currentColor'}>
                                <path d={'M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z'} />
                            </svg>
                            Write a Review on Trustpilot
                        </button>
                    </div>
                </div>
            </Dialog>
        </>
    );
};
