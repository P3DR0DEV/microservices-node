import '@opentelemetry/auto-instrumentations-node/register'

import "../broker/subscriber.ts";
import { fastify } from 'fastify';
import { fastifyCors } from '@fastify/cors';
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';

const app = fastify().withTypeProvider<ZodTypeProvider>();

app.setSerializerCompiler(serializerCompiler);
app.setValidatorCompiler(validatorCompiler);

app.register(fastifyCors, {
  origin: '*',
});

app.get('/health', (request, reply) => {
  reply.status(200).send('OK');
});

app.listen({ port: 3334, host: '0.0.0.0' }).then((address) => {
  console.log(`[Invoices] HTTP server listening on ${address}`);
});
