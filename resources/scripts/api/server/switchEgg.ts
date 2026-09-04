import http from '@/api/http';

export interface SwitchEggResponse {
    success: boolean;
    switched: boolean;
    egg_id: number;
    egg_name?: string;
    startup?: string;
    image?: string;
    message?: string;
}

export default async (uuid: string, software: string, eggId?: number, version?: string, jarfile?: string): Promise<SwitchEggResponse> => {
    const { data } = await http.post(`/api/client/servers/${uuid}/startup/switch-egg`, {
        software,
        egg_id: eggId,
        version,
        jarfile,
    });

    return data;
};
