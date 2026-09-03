import http from '@/api/http';

export interface DeployResponse {
    success: boolean;
    message: string;
    deployed_at?: string;
}

export default async (uuid: string): Promise<DeployResponse> => {
    const { data } = await http.post(`/api/client/servers/${uuid}/git/deploy`);
    return data;
};
