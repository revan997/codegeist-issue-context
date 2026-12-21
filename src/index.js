import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';
import { buildBrief } from './lib/brief.mjs';

const resolver = new Resolver();

const ISSUE_FIELDS = [
  'summary',
  'status',
  'assignee',
  'reporter',
  'priority',
  'duedate',
  'created',
  'updated',
  'labels',
  'issuetype',
  'project',
  'issuelinks',
  'subtasks',
  'comment',
].join(',');

async function fetchJson(request) {
  const response = await request;
  if (!response.ok) {
    // Do not echo the response body to the UI; status is enough to debug.
    throw new Error(`Jira REST request failed with status ${response.status}`);
  }
  return response.json();
}

resolver.define('getIssueBrief', async ({ context }) => {
  const issueKey = context?.extension?.issue?.key;
  if (!issueKey) {
    throw new Error('No issue key in the panel context. Open this panel from a Jira issue.');
  }

  // Runs as the viewing user, so Jira permissions decide what is visible.
  // Only scope needed: read:jira-work (declared in manifest.yml).
  const [issue, commentPage] = await Promise.all([
    fetchJson(
      api
        .asUser()
        .requestJira(route`/rest/api/3/issue/${issueKey}?fields=${ISSUE_FIELDS}`),
    ),
    fetchJson(
      api
        .asUser()
        .requestJira(
          route`/rest/api/3/issue/${issueKey}/comment?orderBy=-created&maxResults=1`,
        ),
    ).catch(() => null), // A comment failure must not blank the whole panel.
  ]);

  const latestComment = commentPage?.comments?.[0] || null;
  return buildBrief(issue, latestComment);
});

export const handler = resolver.getDefinitions();
