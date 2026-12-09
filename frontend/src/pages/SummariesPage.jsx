import { Link } from 'react-router'
import { useState } from 'react'

export default function SummariesPage() {
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [summary, setSummary] = useState('')
    const [error, setError] = useState('')
    const [text, setText] = useState('')

    async function handleSubmit(event) {
        event.preventDefault()
        const input = text.trim()

        if (!input || isSubmitting) return

        setIsSubmitting(true)
        setSummary('')
        setError('')

        try {
            const response = await fetch('/api/summaries', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: input }),
            })

            if (!response.ok) {
                const message = {
                    400: 'Enter valid text to summarize.',
                    503: 'Summarization is temporarily unavailable. Try again later.',
                    504: 'The summary took too long. Please try again.',
                }[response.status]

                setError(message ?? 'Could not generate a summary.')
                return
            }

            const data = await response.json()
            setSummary(data.summary)
        } catch {
            setError('Could not complete the request. Please try again.')
        } finally {
            setIsSubmitting(false)
        }
    }
    return (
        <section className="panel">
            <Link className="back-link" to="/">Back to home</Link>
            <h1>Summarize text</h1>
            <form className="summary-form" onSubmit={handleSubmit}>
                <label htmlFor="summary-text">Text to summarize</label>
                <textarea
                    id="summary-text"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    rows={8}
                    required
                />
                <button className="button" type="submit" disabled={isSubmitting || !text.trim()}>
                    {isSubmitting ? 'Summarizing…' : 'Summarize'}
                </button>
            </form>
            <div aria-live="polite">
                {summary && (
                    <section className="summary-result">
                        <h2>Summary</h2>
                        <p>{summary}</p>
                    </section>
                )}
            </div>
            {error && <p className="summary-error" role="alert">{error}</p>}
        </section>
    )
}
