import type { FastifyPluginAsync } from "fastify";
import { DiscordClient } from "./discord.client";
import { DiscordService } from "./discord.service";
import { fetchMessageSchema, listChannelsSchema, listMessagesSchema, sendMessageSchema } from "./discord.schemas";
import { apiKeyAuth } from "../../../middleware/api_key";

const discordClient = new DiscordClient();
const discordService = new DiscordService(discordClient);

const discordRoutes: FastifyPluginAsync = async (fastify) => {
    fastify.get("/servers", { onRequest: apiKeyAuth }, async () => {
        return discordService.listServers();
    });

    fastify.get<{ Params: { serverId: string } }>(
        "/servers/:serverId/channels",
        {
            onRequest: apiKeyAuth,
            schema: listChannelsSchema,
        },
        async (request) => {
            return discordService.listChannels(request.params.serverId);
        },
    );

    fastify.get<{
        Params: { channelId: string; messageId: string };
    }>(
        "/channels/:channelId/messages/:messageId",
        {
            onRequest: apiKeyAuth,
            schema: fetchMessageSchema,
        },
        async (request) => {
            const { channelId, messageId } = request.params;
            return discordService.fetchMessage(channelId, messageId);
        },
    );

    fastify.get<{
        Params: { channelId: string };
        Querystring: { limit: number; before?: string };
    }>(
        "/channels/:channelId/messages",
        {
            onRequest: apiKeyAuth,
            schema: listMessagesSchema,
        },
        async (request) => {
            return discordService.listMessages(request.params.channelId, request.query.limit, request.query.before);
        }
    );

    fastify.post<{
        Params: { channelId: string };
        Body: { content: string };
    }>(
        "/channels/:channelId/messages",
        {
            onRequest: apiKeyAuth,
            schema: sendMessageSchema,
        },
        async (request, reply) => {
            const { channelId } = request.params;
            const { content } = request.body;

            const result = await discordService.sendMessage(
                channelId,
                content,
            );

            return reply.code(201).send(result);
        },
    );
};

export default discordRoutes;

