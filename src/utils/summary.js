const bulletPrefix = /^\s*(?:[-*•]|\d+[.)])\s+/;
const connection = /^(?:then|later|meanwhile|however|therefore|consequently|as a result|afterward|afterwards|subsequently|eventually|in turn|for this reason|nevertheless|instead|this led to|this means|these changes|this decision|this development)\b/i;
const commonWords = new Set(
    'about after also been before being could from have into more most other over same some than that their them then there these they this through under very were what when where which while will with would'.split(' ')
);

function contentWords(text) {
    return new Set((text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])
        .filter((word) => word.length > 3 && !commonWords.has(word)));
}

function sharesSubject(first, second) {
    const words = contentWords(first);
    let shared = 0;
    for (const word of contentWords(second)) {
        if (words.has(word)) shared += 1;
    }
    return shared >= 2;
}

export function formatSummary(summary) {
    if (typeof summary === 'string') {
        const text = summary.trim();
        if (!text) return { type: 'paragraph', items: [] };

        const lines = text.split(/\r?\n/).filter((line) => line.trim());
        if (lines.length > 1 && lines.every((line) => bulletPrefix.test(line))) {
            return { type: 'list', items: lines.map((line) => line.replace(bulletPrefix, '').trim()) };
        }
        return { type: 'paragraph', items: text.split(/\r?\n\s*\r?\n/).map((part) => part.trim()) };
    }

    const items = Array.isArray(summary)
        ? summary.filter((item) => typeof item === 'string' && item.trim()).map((item) => item.trim())
        : [];
    if (!items.length) return { type: 'paragraph', items: [] };

    const hasExplicitBullets = items.some((item) => bulletPrefix.test(item));
    const connectedItems = items.slice(1).filter((item, index) =>
        connection.test(item) || sharesSubject(items[index], item)
    ).length;
    const proseItems = items.filter((item) =>
        (item.match(/[\p{L}\p{N}]+/gu) || []).length >= 9 && /[.!?]$/.test(item)
    ).length;
    const isNarrative = !hasExplicitBullets && (items.length === 1 ||
        connectedItems >= Math.ceil((items.length - 1) / 2) ||
        proseItems >= Math.ceil(items.length * 0.6));

    if (isNarrative) {
        const paragraphCount = Math.min(3, Math.ceil(items.length / 3));
        const paragraphs = Array.from({ length: paragraphCount }, () => []);
        items.forEach((item, index) => {
            paragraphs[Math.floor(index * paragraphCount / items.length)].push(item);
        });
        return { type: 'paragraph', items: paragraphs.map((paragraph) => paragraph.join(' ')) };
    }
    return { type: 'list', items: items.map((item) => item.replace(bulletPrefix, '').trim()) };
}

export function formatSummaryForCopy(title, formattedSummary) {
    const body = formattedSummary.type === 'list'
        ? formattedSummary.items.map((item) => `• ${item}`).join('\n')
        : formattedSummary.items.join('\n\n');
    return [title, body].filter(Boolean).join('\n\n');
}
