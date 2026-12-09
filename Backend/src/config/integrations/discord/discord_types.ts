export interface SendMessageParams {
    channelId: string;
    content: string;
}

export interface DiscordMessageResponse {
    messageId: string;
}

export interface DiscordApiError {
    status: number;
    code?: number;
    message?: string;
}

