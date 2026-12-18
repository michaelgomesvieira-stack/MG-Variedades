import { search, json } from '../lib/price-search.js';

// Vercel Function: the API key is read only on the server.
export default {
  async fetch(request) {
    if (request.method !== 'GET') {
      return json({ error: 'Método não permitido.' }, 405);
    }
    return search(request, process.env);
  },
};
