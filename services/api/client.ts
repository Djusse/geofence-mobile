import axios from 'axios';

import { REQUEST_TIMEOUT_MS } from '@/constants/config';

export const apiClient = axios.create({
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default apiClient;
