const chunkLength = 16_000;
const stopWords = new Set('about after again also another because been before being between both could does each from have into just more most much only other over same should some such than that their them then there these they this those through under very were what when where which while will with would your'.split(' '));

function words(text) {
    return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])
        .filter((word) => word.length > 3 && !stopWords.has(word));
}

function prepareText(text) {
    const lines = text.replace(/\r/g, '').split('\n').map((line) => line.trim());
    return lines.filter((line) => {
        if (!line || /^\d+$/.test(line)) return false;
        if (/^(?:table of contents|contents|(?:chapter|part)\s+(?:\d+|[ivxlcdm]+)|\d+\s+chapter)\s*$/i.test(line)) return false;
        if (/\.{3,}\s*\d+\s*$/.test(line)) return false;
        if ((line.match(/\bchapter\b/gi) || []).length > 1 && (line.match(/[.!?]/g) || []).length < 3) return false;
        return true;
    }).join(' ').replace(/\s+/g, ' ').replace(/“[^”]*”|"[^"]*"/g, '\n');
}

function candidates(text) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'sentence' });
    const seen = new Set();
    return Array.from(segmenter.segment(text), (part) => part.segment.trim()).filter((sentence) => {
        const count = (sentence.match(/[\p{L}\p{N}]+/gu) || []).length;
        if (count < 5 || count > 45 || !/^\p{Lu}/u.test(sentence) || !/[.!?]$/.test(sentence)) return false;
        if (/[“”"]|\bchapter\s+\d+\b/i.test(sentence)) return false;
        const key = sentence.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

function rank(sentences, source) {
    const frequencies = new Map();
    for (const word of words(source)) frequencies.set(word, (frequencies.get(word) || 0) + 1);
    return sentences.map((sentence, index) => {
        const terms = words(sentence);
        const score = terms.reduce((sum, word) => sum + Math.log1p(frequencies.get(word) || 0), 0)
            / Math.sqrt(terms.length || 1);
        return { sentence, index, score };
    }).sort((a, b) => b.score - a.score || a.index - b.index);
}

export function summarizeDocumentText(text) {
    const prepared = prepareText(text);
    if (prepared.length <= chunkLength) {
        const sentences = candidates(prepared);
        const count = Math.min(6, Math.max(3, Math.ceil(sentences.length * 0.2)));
        return rank(sentences, prepared).slice(0, count)
            .sort((a, b) => a.index - b.index).map(({ sentence }) => sentence);
    }
    const chunks = [];
    let start = 0;
    while (start < prepared.length) {
        let end = Math.min(start + chunkLength, prepared.length);
        if (end < prepared.length) {
            const tail = prepared.slice(end - 1000, end);
            const last = [...tail.matchAll(/[.!?]["'”’]?\s+/g)].at(-1);
            const space = prepared.lastIndexOf(' ', end);
            if (last) end = end - 1000 + last.index + last[0].length;
            else if (space > start + chunkLength / 2) end = space + 1;
        }
        const chunk = prepared.slice(start, end).trim();
        if (chunk) chunks.push(chunk);
        start = end;
    }
    const sections = Array.from({ length: Math.min(6, chunks.length) }, () => []);
    chunks.forEach((chunk, index) => sections[Math.floor(index * sections.length / chunks.length)].push(chunk));
    return sections.flatMap((section) => {
        const selected = section.flatMap((chunk) => rank(candidates(chunk), chunk).slice(0, 6).map(({ sentence }) => sentence));
        const best = rank(selected, section.join(' '))[0];
        return best ? [best.sentence] : [];
    });
}
