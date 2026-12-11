'use strict'

const openRouterUrl = 'https://openrouter.ai/api/v1'

module.exports = async function transcribe(audio, format) {
    const model = process.env.STT_MODEL
    const baseUrl = process.env.STT_BASE_URL || openRouterUrl
    const usesOpenRouter = new URL(baseUrl).origin === new URL(openRouterUrl).origin
    const apiKey = process.env.STT_API_KEY ?? (usesOpenRouter ? process.env.LLM_API_KEY : undefined)

    if (!model || (usesOpenRouter && !apiKey)) {
        throw Object.assign(new Error('Transcription provider is not configured'), { code: 'STT_UNAVAILABLE' })
    }

    const form = new FormData()
    form.set('model', model)
    form.set('file', new Blob([audio], { type: format.type }), format.name)

    const signal = AbortSignal.timeout(60_000)
    try {
        const response = await fetch(`${baseUrl.replace(/\/+$/, '')}/audio/transcriptions`, {
            method: 'POST',
            headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : undefined,
            body: form,
            signal,
        })

        if (!response.ok) {
            if (response.body) await response.body.cancel()
            if (response.status === 504) throw new DOMException('Transcription provider timed out', 'TimeoutError')
            const error = new Error(`Transcription provider returned HTTP ${response.status}`)
            if ([402, 429, 503].includes(response.status)) error.code = 'STT_UNAVAILABLE'
            throw error
        }

        const result = await response.json()
        if (typeof result?.text !== 'string') throw new Error('Provider response did not contain a transcript')
        return result.text.trim()
    } catch (error) {
        if (signal.aborted) throw signal.reason
        throw error
    }
}
