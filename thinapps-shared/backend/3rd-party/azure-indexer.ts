import { AsyncService } from 'civkit';
import _ from 'lodash';
import { ProxyAgent, fetch } from 'undici';
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import FormData from 'form-data';
import { randomUUID } from 'crypto';

type AzureCredentials = {
    tenantId: string,
    clientId: string,
    clientSecret: string,
    subscriptionKey: string,
    subscriptionId: string,
    resourceGroupName: string,
    accountName: string,
    apiVersion: string,
    region: string,
    accountId: string,
};

class AzureLoginHTTP extends AsyncService {
    name = 'AzureLogin';
    baseOptions: Record<string, any> = {};
    constructor(
        public credentials: AzureCredentials,
        public baseUri: string = 'https://login.microsoftonline.com',
    ) {
        super();
    }
    async getToken({ resource }: { resource: string; }): Promise<string> {
        const params = new URLSearchParams({
            grant_type: 'client_credentials',
            client_id: this.credentials.clientId,
            client_secret: this.credentials.clientSecret,
            resource: resource,
        });

        let agent!: ProxyAgent;
        const proxyUri = process.env.http_proxy;
        if (proxyUri) {
            agent = new ProxyAgent({
                uri: proxyUri
            });
        }
        if (agent) {
          this.baseOptions.dispatcher = agent;
        }

        const r = await fetch(`${this.baseUri}/${this.credentials.tenantId}/oauth2/token`, {
            ...this.baseOptions,
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Cache-Control': 'no-cache',
                'Ocp-Apim-Subscription-Key': this.credentials.subscriptionKey,
            },
            body: params.toString(),
        });
        const bearerToken = (await r.json() as any).access_token;
        return bearerToken;
    }
}

class AzureManagementHTTP extends AsyncService {
    name = 'AzureManagement';
    baseOptions: Record<string, any> = {};
    constructor(
        public credentials: AzureCredentials,
        public baseUri: string = 'https://management.azure.com',
    ) {
        super();
    }
    async getToken({ bearerToken }: { bearerToken: string; }): Promise<string> {
        let agent!: ProxyAgent;
        const proxyUri = process.env.http_proxy;
        if (proxyUri) {
            agent = new ProxyAgent({
                uri: proxyUri
            });
        }
        if (agent) {
          this.baseOptions.dispatcher = agent;
        }

        const r = await fetch(`${this.baseUri}/subscriptions/${this.credentials.subscriptionId}/resourceGroups/${this.credentials.resourceGroupName}/providers/Microsoft.VideoIndexer/accounts/${this.credentials.accountName}/generateAccessToken?api-version=${this.credentials.apiVersion}`, {
            ...this.baseOptions,
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${bearerToken}`,
                'Cache-Control': 'no-cache',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                permissionType: "Contributor",
                scope: "Account"
            })
        });
        const accessToken = (await r.json() as any).accessToken;
        return accessToken;
    }
}

const withAzureManagement = async (credentials: AzureCredentials): Promise<string> => {
    const azureLogin = new AzureLoginHTTP(credentials);
    const azureManagement = new AzureManagementHTTP(credentials);
    const bearerToken = await azureLogin.getToken({ resource: azureManagement.baseUri });
    const accessToken = await azureManagement.getToken({ bearerToken });
    return accessToken;
};

export class AzureIndexerHTTP extends AsyncService {
    name = 'AzureIndexer';
    videoUrl = '';
    headers = {};
    baseOptions: Record<string, any> = {};
    constructor(
        public credentials: AzureCredentials,
        public baseUri: string = 'https://api.videoindexer.ai',
        public auth = withAzureManagement
    ) {
        super();
        this.videoUrl = `${this.baseUri}/${this.credentials.region}/Accounts/${this.credentials.accountId}/Videos`;
        this.headers = {
            'Cache-Control': 'no-cache',
            'Ocp-Apim-Subscription-Key': this.credentials.subscriptionKey,
        };

        let agent!: ProxyAgent;
        const proxyUri = process.env.http_proxy;
        if (proxyUri) {
            agent = new ProxyAgent({
                uri: proxyUri
            });
        }
        if (agent) {
          this.baseOptions.dispatcher = agent;
        }
    }

    async uploadAndIndex(videoPath: string) {
        const accessToken = await this.auth(this.credentials);
        const fileBase = path.parse(videoPath).base;
        const formData = new FormData();
        formData.append('file', fs.createReadStream(videoPath), { filename: fileBase });
        const url = `${this.videoUrl}?accessToken=${accessToken}&name=${fileBase}`;
        const headers = { ...this.headers, ...formData.getHeaders() };
        const upload = await axios.post(url, formData, { headers });
        return upload.data;
    }

    async uploadAndIndexByUrl(videoUrl: string) {
        const accessToken = await this.auth(this.credentials);
        // TODO: check if it is possible to check video existence by name in the future
        // const urlObj = new URL(decodeURIComponent(videoUrl));
        // const name = urlObj.pathname.split('/').pop();
        // console.log(`\n\nuploading video to Azure Indexer with name ${name}\n\n`);
        const sessionId = randomUUID();
        const url = `${this.videoUrl}?accessToken=${accessToken}&name=${sessionId}&videoUrl=${encodeURIComponent(videoUrl)}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: this.headers,
            ...this.baseOptions,
        });
        if (!response.ok) {
            const message = await response.text();
            throw new Error(`Upload video failed: ${message}`);
        }
        const upload = await response.json();
        return upload;
    }

