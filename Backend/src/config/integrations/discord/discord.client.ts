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

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                `DISCORD_HTTP_${response.status}`,
            );
        }

        return data as T;
    }
}

