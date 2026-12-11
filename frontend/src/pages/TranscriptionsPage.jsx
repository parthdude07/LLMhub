import { useState } from 'react'
import { Link } from 'react-router'

const maxAudioBytes = 10 * 1024 * 1024

export default function TranscriptionsPage() {
    const [file, setFile] = useState(null)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [transcript, setTranscript] = useState(null)
    const [error, setError] = useState('')

    function selectFile(event) {
        const selectedFile = event.target.files[0] ?? null
        setFile(selectedFile)
        setTranscript(null)
        setError(selectedFile?.size > maxAudioBytes ? 'Choose a file no larger than 10 MB.' : '')
    }

    async function handleSubmit(event) {
        event.preventDefault()
        if (!file || file.size > maxAudioBytes || isSubmitting) return

        setIsSubmitting(true)
        setTranscript(null)
        setError('')

        const body = new FormData()
        body.set('audio', file)

        try {
            const response = await fetch('/api/transcriptions', { method: 'POST', body })
            const data = await response.json().catch(() => null)

            if (!response.ok || typeof data?.transcript !== 'string') {
                setError(typeof data?.error === 'string' ? data.error : 'Could not transcribe the recording.')
                return
            }

            setTranscript(data.transcript)
        } catch {
            setError('Could not reach the server. Please try again.')
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <section className="panel">
            <Link className="back-link" to="/">Back to home</Link>
            <h1>Transcribe audio</h1>
            <form className="transcription-form" onSubmit={handleSubmit}>
                <label htmlFor="transcription-audio">Audio file</label>
                <input
                    id="transcription-audio"
                    type="file"
                    accept=".wav,.mp3,audio/wav,audio/mpeg"
                    aria-describedby="transcription-audio-hint"
                    onChange={selectFile}
                    disabled={isSubmitting}
                    required
                />
                <small id="transcription-audio-hint">WAV or MP3, up to 10 MB.</small>
                <button className="button" type="submit" disabled={!file || isSubmitting || file.size > maxAudioBytes}>
                    {isSubmitting ? 'Transcribing…' : 'Transcribe'}
                </button>
            </form>
            <div aria-live="polite">
                {transcript !== null && (
                    <section className="summary-result">
                        <h2>Transcript</h2>
                        <p>{transcript || 'No speech detected.'}</p>
                    </section>
                )}
            </div>
            {error && <p className="summary-error" role="alert">{error}</p>}
        </section>
    )
}
