import { Link } from 'react-router'

export default function HomePage() {
    return (
        <>
            <h1>LLM Hub</h1>
            <Link to="/summaries">Open Summarizer</Link>
        </>
    )
}