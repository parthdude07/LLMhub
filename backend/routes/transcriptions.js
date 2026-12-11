'use strict'

const multipart = require('@fastify/multipart')
const transcribe = require('../services/transcribe')

const maxAudioBytes = 10 * 1024 * 1024

function audioFormat(buffer) {
    if (buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 12) === 'WAVE') {
        return { name: 'audio.wav', type: 'audio/wav' }
    }

    const hasMp3Tag = buffer.length >= 10 && buffer.toString('latin1', 0, 3) === 'ID3'
    // Untagged MP3s can start directly with an MPEG Layer III frame.
    const hasMp3Frame = buffer.length >= 4 && buffer[0] === 0xff &&
        (buffer[1] & 0xe6) === 0xe2 && (buffer[1] & 0x18) !== 0x08 &&
        (buffer[2] & 0xf0) !== 0xf0 && (buffer[2] & 0x0c) !== 0x0c
    if (hasMp3Tag || hasMp3Frame) return { name: 'audio.mp3', type: 'audio/mpeg' }
}

module.exports = async function (fastify) {
    await fastify.register(multipart, {
        // The parser marks files at its limit as truncated. Allow exactly maxAudioBytes.
        limits: { fileSize: maxAudioBytes + 1, files: 1, fields: 0, parts: 2 },
    })

    fastify.post('/transcriptions', async function (request, reply) {
        if (!request.isMultipart()) {
            return reply.code(415).send({ error: 'Upload audio as multipart form data.' })
        }

        let audio
        let fieldName
        try {
            for await (const part of request.parts()) {
                fieldName = part.fieldname
                audio = await part.toBuffer()
            }
        } catch (error) {
            if (error.code === 'FST_REQ_FILE_TOO_LARGE') {
                return reply.code(413).send({ error: 'Choose a file no larger than 10 MB.' })
            }
            request.log.debug({ err: error }, 'Invalid transcription upload')
            return reply.code(400).send({ error: 'Upload exactly one file in the audio field.' })
        }

        if (fieldName !== 'audio' || !audio?.length) {
            return reply.code(400).send({ error: 'Choose a non-empty audio file.' })
        }
        if (audio.length > maxAudioBytes) {
            return reply.code(413).send({ error: 'Choose a file no larger than 10 MB.' })
        }

        const format = audioFormat(audio)
        if (!format) {
            return reply.code(415).send({ error: 'Choose a WAV or MP3 audio file.' })
        }

        request.log.debug({ bytes: audio.length, format: format.type }, 'Transcribing audio')
        try {
            return { transcript: await transcribe(audio, format) }
        } catch (error) {
            if (error.name === 'TimeoutError') {
                return reply.code(504).send({ error: 'Transcription took too long. Try a shorter recording.' })
            }
            if (error.code === 'STT_UNAVAILABLE') {
                return reply.code(503).send({ error: 'Transcription is temporarily unavailable.' })
            }
            request.log.warn({ err: error }, 'Transcription provider failed')
            return reply.code(502).send({ error: 'The transcription provider could not complete the request.' })
        }
    })
}

