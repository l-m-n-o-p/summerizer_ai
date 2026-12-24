import test from 'node:test';
import assert from 'node:assert/strict';
import { formatSummary, formatSummaryForCopy } from '../src/utils/summary.js';

test('connected events become a paragraph', () => {
    assert.deepEqual(formatSummary([
        'The team opened the first station in May.',
        'Later, it expanded the network to three cities.',
        'As a result, more people could use the service.',
    ]), {
        type: 'paragraph',
        items: ['The team opened the first station in May. Later, it expanded the network to three cities. As a result, more people could use the service.'],
    });
});

test('independent takeaways remain a list', () => {
    assert.deepEqual(formatSummary([
        'The plan costs $20 per month.',
        'Customers get five projects.',
        'Annual billing includes a discount.',
    ]), {
        type: 'list',
        items: ['The plan costs $20 per month.', 'Customers get five projects.', 'Annual billing includes a discount.'],
    });
});

test('related sentences can form a paragraph without transition words', () => {
    assert.equal(formatSummary([
        'The river bridge closed on Monday.',
        'Engineers found damage to the river bridge.',
        'Repair crews will inspect the river bridge on Friday.',
    ]).type, 'paragraph');
});

test('groups prose returned as unmarked sentences into paragraphs', () => {
    const result = formatSummary([
        'Creative work often begins by combining ideas from different fields.',
        'The author describes a process for collecting useful observations.',
        'Rest can help people see connections they missed earlier.',
        'The final step is to test the new idea with others.',
        'Feedback helps refine the idea before it reaches an audience.',
    ]);
    assert.equal(result.type, 'paragraph');
    assert.equal(result.items.length, 2);
});

test('preserves paragraph breaks and recognizes explicit lists', () => {
    assert.deepEqual(formatSummary('First paragraph.\n\nSecond paragraph.'), {
        type: 'paragraph', items: ['First paragraph.', 'Second paragraph.'],
    });
    assert.deepEqual(formatSummary('- First point\n- Second point'), {
        type: 'list', items: ['First point', 'Second point'],
    });
    assert.deepEqual(formatSummary(['1. First point', '2. Second point']), {
        type: 'list', items: ['First point', 'Second point'],
    });
});

test('handles empty and single summaries', () => {
    assert.deepEqual(formatSummary(null), { type: 'paragraph', items: [] });
    assert.deepEqual(formatSummary([' ', null]), { type: 'paragraph', items: [] });
    assert.deepEqual(formatSummary(['A short summary.']), {
        type: 'paragraph', items: ['A short summary.'],
    });
});

test('copies the displayed title with paragraphs or bullets', () => {
    assert.equal(formatSummaryForCopy('Article title', {
        type: 'paragraph', items: ['First paragraph.', 'Second paragraph.'],
    }), 'Article title\n\nFirst paragraph.\n\nSecond paragraph.');
    assert.equal(formatSummaryForCopy('Article title', {
        type: 'list', items: ['First point.', 'Second point.'],
    }), 'Article title\n\n• First point.\n• Second point.');
});
