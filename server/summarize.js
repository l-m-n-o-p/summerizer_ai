const rapidApiHost = 'news-article-data-extract-and-summarization1.p.rapidapi.com';

export async function summarizeArticle(articleUrl) {
    const apiKey = process.env.RAPID_API_ARTICLE_KEY;
    if (!apiKey) {
        return Response.json({ error: 'The server is missing RAPID_API_ARTICLE_KEY.' }, { status: 500 });
    }

    try {
        const parsedUrl = new URL(articleUrl);
        if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
            throw new Error('The article URL must use HTTP or HTTPS.');
        }
    } catch (error) {
        return Response.json({ error: error.message || 'A valid articleUrl is required.' }, { status: 400 });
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
        const body = await upstream.text();
        return new Response([204, 205, 304].includes(upstream.status) ? null : body, {
            status: upstream.status,
            headers: { 'Content-Type': upstream.headers.get('content-type') || 'application/json; charset=utf-8' },
        });
    } catch (error) {
        console.error('Article API request failed:', error.message);
        return Response.json({ error: 'Could not reach the article summarization service.' }, { status: 502 });
    }
}
