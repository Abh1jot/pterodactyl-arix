import React, { useEffect, useState } from 'react';
import TitledGreyBox from '@/components/elements/TitledGreyBox';
import { ServerContext } from '@/state/server';
import { useStoreState } from 'easy-peasy';
import { ApplicationStore } from '@/state';
import getPaymenterBilling, { PaymenterBillingData } from '@/api/server/billing/getPaymenterBilling';
import Spinner from '@/components/elements/Spinner';
import { CreditCardIcon, ClockIcon, ExclamationIcon, CheckCircleIcon } from '@heroicons/react/outline';
import { LuExternalLink } from 'react-icons/lu';
import { format, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';

const BillingCard = () => {
    const { t } = useTranslation(['arix/server/dashboard', 'arix/utilities']);
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const showPrice = useStoreState((state: ApplicationStore) => state.settings.data?.arix.paymenter_show_price ?? true);
    const paymenterUrl = useStoreState((state: ApplicationStore) => state.settings.data?.arix.paymenter_url ?? '');
    const whmcsUrl = useStoreState((state: ApplicationStore) => state.settings.data?.arix.whmcs_url ?? '');

    const [loading, setLoading] = useState(true);
    const [billingData, setBillingData] = useState<PaymenterBillingData | null>(null);

    const portalUrl = (billingData?.provider === 'whmcs' ? whmcsUrl : paymenterUrl) || whmcsUrl || paymenterUrl;

    useEffect(() => {
        let isMounted = true;
        setLoading(true);

        getPaymenterBilling(uuid)
            .then((data) => {
                if (isMounted) {
                    setBillingData(data);
                    setLoading(false);
                }
            })
            .catch((err) => {
                console.error('Failed to fetch billing details:', err);
                if (isMounted) {
                    setBillingData(null);
                    setLoading(false);
                }
            });

        return () => {
            isMounted = false;
        };
    }, [uuid]);

    if (loading) {
        return (
            <TitledGreyBox title="Billing & Renewal">
                <div className="flex items-center justify-center py-8">
                    <Spinner size="small" />
                </div>
            </TitledGreyBox>
        );
    }

    if (!billingData || !billingData.linked) {
        return (
            <TitledGreyBox title="Billing & Renewal">
                <div className="py-4 text-center text-gray-400">
                    <CreditCardIcon className="w-8 h-8 mx-auto mb-2 text-gray-500 opacity-60" />
                    <p className="text-sm">No linked billing service detected for this server.</p>
                    {portalUrl && (
                        <a
                            href={portalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 mt-3 text-xs text-primary-400 hover:text-primary-300 transition-colors"
                        >
                            Open Billing Portal <LuExternalLink className="w-3.5 h-3.5" />
                        </a>
                    )}
                </div>
            </TitledGreyBox>
        );
    }

    const {
        product_name,
        service_id,
        status,
        price,
        currency,
        expires_at,
        days_until_due,
        is_due_soon,
        is_overdue,
        renewal_needed,
        renew_url,
        service_url,
    } = billingData;

    let formattedDate = 'N/A';
    if (expires_at) {
        try {
            formattedDate = format(parseISO(expires_at), 'MMM dd, yyyy');
        } catch (e) {
            formattedDate = expires_at.substring(0, 10);
        }
    }

    const statusBadgeClass =
        status === 'active' && !is_due_soon && !is_overdue
            ? 'text-green-400 bg-green-500/10 border border-green-500/20'
            : is_due_soon
            ? 'text-amber-400 bg-amber-500/10 border border-amber-500/30 animate-pulse'
            : is_overdue || status === 'suspended'
            ? 'text-red-400 bg-red-500/10 border border-red-500/30'
            : 'text-gray-300 bg-gray-600/30 border border-gray-600';

    const statusLabel =
        status === 'suspended'
            ? 'Suspended'
            : is_overdue
            ? 'Expired'
            : is_due_soon
            ? `Renews Soon (${days_until_due}d)`
            : status === 'active'
            ? 'Active'
            : (status || 'Unknown').toUpperCase();

    return (
        <TitledGreyBox title="Billing & Renewal">
            {/* Service & Product Header */}
            <div className="grid grid-cols-2 py-3 border-b-2 border-gray-600 items-center">
                <span className="text-gray-300 text-sm">Service:</span>
                <div className="flex items-center justify-between">
                    <span className="font-medium text-white truncate max-w-[140px] sm:max-w-none">
                        {product_name || 'Game Server'}
                    </span>
                    {service_id && (
                        <span className="text-xs text-gray-400 bg-gray-700/60 px-1.5 py-0.5 rounded">
                            {billingData.provider === 'whmcs' ? 'WHMCS #' : '#'}{service_id}
                        </span>
                    )}
                </div>
            </div>

            {/* Status */}
            <div className="grid grid-cols-2 py-3 border-b-2 border-gray-600 items-center">
                <span className="text-gray-300 text-sm">Status:</span>
                <div>
                    <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium ${statusBadgeClass}`}>
                        {status === 'active' && !is_due_soon ? (
                            <CheckCircleIcon className="w-3.5 h-3.5" />
                        ) : is_due_soon ? (
                            <ClockIcon className="w-3.5 h-3.5 text-amber-400" />
                        ) : (
                            <ExclamationIcon className="w-3.5 h-3.5 text-red-400" />
                        )}
                        {statusLabel}
                    </span>
                </div>
            </div>

            {/* Expiry / Renewal Date */}
            <div className="grid grid-cols-2 py-3 border-b-2 border-gray-600 items-center">
                <span className="text-gray-300 text-sm">Renewal Date:</span>
                <div>
                    <span className="text-white font-medium">{formattedDate}</span>
                    {days_until_due !== null && days_until_due !== undefined && (
                        <span className={`block text-xs mt-0.5 ${is_due_soon ? 'text-amber-400 font-semibold' : is_overdue ? 'text-red-400 font-semibold' : 'text-gray-400'}`}>
                            {days_until_due > 1
                                ? `(${days_until_due} days remaining)`
                                : days_until_due === 1
                                ? '(Tomorrow)'
                                : days_until_due === 0
                                ? '(Today)'
                                : `(${Math.abs(days_until_due)} days overdue)`}
                        </span>
                    )}
                </div>
            </div>

            {/* Price (Optional) */}
            {showPrice && price && (
                <div className="grid grid-cols-2 py-3 border-b-2 border-gray-600 items-center">
                    <span className="text-gray-300 text-sm">Price:</span>
                    <span className="text-white font-medium">
                        {price} {currency || 'USD'}
                    </span>
                </div>
            )}

            {/* Action Buttons */}
            <div className="pt-4 flex flex-col sm:flex-row gap-2">
                {renewal_needed && renew_url ? (
                    <a
                        href={renew_url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-semibold text-sm rounded-btn shadow-lg shadow-orange-500/20 transition-all transform hover:-translate-y-0.5"
                    >
                        <CreditCardIcon className="w-4 h-4" />
                        Renew Now
                        <LuExternalLink className="w-3.5 h-3.5 opacity-80" />
                    </a>
                ) : null}

                {service_url && (
                    <a
                        href={service_url}
                        target="_blank"
                        rel="noreferrer"
                        className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs text-gray-300 hover:text-white bg-gray-700/50 hover:bg-gray-700 rounded-btn transition-colors ${
                            !renewal_needed ? 'w-full' : ''
                        }`}
                    >
                        Manage in {billingData.provider === 'whmcs' ? 'WHMCS' : 'Paymenter'} <LuExternalLink className="w-3 h-3 opacity-70" />
                    </a>
                )}
            </div>
        </TitledGreyBox>
    );
};

export default BillingCard;
