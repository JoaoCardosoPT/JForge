// http communication with our discord API
export class DiscordClient {
    private readonly baseUrl = "https://discord.com/api/v10";

    private get token(): string {
        const token = process.env.DISCORD_BOT_TOKEN;

        if (!token) {
            throw new Error("DISCORD_NOT_CONFIGURED");
        }

        return token;
    }

    async request<T>(
        endpoint: string,
        options: RequestInit = {},
    ): Promise<T> {
        const response = await fetch(
            `${this.baseUrl}${endpoint}`,
            {
                ...options,
                headers: {
                    Authorization: `Bot ${this.token}`,
                    "Content-Type": "application/json",
                    ...options.headers,
                },
                signal: AbortSignal.timeout(10_000),
            },
        );

        if (!response.ok) {
            throw Object.assign(new Error(`Discord request failed (HTTP ${response.status}).`), {
                statusCode: [403, 404, 429].includes(response.status) ? response.status : 502,
            });
        }

        return await response.json() as T;
    }
}

