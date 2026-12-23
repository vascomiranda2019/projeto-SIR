// Sessão do utilizador ({ token, user }) guardada no navegador
const KEY = 'viana-session'

export function loadSession() {
  try {
    const session = JSON.parse(localStorage.getItem(KEY))
    return session?.token && session?.user ? session : null
  } catch { return null }
}
export function storeSession(session) {
  try { localStorage.setItem(KEY, JSON.stringify(session)) } catch {}
}
export function clearSession() {
  try { localStorage.removeItem(KEY) } catch {}
}
