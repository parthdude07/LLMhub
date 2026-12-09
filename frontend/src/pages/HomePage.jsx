import { Link } from 'react-router'

export default function HomePage() {
    return (
        <section className="panel home-panel">
            <h1>LLM Hub</h1>
            <p>Turn a long passage into a short summary.</p>
            <Link className="button" to="/summaries">Open Summarizer</Link>
        </section>
    )
}
