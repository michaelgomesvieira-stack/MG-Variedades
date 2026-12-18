import { providerStatus, json } from '../lib/price-search.js';

export default {
  fetch(request) {
    if (request.method !== 'GET') return json({ error: 'Método não permitido.' }, 405);
    return json({ configured: providerStatus(process.env) });
  },
};
