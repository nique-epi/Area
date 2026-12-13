import type { WorkflowDefinition } from '@/workflows/definitions/index.ts';

export const urgentIssue: WorkflowDefinition = {
  nodes: [
    {
      id: 'trigger',
      type: 'trigger',
      service: 'tracker',
      action: 'issue_opened',
      parameters: { repository: 'area' },
      next: 'urgent',
    },
    {
      id: 'urgent',
      type: 'condition',
      reference: { node: 'trigger', key: 'title' },
      operator: 'contains',
      value: 'urgent',
      then: 'alert',
      else: 'label',
    },
    {
      id: 'alert',
      type: 'reaction',
      service: 'chat',
      reaction: 'send_message',
      parameters: { channel: 'alerts', text: 'Issue {{ trigger.title }}' },
      next: 'comment',
    },
    {
      id: 'comment',
      type: 'reaction',
      service: 'tracker',
      reaction: 'comment',
      parameters: {
        issue: '{{ trigger.number }}',
        text: 'Alert sent as {{ alert.message }}',
      },
      next: null,
    },
    {
      id: 'label',
      type: 'reaction',
      service: 'tracker',
      reaction: 'comment',
      parameters: { issue: '{{ trigger.number }}', text: 'Not urgent' },
      next: null,
    },
  ],
};
