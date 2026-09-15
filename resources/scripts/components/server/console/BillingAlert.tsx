import React, { useEffect, useState } from 'react';
import { ServerContext } from '@/state/server';
import { useStoreState } from 'easy-peasy';
import { ApplicationStore } from '@/state';
import getPaymenterBilling, { PaymenterBillingData } from '@/api/server/billing/getPaymenterBilling';
import { CreditCardIcon, ClockIcon, ExclamationIcon } from '@heroicons/react/outline';
import { LuExternalLink } from 'react-icons/lu';
import { format, parseISO } from 'date-fns';

const BillingAlert = () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data?.uuid);
    const paymenterEnabled = useStoreState((state: ApplicationStore) => state.settings.data?.arix.paymenter_enabled ?? false);
    const whmcsEnabled = useStoreState((state: ApplicationStore) => state.settings.data?.arix.whmcs_enabled ?? false);
    const isEnabled = paymenterEnabled || whmcsEnabled;
    const showConsoleBanner = useStoreState((state: ApplicationStore) => state.settings.data?.arix.paymenter_console_banner ?? true);

    const [billingData, setBillingData] = useState<PaymenterBillingData | null>(null);

    useEffect(() => {
        if (!uuid || !isEnabled || !showConsoleBanner) return;

        let isMounted = true;
        getPaymenterBilling(uuid)
            .then((data) => {
                if (isMounted) setBillingData(data);
            })
            .catch(() => {
                if (isMounted) setBillingData(null);
            });

        return () => {
            isMounted = false;
        };
    }, [uuid, isEnabled, showConsoleBanner]);

    if (!isEnabled || !showConsoleBanner || !billingData || !billingData.linked || !billingData.renewal_needed) {
        return null;
    }

    const { expires_at, days_until_due, is_due_soon, is_overdue, status, renew_url, product_name } = billingData;

    let formattedDate = 'soon';
    if (expires_at) {
        try {
            formattedDate = format(parseISO(expires_at), 'MMM dd, yyyy');
        } catch (e) {
            formattedDate = expires_at.substring(0, 10);
        }
    }

    const isSuspended = status === 'suspended' || is_overdue;

    return (
        <div
            className={`mb-4 p-4 rounded-box border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md ${
                isSuspended
                    ? 'bg-red-950/40 border-red-500/40 text-red-200'
                    : 'bg-amber-950/40 border-amber-500/40 text-amber-200'
            }`}
        >
            <div className="flex items-center gap-3">
                <div
                    className={`p-2 rounded-full ${
                        isSuspended ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400 animate-pulse'
                    }`}
                >
                    {isSuspended ? (
                        <ExclamationIcon className="w-5 h-5" />
                    ) : (
                        <ClockIcon className="w-5 h-5" />
                    )}
                </div>
                <div>
                    <h4 className="font-semibold text-white text-sm">
                        {isSuspended ? 'Service Suspended / Expired' : 'Service Renewal Required'}
                    </h4>
                    <p className="text-xs text-gray-300 mt-0.5">
                        {isSuspended
                            ? `Your service for ${product_name || 'this server'} has expired. Renew now to restore full access.`
                            : `Your service expires on ${formattedDate} (${
                                  days_until_due === 0
                                      ? 'Today'
                                      : days_until_due === 1
                                      ? 'Tomorrow'
                                      : `${days_until_due} days remaining`
                              }). Renew now to prevent downtime.`}
                    </p>
                </div>
            </div>

            {renew_url && (
                <a
                    href={renew_url}
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex items-center gap-1.5 px-4 py-2 font-medium text-xs rounded-btn text-white whitespace-nowrap transition-all shadow-sm ${
                        isSuspended
                            ? 'bg-red-600 hover:bg-red-700 shadow-red-600/30'
                            : 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 shadow-orange-500/20'
                    }`}
                >
                    <CreditCardIcon className="w-3.5 h-3.5" />
                    Renew Now
                    <LuExternalLink className="w-3 h-3 opacity-80" />
                </a>
            )}
        </div>
    );
};

export default BillingAlert;
