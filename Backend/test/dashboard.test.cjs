const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const Fastify = require('fastify');
const { Pool } = require('pg');

test('channel history accepts a channel and a cursor and preserves the single-message endpoint', async t => {
    process.env.JFORGE_API_KEY = 'test-key';
    process.env.DISCORD_BOT_TOKEN = 'test-token';
    const app = Fastify();
    t.after(() => app.close());
    await app.register(require('../src/config/integrations/discord/discord.routes.ts').default);
    let lastUrl;
    t.mock.method(globalThis, 'fetch', async url => {
        lastUrl = new URL(url);
        return Response.json(lastUrl.pathname.endsWith('/42') ? { id: '42' } : []);
    });
    const read = url => app.inject({ url, headers: { authorization: 'Bearer test-key' } });
    assert.equal((await app.inject('/channels/123/messages')).statusCode, 401);
    assert.deepEqual((await read('/channels/123/messages')).json(), []);
    assert.equal(lastUrl.search, '?limit=50');
    assert.equal((await read('/channels/123/messages?before=42&limit=1')).statusCode, 200);
    assert.equal(lastUrl.searchParams.get('before'), '42');
    assert.equal(lastUrl.searchParams.get('limit'), '1');
    assert.equal((await read('/channels/123/messages?limit=101')).statusCode, 400);
    assert.equal((await read('/channels/123/messages?before=bad')).statusCode, 400);
    assert.deepEqual((await read('/channels/123/messages/42')).json(), { id: '42' });
});

test('messages, action tests and dashboard share the expected reporting history', {
    skip: !process.env.JFORGE_TEST_DATABASE_URL && 'Set JFORGE_TEST_DATABASE_URL to run against PostgreSQL.',
}, async t => {
    const url = process.env.JFORGE_TEST_DATABASE_URL;
    const admin = new Pool({ connectionString: url });
    const schema = 'dashboard_test_' + randomUUID().replaceAll('-', '');
    await admin.query('CREATE SCHEMA ' + schema);
    const scopedUrl = new URL(url);
    scopedUrl.searchParams.set('options', '-c search_path=' + schema);
    process.env.DATABASE_URL = scopedUrl.href;
    process.env.JFORGE_API_KEY = 'test-key';
    process.env.DISCORD_BOT_TOKEN = 'test-token';
    const database = require('../src/database/database.ts');
    const app = Fastify();
    t.after(async () => {
        await app.close();
        await database.pool.end();
        await admin.query('DROP SCHEMA ' + schema + ' CASCADE');
        await admin.end();
    });
    await database.connectDatabase();
    await database.connectDatabase();
    await app.register(require('../src/routes/index.ts'), { prefix: '/api' });

    const messages = Array.from({ length: 30 }, (_, i) => ({
        id: String(100 - i), channel_id: '123', content: 'hello ' + i,
        timestamp: '2021-01-01T10:00:00Z', author: { id: '987', username: 'test' }, attachments: [],
    }));
    let fail = false;
    let lastUrl;
    let calls = 0;
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        calls++;
        lastUrl = new URL(url);
        if (fail) return Response.json({}, { status: 429 });
        if (options.method === 'POST') return Response.json({ id: '555' });
        if (lastUrl.pathname.endsWith('/messages/100')) return Response.json(messages[0]);
        return Response.json(lastUrl.searchParams.has('before') ? [] : messages);
    });
    const headers = { authorization: 'Bearer test-key' };
    const get = url => app.inject({ method: 'GET', url: '/api/' + url, headers });
    const run = (action, fields) => app.inject({
        method: 'POST', url: '/api/workflow-tests', headers,
        payload: { requestId: randomUUID(), workflowId: 'w1', workflowName: 'Triage', channelId: '123', action, ...fields },
    });
    assert.equal((await app.inject('/api/dashboard/summary')).statusCode, 401);
    assert.equal((await get('discord/channels/123/messages')).statusCode, 200);
    assert.deepEqual((await get('dashboard/summary')).json().days, []);
    assert.equal((await run('list_messages', {})).statusCode, 400);
    const fetched = await run('fetch_message', { messageId: '100' });
    assert.equal(fetched.statusCode, 201, fetched.body);
    const list = await run('list_messages', { limit: 30 });
    assert.deepEqual(list.json().result, messages);
    const requestId = randomUUID();
    assert.equal((await run('send_message', { requestId, content: 'hello', workflowId: 'w2', workflowName: 'Alerts' })).statusCode, 201);
    const callsBefore = calls;
    assert.equal((await run('send_message', { requestId, content: 'hello' })).statusCode, 409);
    assert.equal(calls, callsBefore);
    fail = true;
    const failed = await run('fetch_message', { messageId: '100' });
    assert.equal(failed.statusCode, 429);
    const summary = await get('dashboard/summary');
    assert.equal(summary.statusCode, 200, summary.body);
    const report = summary.json();
    assert.equal(report.days[0].tests, 4);
    assert.equal(report.days[0].messages, 31);
    assert.equal(report.days[0].reads, 2);
    assert.equal(report.days[0].failures, 1);
    assert.equal(report.top[0].tests, 3);
    assert.equal(report.recent[0].id, failed.json().testId);
    assert.equal((await get('dashboard/summary?workflow=w2&integration=discord')).json().days[0].tests, 1);
    assert.equal((await get('dashboard/tests?report=performance&integration=discord')).json().items.length, 2);
    assert.equal((await get('dashboard/tests?report=failures')).json().items.length, 1);
    assert.equal((await get('dashboard/tests?report=performance')).json().items.length, 3);
    assert.deepEqual((await get('dashboard/summary?integration=unused')).json().days, []);
    assert.deepEqual((await get('dashboard/messages?integration=unused')).json().items, []);
    const catalog = (await get('dashboard/catalog')).json();
    assert.deepEqual(catalog.configured, ['discord']);
    assert.deepEqual(catalog.workflows.find(w => w.id === 'w1').integrations, ['discord']);
    const archived = (await get('dashboard/messages')).json();
    assert.equal(archived.items.length, 25);
    const older = (await get('dashboard/messages?before=' + archived.next)).json();
    assert.equal(older.items.length, 6);
    assert.equal(older.next, null);
    assert.equal(new Set([...archived.items, ...older.items].map(row => row.id)).size, 31);
    assert.deepEqual((await get('dashboard/tests/' + list.json().testId)).json().messages, messages);
    await database.pool.query("UPDATE workflow_tests SET started_at = now() - interval '40 days' WHERE id = $1", [list.json().testId]);
    assert.equal((await get('dashboard/summary?period=30')).json().days[0].messages, 1);
    assert.equal((await get('dashboard/summary?period=all')).json().days.length, 2);
    fail = false;
    t.mock.method(globalThis, 'fetch', async () => Response.json([]));
    const empty = await run('list_messages', { limit: 2 });
    assert.deepEqual(empty.json().result, []);
    assert.equal((await get('dashboard/tests/' + empty.json().testId)).json().message_count, 0);
});
