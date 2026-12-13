import type { TriggerNode } from '@/workflows/definitions/index.ts';
import {
  scopedEvent,
  triggerScope,
} from '@/workflows/polling/services/helpers/polling.helper.ts';

const trigger: TriggerNode = {
  id: 'trigger',
  type: 'trigger',
  service: 'tracker',
  action: 'issue_opened',
  parameters: { repository: 'area', label: 'bug' },
  next: null,
};

describe('triggerScope', () => {
  it('gives the same scope whatever the order of the parameters, the node id or its successor', () => {
    expect(
      triggerScope({
        ...trigger,
        id: 'start',
        next: 'answer',
        parameters: { label: 'bug', repository: 'area' },
      }),
    ).toBe(triggerScope(trigger));
  });

  it.each<[string, Partial<TriggerNode>]>([
    ['another service', { service: 'chat' }],
    ['another action', { action: 'issue_closed' }],
    [
      'another parameter value',
      { parameters: { ...trigger.parameters, label: 'feature' } },
    ],
    ['one parameter less', { parameters: { repository: 'area' } }],
    [
      'a number where a text was',
      { parameters: { repository: 'area', label: 1 } },
    ],
  ])('gives another scope to %s', (_, change) => {
    expect(triggerScope({ ...trigger, ...change })).not.toBe(
      triggerScope(trigger),
    );
  });
});

describe('scopedEvent', () => {
  it('prefixes the id of the event and keeps what it publishes', () => {
    expect(
      scopedEvent('scope', { externalId: '42', published: { title: 'Bug' } }),
    ).toEqual({ externalId: 'scope:42', published: { title: 'Bug' } });
  });
});
