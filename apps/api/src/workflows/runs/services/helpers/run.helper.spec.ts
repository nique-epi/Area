import { eventRunId } from '@/workflows/runs/services/helpers/run.helper.ts';

const DNS_NAMESPACE = '6ba7b810-9dad-11d1-80b4-00c04fd430c8';
const WORKFLOW = '019b0c2e-7a10-7c3e-9f4b-2d6a8e1c5f70';
const OTHER_WORKFLOW = '019b0c2e-7a10-7c3e-9f4b-2d6a8e1c5f71';

describe('eventRunId', () => {
  it('gives the published version 5 UUID of a known name', () => {
    expect(eventRunId(DNS_NAMESPACE, 'www.example.com')).toBe(
      '2ed6657d-e927-568b-95e1-2665a8aea6a2',
    );
  });

  it('gives the same id to the same event of the same workflow', () => {
    expect(eventRunId(WORKFLOW, 'issue-42')).toBe(
      eventRunId(WORKFLOW, 'issue-42'),
    );
  });

  it('gives another id to another event or another workflow', () => {
    const id = eventRunId(WORKFLOW, 'issue-42');

    expect(eventRunId(WORKFLOW, 'issue-43')).not.toBe(id);
    expect(eventRunId(OTHER_WORKFLOW, 'issue-42')).not.toBe(id);
  });
});
