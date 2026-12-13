import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import '@fontsource-variable/onest'
import '@fontsource-variable/nunito'
import './index.css'
import { adoptLang } from './lib/i18n'
import { tg } from './lib/telegram'
import App from './App'
import { AppProvider } from './state/app'

/** Скрипт Telegram должен загрузиться до первого запроса, иначе уйдёт пустой initData. */
function loadTelegram() {
  return new Promise<void>((resolve) => {
    const script = document.createElement('script')
    script.src = 'https://telegram.org/js/telegram-web-app.js'
    script.onload = script.onerror = () => resolve()
    document.head.append(script)
    // в обычном браузере без интернета не ждём
    setTimeout(resolve, location.hash.includes('tgWebApp') ? 8000 : 1200)
  })
}

void loadTelegram().then(() => {
  adoptLang(tg()?.initDataUnsafe?.user?.language_code)
  createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AppProvider>
          <App />
        </AppProvider>
      </BrowserRouter>
    </MotionConfig>
  </StrictMode>,
)
})
