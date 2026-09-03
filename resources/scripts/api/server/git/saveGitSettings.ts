import http from '@/api/http';
import { GitSettings } from './getGitSettings';

export interface SaveGitSettingsPayload {
    repo_url: string;
    branch: string;
    access_token?: string;
    auto_install: boolean;
    auto_restart: boolean;
    custom_command?: string;
}

export default async (uuid: string, payload: SaveGitSettingsPayload): Promise<GitSettings> => {
    const { data } = await http.post(`/api/client/servers/${uuid}/git`, payload);
    return data;
};
