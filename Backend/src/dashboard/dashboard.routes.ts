import type { FastifyPluginAsync } from 'fastify';
import database = require('../database/database');
import { apiKeyAuth } from '../middleware/api_key';

type Filters = { period?: string; workflow?: string; integration?: string; before?: string; report?: string };
const databaseId = { type: 'string', pattern: '^[1-9][0-9]{0,18}$' };
const querystring = {
    type: 'object',
    properties: {
        period: { enum: ['7', '30', 'all'] },
        workflow: { type: 'string', minLength: 1 },
        integration: { type: 'string', minLength: 1 },
        before: databaseId,
        report: { enum: ['tests', 'completed', 'failures', 'performance'] },
    },
};

function filterValues(filters: Filters) {
    return [filters.period === 'all' ? null : Number(filters.period ?? 7), filters.workflow ?? null, filters.integration ?? null];
}

const filter = `($1::int IS NULL OR t.started_at >=
    (((now() AT TIME ZONE 'UTC')::date - ($1::int - 1))::timestamp AT TIME ZONE 'UTC'))
    AND ($2::text IS NULL OR t.workflow_id = $2)
    AND ($3::text IS NULL OR t.integration = $3)`;
const reading = "status = 'completed' AND action IN ('fetch_message','list_messages')";
const columns = `t.id::text, t.workflow_id, t.workflow_name, t.integration, t.action, t.channel_id, t.status,
    t.started_at, t.duration_ms, t.message_count, t.sent_message_id, t.error`;
const pageSize = 25;

function page(rows: { id: string }[]) {
    const items = rows.slice(0, pageSize);
    return { items, next: rows.length > pageSize ? items[pageSize - 1]?.id : null };
}

export const dashboardRoutes: FastifyPluginAsync = async app => {
    app.addHook('onRequest', apiKeyAuth);
    app.get('/catalog', async () => {
        const { rows } = await database.pool.query(
            `SELECT workflow_id AS id, (array_agg(workflow_name ORDER BY id DESC))[1] AS name,
                array_agg(DISTINCT integration) AS integrations
             FROM workflow_tests GROUP BY workflow_id ORDER BY name, workflow_id`,
        );
        return { workflows: rows, configured: process.env.DISCORD_BOT_TOKEN ? ['discord'] : [] };
    });

    app.get<{ Querystring: Filters }>('/summary', { schema: { querystring } }, async request => {
        const result = await database.pool.query(
            `WITH filtered AS (
                SELECT * FROM workflow_tests t WHERE ${filter}
            ), days AS (
                SELECT to_char(started_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day,
                    count(*)::int AS tests, sum(message_count)::int AS messages,
                    (count(*) FILTER (WHERE status = 'completed'))::int AS completed,
                    coalesce(sum(duration_ms) FILTER (WHERE status = 'completed'), 0)::float8 AS duration,
                    (count(*) FILTER (WHERE status = 'failed'))::int AS failures,
                    (count(*) FILTER (WHERE ${reading}))::int AS reads,
                    coalesce(sum(duration_ms) FILTER (WHERE ${reading}), 0)::float8 AS latency
                FROM filtered GROUP BY 1
            ), ranked AS (
                SELECT workflow_id, (array_agg(workflow_name ORDER BY id DESC))[1] AS name, count(*)::int AS tests
                FROM filtered GROUP BY workflow_id ORDER BY tests DESC, name, workflow_id LIMIT 3
            ), recent AS (
                SELECT ${columns} FROM filtered t ORDER BY t.started_at DESC, t.id DESC LIMIT 7
            )
            SELECT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS today,
                coalesce((SELECT json_agg(days ORDER BY day) FROM days), '[]') AS days,
                coalesce((SELECT json_agg(ranked ORDER BY tests DESC, name, workflow_id) FROM ranked), '[]') AS top,
                coalesce((SELECT json_agg(recent ORDER BY started_at DESC, id::bigint DESC) FROM recent), '[]') AS recent`,
            filterValues(request.query),
        );
        return result.rows[0];
    });

    app.get<{ Querystring: Filters }>('/tests', { schema: { querystring } }, async request => {
        const { report, before } = request.query;
        const conditions: Record<string, string> = {
            failures: "AND status = 'failed'",
            completed: "AND status = 'completed'",
            performance: request.query.integration === 'discord' ? `AND ${reading}` : "AND status = 'completed'",
        };
        const reportFilter = conditions[report ?? 'tests'] ?? '';
        const result = await database.pool.query(
            `SELECT ${columns} FROM workflow_tests t WHERE ${filter} ${reportFilter}
             AND ($4::numeric IS NULL OR t.id < $4) ORDER BY t.id DESC LIMIT $5`,
            [...filterValues(request.query), before ?? null, pageSize + 1],
        );
        return page(result.rows);
    });

    app.get<{ Querystring: Filters }>('/messages', { schema: { querystring } }, async request => {
        const result = await database.pool.query(
            `SELECT m.id::text, m.payload, t.id::text AS test_id, t.workflow_name, t.started_at
             FROM workflow_test_messages m JOIN workflow_tests t ON t.id = m.test_id
             WHERE ${filter} AND ($4::numeric IS NULL OR m.id < $4) ORDER BY m.id DESC LIMIT $5`,
            [...filterValues(request.query), request.query.before ?? null, pageSize + 1],
        );
        return page(result.rows);
    });

    app.get<{ Params: { id: string } }>('/tests/:id', {
        schema: { params: { type: 'object', properties: { id: databaseId }, required: ['id'] } },
    }, async (request, reply) => {
        const result = await database.pool.query(
            `SELECT ${columns}, coalesce((SELECT json_agg(payload ORDER BY id) FROM workflow_test_messages
             WHERE test_id = t.id), '[]') AS messages FROM workflow_tests t WHERE t.id = $1::numeric`, [request.params.id],
        );
        return result.rows[0] ?? reply.code(404).send({ message: 'Test not found.' });
    });
};
