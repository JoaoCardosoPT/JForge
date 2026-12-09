import { DiscordClient } from "./discord.client";

type DiscordResource = { 
    id: string; 
    name: string 
};

export class DiscordService {
    constructor(
        private readonly client: DiscordClient,
    ) {}

    async sendMessage(
        channelId: string,
        content: string,
    ) {
        const data = await this.client.request<{ id: string }>(
            `/channels/${channelId}/messages`,
            {
                method: "POST",
                body: JSON.stringify({
                    content,
                    allowed_mentions: { parse: [] },
                }),
            },
        );

        return {
            messageId: data.id,
        };
    }

    async fetchMessage(
        channelId: string,
        messageId: string,
    ) {
        return this.client.request(
            `/channels/${channelId}/messages/${messageId}`,
        );
    }

    async listMessages(
        channelId: string,
        limit: number,
    ) {
        return this.client.request(
            `/channels/${channelId}/messages?limit=${limit}`,
        );
    }
    async listServers() {
        const servers = await this.client.request<{id: string; name: string}[]>(
            "/users/@me/guilds",
        );
        return servers.map(({id, name}) => ({ id, name }));
    }

    async listChannels(serverId: string) {
        const channels = await this.client.request<{id: string; name: string}[]>(
            `/guilds/${serverId}/channels`,
        );
        return channels.map(({id, name}) => ({ id, name }));
    }
}

