import { BrowserRouter, Route, Routes } from "react-router"
import HomePage from "./pages/HomePage"
import SummariesPage from "./pages/SummariesPage"
import TranscriptionsPage from "./pages/TranscriptionsPage"

export default function App() {
  return (
    <BrowserRouter>
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/summaries" element={<SummariesPage />} />
          <Route path="/transcriptions" element={<TranscriptionsPage />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}
