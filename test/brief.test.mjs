import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adfToText, buildBrief } from '../src/lib/brief.mjs';

const NOW = new Date('2026-12-21T12:00:00Z');

function issue(overrides = {}) {
  return {
    key: 'DEMO-42',
    fields: {
      summary: 'Ship the thing',
      status: { name: 'In Progress', statusCategory: { key: 'indeterminate' } },
      assignee: { displayName: 'Ada' },
      reporter: { displayName: 'Ben' },
      priority: { name: 'Medium' },
      duedate: '2027-01-15',
      created: '2026-12-01T09:00:00Z',
      updated: '2026-12-21T09:00:00Z',
      labels: ['backend'],
      issuetype: { name: 'Task' },
      project: { name: 'Demo' },
      issuelinks: [],
      subtasks: [],
      comment: { total: 1, comments: [] },
      ...overrides,
    },
  };
}

test('healthy issue scores low', () => {
  const brief = buildBrief(issue(), null, NOW);
  assert.equal(brief.attention.level, 'Low');
  assert.equal(brief.attention.score, 0);
  assert.equal(brief.assignee, 'Ada');
});

test('overdue + unassigned + highest + blocked is critical', () => {
  const brief = buildBrief(
    issue({
      assignee: null,
      priority: { name: 'Highest' },
      duedate: '2026-12-18',
      updated: '2026-12-01T09:00:00Z',
      comment: { total: 0, comments: [] },
      issuelinks: [
        {
          type: { name: 'Blocks' },
          inwardIssue: {
            key: 'DEMO-7',
            fields: {
              summary: 'API ready',
              status: { name: 'To Do', statusCategory: { key: 'new' } },
            },
          },
        },
      ],
    }),
    null,
    NOW,
  );
  assert.equal(brief.attention.level, 'Critical');
  assert.equal(brief.attention.score, 100); // capped
  assert.match(brief.nextStep, /DEMO-7/);
  assert.equal(brief.blockedBy[0].key, 'DEMO-7');
});

test('done issue never raises attention', () => {
  const brief = buildBrief(
    issue({
      status: { name: 'Done', statusCategory: { key: 'done' } },
      assignee: null,
      duedate: '2026-01-01',
    }),
    null,
    NOW,
  );
  assert.equal(brief.attention.score, 0);
  assert.equal(brief.attention.level, 'Done');
});

test('latest comment excerpt is extracted from ADF', () => {
  const comment = {
    author: { displayName: 'Ada' },
    created: '2026-12-20T10:00:00Z',
    body: {
      type: 'doc',
      version: 1,
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Waiting on review from Ben.' }],
        },
      ],
    },
  };
  const brief = buildBrief(issue(), comment, NOW);
  assert.equal(brief.lastComment.excerpt, 'Waiting on review from Ben.');
  assert.equal(brief.lastComment.daysAgo, 1);
  assert.equal(adfToText(comment.body).trim(), 'Waiting on review from Ben.');
});

test('missing fields do not crash', () => {
  const brief = buildBrief({ key: 'X-1', fields: {} }, null, NOW);
  assert.equal(brief.key, 'X-1');
  assert.ok(brief.attention.score > 0); // unassigned + no due date + no comments
});
