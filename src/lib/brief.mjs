// Pure, deterministic brief logic. No LLM, no external calls, no storage.
// Kept dependency-free so it can be unit-tested locally with `node --test`.

const DAY_MS = 24 * 60 * 60 * 1000;

/** Extract plain text from an Atlassian Document Format (ADF) node. */
export function adfToText(node, depth = 0) {
  if (!node || depth > 12) return '';
  if (typeof node === 'string') return node;
  if (node.type === 'text') return node.text || '';
  if (node.type === 'hardBreak') return '\n';
  if (node.type === 'mention') return node.attrs?.text || '@mention';
  const children = Array.isArray(node.content) ? node.content : [];
  const joined = children.map((child) => adfToText(child, depth + 1)).join('');
  // Block-level nodes get a trailing space so words do not run together.
  return ['paragraph', 'heading', 'listItem', 'blockquote'].includes(node.type)
    ? `${joined} `
    : joined;
}

export function truncate(text, max = 280) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}

function daysBetween(from, to) {
  return Math.floor((to.getTime() - from.getTime()) / DAY_MS);
}

function parseDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Build a context brief from a Jira REST v3 issue payload.
 * @param {object} issue  Issue object with `key` and `fields`.
 * @param {object} [latestComment]  Most recent comment, if fetched separately.
 * @param {Date} [now]  Injectable clock for tests.
 */
export function buildBrief(issue, latestComment = null, now = new Date()) {
  const fields = issue?.fields || {};
  const statusName = fields.status?.name || 'Unknown status';
  const statusCategory = fields.status?.statusCategory?.key || 'undefined';
  const isDone = statusCategory === 'done';
  const assignee = fields.assignee?.displayName || null;
  const reporter = fields.reporter?.displayName || null;
  const priority = fields.priority?.name || null;
  const dueDate = parseDate(fields.duedate);
  const updated = parseDate(fields.updated);
  const created = parseDate(fields.created);

  const comments = fields.comment?.comments || [];
  const commentTotal = fields.comment?.total ?? comments.length;
  const lastComment = latestComment || comments[comments.length - 1] || null;
  const lastCommentAt = parseDate(lastComment?.created);

  const links = Array.isArray(fields.issuelinks) ? fields.issuelinks : [];
  const blockedBy = links
    .filter((link) => link.type?.name === 'Blocks' && link.inwardIssue)
    .filter((link) => link.inwardIssue.fields?.status?.statusCategory?.key !== 'done')
    .map((link) => ({
      key: link.inwardIssue.key,
      summary: truncate(link.inwardIssue.fields?.summary, 90),
      status: link.inwardIssue.fields?.status?.name || 'Unknown',
    }));
  const blocks = links
    .filter((link) => link.type?.name === 'Blocks' && link.outwardIssue)
    .map((link) => link.outwardIssue.key);

  const subtasks = Array.isArray(fields.subtasks) ? fields.subtasks : [];
  const openSubtasks = subtasks.filter(
    (sub) => sub.fields?.status?.statusCategory?.key !== 'done',
  ).length;

  const reasons = [];
  let score = 0;
  const add = (points, label) => {
    score += points;
    reasons.push({ points, label });
  };

  let dueInDays = null;
  if (!isDone) {
    if (dueDate) {
      dueInDays = daysBetween(now, dueDate);
      if (dueInDays < 0) add(40, `Overdue by ${Math.abs(dueInDays)} day(s)`);
      else if (dueInDays <= 2) add(30, `Due in ${dueInDays} day(s)`);
      else if (dueInDays <= 7) add(15, `Due in ${dueInDays} days`);
    } else {
      add(5, 'No due date set');
    }
    if (!assignee) add(20, 'Unassigned');
    if (priority === 'Highest') add(20, 'Highest priority');
    else if (priority === 'High') add(12, 'High priority');
    if (blockedBy.length > 0) {
      add(25, `Blocked by ${blockedBy.map((b) => b.key).join(', ')}`);
    }
    if (updated) {
      const staleDays = daysBetween(updated, now);
      if (staleDays >= 14) add(20, `No update for ${staleDays} days`);
      else if (staleDays >= 7) add(10, `No update for ${staleDays} days`);
    }
    if (commentTotal === 0) add(8, 'No comments yet');
    else if (lastCommentAt && daysBetween(lastCommentAt, now) >= 14) {
      add(10, `Last comment ${daysBetween(lastCommentAt, now)} days ago`);
    }
    if (openSubtasks > 0 && dueInDays !== null && dueInDays <= 7) {
      add(10, `${openSubtasks} open subtask(s) with the deadline near`);
    }
  }

  score = Math.min(100, score);
  const level = isDone
    ? 'Done'
    : score >= 75
      ? 'Critical'
      : score >= 50
        ? 'High'
        : score >= 25
          ? 'Watch'
          : 'Low';

  const nextStep = isDone
    ? 'No action needed — this issue is done.'
    : blockedBy.length > 0
      ? `Chase the blocker ${blockedBy[0].key} (${blockedBy[0].status}) first.`
      : !assignee
        ? 'Assign an owner so the deadline has someone accountable.'
        : dueInDays !== null && dueInDays < 0
          ? `Ask ${assignee} for a revised date or a scope cut today.`
          : dueInDays !== null && dueInDays <= 2
            ? `Confirm with ${assignee} that this can still land on time.`
            : commentTotal === 0
              ? 'Add a first comment with the current plan.'
              : 'No urgent signal — keep the normal cadence.';

  return {
    key: issue?.key || 'UNKNOWN',
    summary: truncate(fields.summary, 160) || '(no summary)',
    issueType: fields.issuetype?.name || 'Issue',
    project: fields.project?.name || null,
    status: statusName,
    statusCategory,
    isDone,
    assignee,
    reporter,
    priority,
    labels: Array.isArray(fields.labels) ? fields.labels.slice(0, 8) : [],
    dueDate: fields.duedate || null,
    dueInDays,
    createdDaysAgo: created ? daysBetween(created, now) : null,
    updatedDaysAgo: updated ? daysBetween(updated, now) : null,
    commentTotal,
    lastComment: lastComment
      ? {
          author: lastComment.author?.displayName || 'Unknown',
          created: lastComment.created || null,
          daysAgo: lastCommentAt ? daysBetween(lastCommentAt, now) : null,
          excerpt: truncate(adfToText(lastComment.body), 280),
        }
      : null,
    blockedBy,
    blocks,
    subtasks: { total: subtasks.length, open: openSubtasks },
    attention: { score, level, reasons: reasons.sort((a, b) => b.points - a.points) },
    nextStep,
    generatedAt: now.toISOString(),
  };
}
