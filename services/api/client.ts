import axios from 'axios';

import { REQUEST_TIMEOUT_MS } from '@/constants/config';
import { getLocale } from '@/i18n';

export const apiClient = axios.create({
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Le serveur rédige ses messages d'erreur dans la langue choisie dans l'application.
apiClient.interceptors.request.use((config) => {
  config.headers['Accept-Language'] = getLocale();
  return config;
});

export default apiClient;
