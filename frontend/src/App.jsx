import { BrowserRouter, Route, Routes } from "react-router"
import HomePage from "./pages/HomePage"
import SummariesPage from "./pages/SummariesPage"

export default function App() {
  return (
    <BrowserRouter>
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/summaries" element={<SummariesPage />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}
