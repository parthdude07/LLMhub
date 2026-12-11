'use strict'

const assert = require('node:assert/strict')
const { test } = require('node:test')
const { build } = require('../helper')

const boundary = 'llmhub-test-boundary'
const wav = Buffer.from('524946462600000057415645666d74201000000001000100803e0000007d00000200100064617461020000000000', 'hex')

function upload(app, files) {
    const parts = files.flatMap(({ name = 'audio', content }) => [
        Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"; filename="test.wav"\r\nContent-Type: audio/wav\r\n\r\n`),
        content,
        Buffer.from('\r\n'),
    ])
    return app.inject({
        method: 'POST',
        url: '/transcriptions',
        headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
        payload: Buffer.concat([...parts, Buffer.from(`--${boundary}--\r\n`)]),
    })
}

test('transcriptions validate uploads and forward valid audio to the model', async (t) => {
    const app = await build(t)
    const originalEnv = process.env
    process.env = {
        STT_BASE_URL: 'http://speech.test/v1/',
        STT_MODEL: 'test-whisper',
        LLM_API_KEY: 'summaries-only',
    }
    t.after(() => { process.env = originalEnv })

    let providerStatus = 200
    const fetchMock = t.mock.method(globalThis, 'fetch', async (url, options) => {
        assert.equal(url, 'http://speech.test/v1/audio/transcriptions')
        assert.equal(options.method, 'POST')
        assert.equal(options.headers, undefined)
        assert.ok(options.signal instanceof AbortSignal)
        assert.equal(options.body.get('model'), 'test-whisper')
        const file = options.body.get('file')
        assert.equal(file.type, 'audio/wav')
        assert.deepEqual(Buffer.from(await file.arrayBuffer()), wav)

        if (providerStatus === 'timeout') throw new DOMException('Provider timed out', 'TimeoutError')
        if (providerStatus !== 200) return new Response(null, { status: providerStatus })
        return Response.json({ text: ' A sample transcript. ' })
    })

    assert.equal((await upload(app, [])).statusCode, 400)
    assert.equal((await upload(app, [{ name: 'wrong', content: wav }])).statusCode, 400)
    assert.equal((await upload(app, [{ content: wav }, { content: wav }])).statusCode, 400)
    assert.equal((await upload(app, [{ content: Buffer.alloc(10 * 1024 * 1024 + 1) }])).statusCode, 413)
    assert.equal((await upload(app, [{ content: Buffer.from('Not audio') }])).statusCode, 415)
    assert.equal(fetchMock.mock.callCount(), 0)

    const success = await upload(app, [{ content: wav }])
    assert.equal(success.statusCode, 200)
    assert.deepEqual(success.json(), { transcript: 'A sample transcript.' })

    for (const [upstream, expected] of [[429, 503], ['timeout', 504], [504, 504], [500, 502]]) {
        providerStatus = upstream
        assert.equal((await upload(app, [{ content: wav }])).statusCode, expected)
    }
})
