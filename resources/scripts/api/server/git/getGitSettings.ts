import http from '@/api/http';

export interface GitSettings {
    repo_url: string;
    branch: string;
    has_token: boolean;
    masked_token: string;
    auto_install: boolean;
    auto_restart: boolean;
    custom_command: string;
    webhook_secret: string;
    webhook_url: string;
    last_deployed_at: string | null;
    last_deploy_status: 'success' | 'failed' | null;
}

export default async (uuid: string): Promise<GitSettings> => {
    const { data } = await http.get(`/api/client/servers/${uuid}/git`);
    return data;
};
