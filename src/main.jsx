import { createRoot } from 'react-dom/client'
import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/600.css'
import '@fontsource/lora/400-italic.css'
import '@fontsource/lora/500-italic.css'
import '@fontsource/lora/600-italic.css'
import '@fontsource/dancing-script/500.css'
import '@fontsource/dancing-script/700.css'
import './styles/global.css'
import './styles/characters.css'
import './styles/places.css'
import App from './App'

createRoot(document.getElementById('root')).render(<App />)
