import { createRoot } from 'react-dom/client'
import { App } from './App'
import { startCloud } from './lib/cloud'
import { startOffline } from './lib/offline'
import { openStore } from './lib/store'
import './styles.css'

void openStore().then(startCloud)
void startOffline()
createRoot(document.getElementById('root')!).render(<App />)
