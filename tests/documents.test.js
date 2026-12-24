import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import handler from '../api/summarize-document.js';
import { summarizeDocument } from '../server/documents.js';
import { summarizeDocumentText } from '../server/document-summary.js';
import { documentPayload, maxDocumentBytes, validateDocument } from '../src/utils/document.js';

for (const name of ['sample.pdf', 'sample.docx']) {
    test(`extracts and summarizes ${name} locally`, async () => {
        const bytes = await readFile(new URL(`./fixtures/${name}`, import.meta.url));
        const response = await handler.fetch(new Request('http://localhost/api/summarize-document', {
            method: 'POST',
            body: JSON.stringify({ name, content: bytes.toString('base64') }),
        }));
        assert.equal(response.status, 200);
        const result = await response.json();
        assert.equal(result.title, 'sample');
        assert.ok(result.summary.length > 0);
        assert.match([result.summary].flat().join(' '), /bridge/i);
    });
}

test('rejects unsupported, invalid, and unreadable documents', async () => {
    assert.equal((await summarizeDocument({ name: 'file.txt', content: 'YQ==' })).status, 400);
    assert.equal((await summarizeDocument({ name: 'file.pdf', content: '***' })).status, 400);
    assert.equal((await summarizeDocument({ name: 'file.docx', content: 'YQ==' })).status, 422);
    assert.equal((await handler.fetch(new Request('http://localhost', { method: 'GET' }))).status, 405);
});

test('summarizes long text across sections', () => {
    const text = Array.from({ length: 12 }, (_, region) =>
        `The traveler explores region number ${region + 1} with her companions. `.repeat(500)
    ).join('\n');
    const summary = summarizeDocumentText(text);
    assert.equal(summary.length, 6);
    assert.match(summary[0], /region number [12] /);
    assert.match(summary.at(-1), /region number (?:11|12) /);
});

test('filters contents entries and dialogue fragments', () => {
    const summary = summarizeDocumentText([
        'Table of Contents',
        '1 Chapter 2 Chapter 3 Chapter',
        '“Why did you leave without telling anyone?”',
        'Mara returned to the coastal town to care for her father.',
        'The family discovered that their old house needed extensive repairs.',
    ].join('\n'));
    assert.equal(summary.length, 2);
    assert.doesNotMatch(summary.join(' '), /Chapter|Why did/);
});

test('validates files and encodes their contents for upload', async () => {
    const file = new File(['Hello world'], 'notes.docx');
    assert.equal(validateDocument(file), '');
    assert.deepEqual(await documentPayload(file), { name: 'notes.docx', content: 'SGVsbG8gd29ybGQ=' });
    assert.ok(validateDocument({ name: 'notes.pdf', size: maxDocumentBytes + 1 }));
    assert.ok(validateDocument({ name: 'notes.txt', size: 10 }));
});
