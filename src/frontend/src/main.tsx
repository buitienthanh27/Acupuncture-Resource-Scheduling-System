import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import { App } from './app/App'
import { Office } from './features/resources/Office'
import { HistoryImport } from './features/intake/HistoryImport'
import { Intake } from './features/intake/Intake'

const root = document.getElementById('root')
if (!root) throw new Error('Missing root')
createRoot(root).render(
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<App />} />
      <Route path="/intake" element={<Intake />} />
      <Route path="/intake/history-import" element={<HistoryImport />} />
      <Route path="/resources" element={<Office />} />
      <Route path="/catalog" element={<Office />} />
    </Routes>
  </BrowserRouter>,
)
