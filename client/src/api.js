// Determine the API base URL based on environment
let API_BASE_URL = '';
const explicitApiUrl = import.meta.env.VITE_API_URL?.trim();
const host = window.location.hostname;
const isLocalhost = host === 'localhost' || host === '127.0.0.1';
const isProduction = import.meta.env.MODE === 'production';
const DEFAULT_PRODUCTION_API_URL = 'https://zeps.onrender.com';

if (explicitApiUrl) {
  API_BASE_URL = explicitApiUrl;
} else if (!isProduction) {
  API_BASE_URL = 'http://localhost:3001';
} else {
  API_BASE_URL = DEFAULT_PRODUCTION_API_URL;
  console.warn('⚠️ VITE_API_URL não definido em produção. Usando fallback:', DEFAULT_PRODUCTION_API_URL);
  console.warn('Configure VITE_API_URL no Netlify para o backend correto.');
}

export const API_BASE = API_BASE_URL;
export const API_TIMEOUT_MS = 10000;

console.log('🔧 API_BASE configurada para:', API_BASE || '(não configurada)');
console.log('📱 Modo:', import.meta.env.MODE);
console.log('🌍 Origin:', window.location.origin);
console.log('🌐 Hostname:', window.location.hostname);
console.log('✅ VITE_API_URL definida:', explicitApiUrl || 'não definida');

export async function fetchWithTimeout(url, options = {}, timeout = API_TIMEOUT_MS) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)

  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Tempo esgotado ao conectar com o servidor. Tente novamente em alguns segundos.')
    }
    throw err
  } finally {
    clearTimeout(timer)
  }
}

export async function parseApiResponse(response) {
  const text = await response.text()
  if (!text) {
    return {}
  }

  const trimmedText = text.trim()
  if (trimmedText.startsWith('<!DOCTYPE') || trimmedText.startsWith('<html')) {
    console.error('❌ Servidor retornou HTML em vez de JSON:', trimmedText.substring(0, 100))
    return {
      message: 'Servidor retornou HTML. Backend pode estar fora do ar ou rota não existe.',
      html: trimmedText,
      status: response.status,
      statusText: response.statusText
    }
  }

  try {
    return JSON.parse(text)
  } catch (err) {
    console.error('❌ Erro ao fazer parse JSON:', err.message, 'Texto:', trimmedText.substring(0, 200))
    return { message: `Resposta inválida: ${text}`, error: true }
  }
}
