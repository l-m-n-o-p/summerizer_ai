import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const rapidApiHost = 'news-article-data-extract-and-summarization1.p.rapidapi.com';
const port = Number(process.env.PORT || 3001);
const distDirectory = resolve('dist');
const contentTypes = {
    '.css': 'text/css; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.ico': 'image/x-icon',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp',
};

function sendJson(response, status, data) {
    response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify(data));
}

async function readJson(request) {
    const chunks = [];
    let size = 0;

    for await (const chunk of request) {
        size += chunk.length;
        if (size > 16 * 1024) {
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

async function summarize(request, response) {
    const apiKey = process.env.RAPID_API_ARTICLE_KEY;
    if (!apiKey) {
        sendJson(response, 500, { error: 'The server is missing RAPID_API_ARTICLE_KEY.' });
        return;
    }

    let articleUrl;
    try {
        ({ articleUrl } = await readJson(request));
        const parsedUrl = new URL(articleUrl);
        if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
            throw new Error('The article URL must use HTTP or HTTPS.');
        }
    } catch (error) {
        sendJson(response, error.status || 400, { error: error.message || 'A valid articleUrl is required.' });
        return;
    }

    try {
        const upstream = await fetch(`https://${rapidApiHost}/extract/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-RapidAPI-Key': apiKey,
                'X-RapidAPI-Host': rapidApiHost,
            },
            body: JSON.stringify({ url: articleUrl }),
            signal: AbortSignal.timeout(45000),
        });

        response.writeHead(upstream.status, {
            'Content-Type': upstream.headers.get('content-type') || 'application/json; charset=utf-8',
        });
        response.end(await upstream.text());
    } catch (error) {
        console.error('Article API request failed:', error.message);
        sendJson(response, 502, { error: 'Could not reach the article summarization service.' });
    }
}

async function serveApp(request, response, pathname) {
    if (!['GET', 'HEAD'].includes(request.method)) {
        sendJson(response, 404, { error: 'Not found.' });
        return;
    }

    let requestedPath;
    try {
        requestedPath = decodeURIComponent(pathname);
    } catch {
        sendJson(response, 400, { error: 'Invalid URL path.' });
        return;
    }

    let filePath = resolve(distDirectory, `.${requestedPath}`);
    if (filePath !== distDirectory && !filePath.startsWith(`${distDirectory}${sep}`)) {
        sendJson(response, 400, { error: 'Invalid URL path.' });
        return;
    }

    let fileInfo;
    try {
        fileInfo = await stat(filePath);
        if (!fileInfo.isFile()) throw new Error('Not a file.');
    } catch {
        filePath = resolve(distDirectory, 'index.html');
        try {
            fileInfo = await stat(filePath);
        } catch {
            sendJson(response, 404, { error: 'Built app not found. Run npm run build first.' });
            return;
        }
    }

    response.writeHead(200, {
        'Content-Length': fileInfo.size,
        'Content-Type': contentTypes[extname(filePath)] || 'application/octet-stream',
    });
    if (request.method === 'HEAD') {
        response.end();
    } else {
        createReadStream(filePath).pipe(response);
    }
}

const server = createServer(async (request, response) => {
    const requestUrl = new URL(request.url || '/', 'http://localhost');

    if (requestUrl.pathname === '/api/summarize') {
        if (request.method !== 'POST') {
            response.writeHead(405, { Allow: 'POST' });
            response.end();
            return;
        }
        await summarize(request, response);
        return;
    }

    if (requestUrl.pathname.startsWith('/api/')) {
        sendJson(response, 404, { error: 'API route not found.' });
        return;
    }

    await serveApp(request, response, requestUrl.pathname);
});

server.listen(port, () => {
    console.log(`Summer-ai-zer server listening on http://localhost:${port}`);
});
