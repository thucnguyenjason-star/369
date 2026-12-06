import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import DalatBackground from './components/DalatBackground.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <DalatBackground />
    <App />
  </StrictMode>,
)
