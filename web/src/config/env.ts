// Configuração do front lida do ambiente (G5: import.meta.env só aparece em web/src/config/).
// O harness grava VITE_API_URL por cópia; sem ele, vale o endereço histórico da API.
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'
