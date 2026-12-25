import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { holdSections } from './lib/offscreenSections'

holdSections()

// React's strict mode, which mounts everything twice in development, is round the
// page only (App.tsx): the loading screen would start twice.
ReactDOM.createRoot(document.getElementById('root')!).render(<App />)
