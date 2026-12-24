import { summarizeArticle } from './summarize.js';
import { summarizeDocument } from './documents.js';

function sendJson(response, status, data) {
    response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify(data));
}

async function readJson(request, maxSize) {
    const chunks = [];
    let size = 0;
    for await (const chunk of request) {
        size += chunk.length;
        if (size > maxSize) {
            const error = new Error('Request body is too large.');
            error.status = 413;
            throw error;
        }
        chunks.push(chunk);
    }
    try {
        return JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
        const error = new Error('Request body must be valid JSON.');
        error.status = 400;
        throw error;
    }
}

export async function handleApiRequest(request, response) {
    const pathname = new URL(request.url || '/', 'http://localhost').pathname;
    if (!pathname.startsWith('/api/')) return false;
    const isDocument = pathname === '/api/summarize-document';
    if (!isDocument && pathname !== '/api/summarize') {
        sendJson(response, 404, { error: 'API route not found.' });
        return true;
    }
    if (request.method !== 'POST') {
        response.writeHead(405, { Allow: 'POST' });
        response.end();
        return true;
    }
    try {
        const body = await readJson(request, isDocument ? 4 * 1024 * 1024 + 2048 : 16 * 1024);
        const result = isDocument ? await summarizeDocument(body) : await summarizeArticle(body?.articleUrl);
        response.writeHead(result.status, Object.fromEntries(result.headers));
        response.end(await result.text());
    } catch (error) {
        if (!response.headersSent) {
            sendJson(response, error.status || 500, {
                error: error.status ? error.message : 'Could not process the request.',
            });
        } else {
            response.end();
        }
    }
    return true;
}
