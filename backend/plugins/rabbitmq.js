'use strict'

const amqp = require('amqplib')
const fp = require('fastify-plugin')

const summariesQueue = 'summaries'

module.exports = fp(async function (fastify) {
  const { RABBITMQ_URL, RABBITMQ_HOST, RABBITMQ_USER, RABBITMQ_PASSWORD } = process.env
  if (!RABBITMQ_URL && !RABBITMQ_HOST) return

  const endpoint = RABBITMQ_URL || {
    hostname: RABBITMQ_HOST,
    username: RABBITMQ_USER,
    password: RABBITMQ_PASSWORD,
    heartbeat: 15
  }

  const connection = await amqp.connect(endpoint, {
    timeout: 5000,
    recovery: {
      waitForConnect: false,
      initialMaxRetries: 0,
      async setup (model) {
        const channel = await model.createChannel()
        channel.on('error', (err) => fastify.log.warn({ err }, 'RabbitMQ queue setup channel failed'))

        try {
          await channel.assertQueue(summariesQueue, {
            durable: true,
            arguments: { 'x-queue-type': 'quorum' }
          })
        } finally {
          await channel.close().catch(() => {})
        }
      }
    }
  })

  connection.on('connect', () => fastify.log.info('RabbitMQ connected'))
  connection.on('error', (err) => fastify.log.warn({ err }, 'RabbitMQ connection error'))
  fastify.addHook('onClose', async () => connection.close())

  await connection.waitForConnect()
  fastify.decorate('rabbitmq', { connection, summariesQueue })
}, { name: 'rabbitmq' })