    async getInsights(videoId: string) {
        const accessToken = await this.auth(this.credentials);
        const url = `${this.videoUrl}/${videoId}/Index?accessToken=${accessToken}`;
        const r = await fetch(url, {
            method: 'GET',
            headers: this.headers,
            ...this.baseOptions,
        });
        if (!r.ok) {
            const message = await r.text();
            throw new Error(`Get video insights failed: ${message}`);
        }
        const insights = await r.json() as any;
        console.log(`\n\n got video insights: ${JSON.stringify(insights)} \n\n`)
        return insights;
    }

    async getThumbnail(videoId: string, thumbnailId: string) {
        const accessToken = await this.auth(this.credentials);
        const url = `${this.videoUrl}/${videoId}/Thumbnails/${thumbnailId}?format=Base64&accessToken=${accessToken}`;
        const r = await fetch(url, {
            method: 'GET',
            headers: this.headers,
            ...this.baseOptions,
        });
        const thumbnail = `data:image/png;base64,${await r.text()}`;
        return { thumbnail };
    }

    async getVideoCaption(videoId: string) {
        const accessToken = await this.auth(this.credentials);
        const url = `${this.videoUrl}/${videoId}/Captions?format=Txt&language=en-US&accessToken=${accessToken}`;
        const r = await fetch(url, {
            method: 'GET',
            headers: this.headers,
            ...this.baseOptions,
        });

        console.log(`\n\n got video caption for url ${url} \n\n`);

        if (!r.ok) {
            throw new Error('Get video caption failed');
        }
        const caption = await r.text();
        return caption;
    }

    async deleteVideoById(videoId: string) {
        const accessToken = await this.auth(this.credentials);
        const url = `${this.videoUrl}/${videoId}?accessToken=${accessToken}`;
        const r = await fetch(url, {
            method: 'DELETE',
            headers: this.headers,
            ...this.baseOptions,
        });
        if (!r.ok) {
            throw new Error(`Delete video ${videoId} failed`);
        }

        return await r.text();
    }

    async getVideoList() {
        const accessToken = await this.auth(this.credentials);
        const r = await fetch(`${this.videoUrl}?accessToken=${
            accessToken
        }`, {
            method: 'GET',
            headers: this.headers,
            ...this.baseOptions,
        });

        if (!r.ok) {
            const message = await r.text();
            throw new Error(`Get video list failed: ${message}`);
        }
        return await r.json();
    }
}
