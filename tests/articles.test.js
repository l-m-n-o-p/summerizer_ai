import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeArticle } from '../server/summarize.js';

test('returns the existing RapidAPI summary', async (t) => {
    const originalFetch = globalThis.fetch;
    const key = process.env.RAPID_API_ARTICLE_KEY;
    process.env.RAPID_API_ARTICLE_KEY = 'test';
    t.after(() => {
        globalThis.fetch = originalFetch;
        if (key === undefined) delete process.env.RAPID_API_ARTICLE_KEY;
        else process.env.RAPID_API_ARTICLE_KEY = key;
    });
    let calls = 0;
    globalThis.fetch = async (url, options) => {
        calls += 1;
        assert.match(url, /rapidapi\.com\/extract\/$/);
        assert.equal(JSON.parse(options.body).url, 'https://example.com/article');
        return Response.json({ title: 'An article', summary: ['A takeaway.'] });
    };
    const response = await summarizeArticle('https://example.com/article');
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).summary, ['A takeaway.']);
    assert.equal(calls, 1);
});
