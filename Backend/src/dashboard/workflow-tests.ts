import type { FastifyPluginAsync } from 'fastify';
import { DiscordClient } from '../config/integrations/discord/discord.client';
import { DiscordService } from '../config/integrations/discord/discord.service';
import { fetchMessageSchema, sendMessageSchema } from '../config/integrations/discord/discord.schemas';
import database = require('../database/database');
import { apiKeyAuth } from '../middleware/api_key';

type TestRequest = {
    requestId: string;
    workflowId: string;
    workflowName: string;
    channelId: string;
} & (
    | { action: 'fetch_message'; messageId: string }
    | { action: 'list_messages'; limit: number }
    | { action: 'send_message'; content: string }
);

const body = {
    type: 'object',
    required: ['requestId', 'workflowId', 'workflowName', 'channelId', 'action'],
    properties: {
        requestId: { type: 'string', format: 'uuid' },
        workflowId: { type: 'string', minLength: 1 },
        workflowName: { type: 'string', minLength: 1 },
        ...fetchMessageSchema.params.properties,
        action: { enum: ['fetch_message', 'list_messages', 'send_message'] },
        limit: { type: 'integer', minimum: 1, maximum: 100 },
        content: sendMessageSchema.body.properties.content,
    },
    allOf: Object.entries({ fetch_message: 'messageId', list_messages: 'limit', send_message: 'content' })
        .map(([action, field]) => ({ if: { properties: { action: { const: action } } }, then: { required: [field] } })),
};

const discord = new DiscordService(new DiscordClient());

async function execute(input: TestRequest) {
    switch (input.action) {
        case 'fetch_message': {
            const message = await discord.fetchMessage(input.channelId, input.messageId);
            if (message?.id !== input.messageId) throw new Error('Discord returned an unexpected message.');
            return { result: message, messages: [message], sentId: null };
        }
        case 'list_messages': {
            const messages = await discord.listMessages(input.channelId, input.limit);
            if (!Array.isArray(messages) || messages.some(message => typeof message?.id !== 'string')) {
                throw new Error('Discord returned an invalid message list.');
            }
            return { result: messages, messages, sentId: null };
        }
        case 'send_message': {
            const result = await discord.sendMessage(input.channelId, input.content);
            if (!result?.messageId) throw new Error('Discord did not confirm the sent message.');
            return { result, messages: [], sentId: result.messageId };
        }
    }
}

export const workflowTests: FastifyPluginAsync = async app => {
    app.post<{ Body: TestRequest }>('/workflow-tests', { onRequest: apiKeyAuth, schema: { body } }, async (request, reply) => {
        const input = request.body;
        const { rows } = await database.pool.query<{ id: string }>(
            `INSERT INTO workflow_tests (request_id, workflow_id, workflow_name, channel_id, action)
             VALUES ($1, $2, $3, $4, $5) ON CONFLICT (request_id) DO NOTHING RETURNING id`,
            [input.requestId, input.workflowId, input.workflowName, input.channelId, input.action],
        );
        const test = rows[0];
        if (!test) return reply.code(409).send({ message: 'This test has already been submitted.' });

        const start = performance.now();
        let outcome;
        try {
            outcome = await execute(input);
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Discord request failed.';
            await database.pool.query(
                "UPDATE workflow_tests SET status = 'failed', duration_ms = $2, error = $3 WHERE id = $1",
                [test.id, Math.round(performance.now() - start), message],
            );
            return reply.code(error instanceof Error && 'statusCode' in error && typeof error.statusCode === 'number'
                ? error.statusCode : 502).send({ testId: test.id, message });
        }

        const duration = Math.round(performance.now() - start);
        const connection = await database.pool.connect();
        try {
            await connection.query('BEGIN');
            if (outcome.messages.length) {
                await connection.query(
                    'INSERT INTO workflow_test_messages (test_id, payload) SELECT $1, value FROM jsonb_array_elements($2::jsonb)',
                    [test.id, JSON.stringify(outcome.messages)],
                );
            }
            await connection.query(
                `UPDATE workflow_tests SET status = 'completed', duration_ms = $2, message_count = $3, sent_message_id = $4
                 WHERE id = $1`, [test.id, duration, outcome.messages.length, outcome.sentId],
            );
            await connection.query('COMMIT');
        } catch (error) {
            await connection.query('ROLLBACK');
            request.log.error({ err: error, testId: test.id }, 'Could not save Discord test result');
            return reply.code(503).send({ testId: test.id, message: 'Discord responded, but the result could not be saved.' });
        } finally {
            connection.release();
        }
        return reply.code(201).send({ testId: test.id, result: outcome.result });
    });
};
