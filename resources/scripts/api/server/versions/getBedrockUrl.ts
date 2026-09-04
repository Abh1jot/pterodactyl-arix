import http from '@/api/http';

export interface BedrockUrlResponse {
    url: string;
    version: string;
}

export default async (uuid: string, version: string, isDev?: boolean): Promise<string> => {
    const { data } = await http.get<BedrockUrlResponse>(`/api/client/servers/${uuid}/versions/bedrock-url`, {
        params: {
            version,
            dev: isDev ? '1' : '0',
        },
    });

    return data.url;
};
