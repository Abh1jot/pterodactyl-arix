import http from '@/api/http';

export default (uuid: string, url: string, directory: string, filename: string, foreground: boolean = false): Promise<void> => {
    return new Promise((resolve, reject) => {
        http.post(`/api/client/servers/${uuid}/files/pull`, { url, directory, filename, foreground })
            .then(() => resolve())
            .catch(reject);
    });
};