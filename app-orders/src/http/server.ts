import '@opentelemetry/auto-instrumentations-node/register'

import { fastify } from 'fastify';
import { fastifyCors } from '@fastify/cors';
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';
import { z } from 'zod';
import { db } from '../database/client.ts';
import { schema } from '../database/schema/index.ts';
import { randomUUID } from 'node:crypto';
import { dispatchOrderCreatedMessage } from '../broker/messages/order-created.ts';
import {trace} from '@opentelemetry/api'

const app = fastify().withTypeProvider<ZodTypeProvider>();

app.setSerializerCompiler(serializerCompiler);
app.setValidatorCompiler(validatorCompiler);

app.register(fastifyCors, {
  origin: '*',
});

app.get('/health', (request, reply) => {
  reply.status(200).send('OK');
});

app.post('/orders', {
  schema: {
    body: z.object({
      amount: z.coerce.number(),
    }),
  },
}, async (request, reply) => {
  const { amount } = request.body;

  const orderId = randomUUID();

  const order = await db.insert(schema.orders).values({
    id: orderId,
    customerId: '01990bdc-8a08-711b-a888-36a24a8b76c0',
    amount,
  }).returning()

  
  trace.getActiveSpan()?.setAttribute('order_id', orderId);

  dispatchOrderCreatedMessage({
    orderId,
    amount,
    customer: {
      id: '01990bdc-8a08-711b-a888-36a24a8b76c0',
    },
  });

  console.log(`Creating an order with amount: ${amount}`);
  reply.status(201).send('Orders');
});

app.listen({ port: 3333, host: '0.0.0.0' }).then((address) => {
  console.log(`[Orders] HTTP server listening on ${address}`);
});
