export const repeat = {
  nodes: [
    {
      id: 'trigger',
      type: 'trigger',
      service: 'echo',
      action: 'message_received',
      parameters: { channel: 'general' },
      next: 'answer',
    },
    {
      id: 'answer',
      type: 'reaction',
      service: 'echo',
      reaction: 'send_message',
      parameters: { channel: 'general', text: 'Heard {{ trigger.text }}' },
      next: null,
    },
  ],
};
