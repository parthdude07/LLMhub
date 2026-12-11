module.exports = async function summarize(text) {
    const { LLM_BASE_URL, LLM_MODEL, LLM_API_KEY } = process.env

    const response = await fetch(`${LLM_BASE_URL}/chat/completions`, {
        method: 'POST',
        signal: AbortSignal.timeout(45_000),
        headers: {
            Authorization: `Bearer ${LLM_API_KEY}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: LLM_MODEL,
            messages: [
                { role: 'system', content: 'Summarize the supplied text in one or two sentences.' },
                { role: 'user', content: text }
            ]
        })
    })

    if (response.status === 429) {
        const error = new Error('The model provider rate-limited the request')
        error.code = 'LLM_RATE_LIMITED'
        throw error
    }

    if (!response.ok) {
        throw new Error(`Model request failed with HTTP ${response.status}`)
    }

    const result = await response.json()
    const summary = result.choices?.[0]?.message?.content?.trim()

    if (!summary) {
        throw new Error('The model returned an empty summary')
    }

    return summary
}
