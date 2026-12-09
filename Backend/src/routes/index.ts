/*
    We are defining the endpoits, not only on these file but on routes/
*/

import type { FastifyPluginAsync } from 'fastify';
import discordRoutes from "../config/integrations/discord/discord.routes";

const routes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/', async () => {
    return { messages: 'Backend Working' };
  });

  fastify.get('/health', async () => {
    return { messages: '200', status: 'OK' };
  });

  fastify.register(discordRoutes, { prefix: '/discord' });
};

export = routes;
