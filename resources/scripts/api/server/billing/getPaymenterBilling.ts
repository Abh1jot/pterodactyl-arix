import http from '@/api/http';

export interface PaymenterBillingData {
    enabled: boolean;
    linked: boolean;
    provider?: 'paymenter' | 'whmcs';
    service_id?: number;
    product_name?: string;
    status?: 'active' | 'suspended' | 'cancelled' | 'pending' | string;
    price?: string;
    currency?: string;
    expires_at?: string;
    created_at?: string;
    days_until_due?: number;
    is_due_soon?: boolean;
    is_overdue?: boolean;
    renewal_needed?: boolean;
    unpaid_invoice_id?: number | string | null;
    renew_url?: string;
    service_url?: string;
    message?: string;
}

export default async (uuid: string): Promise<PaymenterBillingData> => {
    const { data } = await http.get(`/api/client/servers/${uuid}/billing`);
    return data;
};
