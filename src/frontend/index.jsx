import React, { useCallback, useEffect, useState } from 'react';
import ForgeReconciler, {
  Badge,
  Button,
  Heading,
  Inline,
  Lozenge,
  ProgressBar,
  SectionMessage,
  Spinner,
  Stack,
  Strong,
  Text,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const LEVEL_APPEARANCE = {
  Done: 'success',
  Low: 'success',
  Watch: 'inprogress',
  High: 'moved',
  Critical: 'removed',
};

function Row({ label, children }) {
  return (
    <Inline space="space.100" alignBlock="center">
      <Text>
        <Strong>{label}:</Strong>
      </Text>
      {children}
    </Inline>
  );
}

function Brief({ data }) {
  const { attention } = data;
  return (
    <Stack space="space.200">
      <Inline space="space.100" alignBlock="center">
        <Heading as="h3">Attention score: {attention.score}/100</Heading>
        <Lozenge appearance={LEVEL_APPEARANCE[attention.level] || 'default'}>
          {attention.level}
        </Lozenge>
      </Inline>
      <ProgressBar value={attention.score / 100} />
      <Text>{data.nextStep}</Text>

      <Stack space="space.050">
        <Row label="Issue">
          <Text>
            {data.key} · {data.issueType}
            {data.project ? ` · ${data.project}` : ''}
          </Text>
        </Row>
        <Row label="Status">
          <Lozenge>{data.status}</Lozenge>
        </Row>
        <Row label="Assignee">
          <Text>{data.assignee || 'Unassigned'}</Text>
        </Row>
        <Row label="Priority">
          <Text>{data.priority || 'Not set'}</Text>
        </Row>
        <Row label="Due date">
          <Text>
            {data.dueDate
              ? `${data.dueDate}${
                  data.dueInDays === null
                    ? ''
                    : data.dueInDays < 0
                      ? ` (${Math.abs(data.dueInDays)}d overdue)`
                      : ` (in ${data.dueInDays}d)`
                }`
              : 'Not set'}
          </Text>
        </Row>
        <Row label="Last update">
          <Text>
            {data.updatedDaysAgo === null
              ? 'Unknown'
              : data.updatedDaysAgo === 0
                ? 'Today'
                : `${data.updatedDaysAgo} day(s) ago`}
          </Text>
        </Row>
        <Row label="Subtasks">
          <Text>
            {data.subtasks.open} open / {data.subtasks.total} total
          </Text>
        </Row>
        {data.labels.length > 0 && (
          <Inline space="space.050">
            {data.labels.map((label) => (
              <Badge key={label}>{label}</Badge>
            ))}
          </Inline>
        )}
      </Stack>

      {attention.reasons.length > 0 && (
        <Stack space="space.050">
          <Heading as="h4">Why this score</Heading>
          {attention.reasons.map((reason) => (
            <Text key={reason.label}>
              +{reason.points} — {reason.label}
            </Text>
          ))}
        </Stack>
      )}

      {data.blockedBy.length > 0 && (
        <SectionMessage appearance="warning" title="Blocked">
          <Text>
            Waiting on{' '}
            {data.blockedBy.map((b) => `${b.key} (${b.status})`).join(', ')}.
          </Text>
        </SectionMessage>
      )}

      <Stack space="space.050">
        <Heading as="h4">Latest comment ({data.commentTotal} total)</Heading>
        {data.lastComment ? (
          <Stack space="space.050">
            <Text>
              {data.lastComment.author}
              {data.lastComment.daysAgo === null
                ? ''
                : data.lastComment.daysAgo === 0
                  ? ' · today'
                  : ` · ${data.lastComment.daysAgo} day(s) ago`}
            </Text>
            <Text>{data.lastComment.excerpt || '(no text)'}</Text>
          </Stack>
        ) : (
          <Text>No comments yet.</Text>
        )}
      </Stack>

      <Text>
        Deterministic signals from live Jira data — no AI model, nothing stored
        outside Jira.
      </Text>
    </Stack>
  );
}

const App = () => {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });

  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, status: 'loading', error: null }));
    try {
      const data = await invoke('getIssueBrief');
      setState({ status: 'ready', data, error: null });
    } catch (error) {
      setState({
        status: 'error',
        data: null,
        error: error?.message || 'Could not load the issue brief.',
      });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Stack space="space.200">
      {state.status === 'loading' && (
        <Inline space="space.100" alignBlock="center">
          <Spinner />
          <Text>Loading issue context…</Text>
        </Inline>
      )}
      {state.status === 'error' && (
        <SectionMessage appearance="error" title="Could not load the brief">
          <Text>{state.error}</Text>
        </SectionMessage>
      )}
      {state.status === 'ready' && state.data && <Brief data={state.data} />}
      <Button onClick={load} isDisabled={state.status === 'loading'}>
        Refresh brief
      </Button>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
