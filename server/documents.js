import { summarizeDocumentText } from './document-summary.js';

const maxBytes = 3 * 1024 * 1024;
const maxTextLength = 2_000_000;

async function extractText(buffer, extension) {
    if (extension === 'pdf') {
        const { PDFParse } = await import('pdf-parse');
        const parser = new PDFParse({ data: buffer });
        try {
            const result = await parser.getText();
            return result.pages.map((page) => page.text).join('\n\n');
        } finally {
            await parser.destroy();
        }
    }
    const { default: WordExtractor } = await import('word-extractor');
    const document = await new WordExtractor().extract(buffer);
    return document.getBody();
}

export async function summarizeDocument(input) {
    const name = typeof input?.name === 'string' ? input.name.split(/[\\/]/).pop() : '';
    const extension = name.split('.').pop().toLowerCase();
    if (!['pdf', 'doc', 'docx'].includes(extension)) {
        return Response.json({ error: 'Choose a PDF, DOC, or DOCX file.' }, { status: 400 });
    }
    const base64 = input?.content;
    if (typeof base64 !== 'string' || !base64 || base64.length > Math.ceil(maxBytes / 3) * 4 ||
        !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(base64)) {
        return Response.json({ error: 'The document must be a valid file up to 3 MB.' }, { status: 400 });
    }
    const buffer = Buffer.from(base64, 'base64');
    if (buffer.length > maxBytes) {
        return Response.json({ error: 'The document must be up to 3 MB.' }, { status: 413 });
    }
    let text;
    try {
        text = await extractText(buffer, extension);
    } catch (error) {
        if (extension === 'pdf' && error.name === 'PasswordException') {
            return Response.json({ error: 'This PDF is password-protected. Upload an unlocked copy.' }, { status: 422 });
        }
        if (extension === 'pdf' && /worker|cannot find module|module not found|DOMMatrix|not defined/i.test(error.message || '')) {
            console.error('PDF parser initialization failed:', error.message);
            return Response.json({ error: 'The PDF parser could not start. Check the server logs and try again.' }, { status: 500 });
        }
        return Response.json({
            error: extension === 'pdf'
                ? 'The PDF could not be read. Try opening it and saving a new PDF copy.'
                : 'Could not read this Word document. Check that it is valid and unencrypted.',
        }, { status: 422 });
    }
    if (!text.trim()) {
        return Response.json({ error: 'No text was found. Scanned PDFs need OCR before uploading.' }, { status: 422 });
    }
    if (text.length > maxTextLength) {
        return Response.json({ error: 'This document contains too much text. Please upload a shorter document.' }, { status: 422 });
    }
    const sentences = summarizeDocumentText(text);
    if (!sentences.length) {
        return Response.json({ error: 'No complete sentences could be extracted. Try a cleaner text version.' }, { status: 422 });
    }
    const isNarrative = /[“”"]|\bchapter\s+\d+/i.test(text);
    const summary = isNarrative
        ? Array.from({ length: Math.ceil(sentences.length / 2) }, (_, index) =>
            sentences.slice(index * 2, index * 2 + 2).join(' ')
        ).join('\n\n')
        : sentences;
    return Response.json({ title: name.replace(/\.[^.]+$/, ''), summary });
}
