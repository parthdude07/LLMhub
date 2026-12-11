import { Link } from 'react-router'

export default function HomePage() {
    return (
        <section className="panel home-panel">
            <h1>LLM Hub</h1>
            <p>Summarize text or turn a recording into a transcript.</p>
            <nav className="tool-links" aria-label="Tools">
                <Link className="button" to="/summaries">Open Summarizer</Link>
                <Link className="button" to="/transcriptions">Transcribe Audio</Link>
            </nav>
        </section>
    )
}
