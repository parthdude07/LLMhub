'use strict'

const summarize = require('../services/summarize')

module.exports = async function (fastify, opts) {
    fastify.post('/summaries', {
        schema: {
            body: {
                type: 'object',
                required: ['text'],
                properties: {
                    text: { type: 'string', minLength: 1 }
                }
            }
        }
    }, async function (request, reply) {
        const { text } = request.body
        const summary = await summarize(text)
        return { summary }
    })
}

