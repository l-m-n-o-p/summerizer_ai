import { summarizeArticle } from '../server/summarize.js';

export default {
    async fetch(request) {
        if (request.method !== 'POST') {
            return new Response(null, { status: 405, headers: { Allow: 'POST' } });
        }

        let body;
        try {
            body = await request.json();
        } catch {
            return Response.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
        }

        return summarizeArticle(body?.articleUrl);
    },
};
