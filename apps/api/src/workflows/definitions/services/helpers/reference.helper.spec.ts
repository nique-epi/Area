import { templates } from '@/workflows/definitions/services/helpers/reference.helper.ts';

describe('templates', () => {
  it.each<[string, string, ReturnType<typeof templates>]>([
    ['nothing in plain text', 'Hello', []],
    [
      'a reference',
      '{{ trigger.subject }}',
      [
        {
          text: '{{ trigger.subject }}',
          reference: { node: 'trigger', key: 'subject' },
        },
      ],
    ],
    [
      'a reference without spaces',
      '{{node_2.file_id}}',
      [
        {
          text: '{{node_2.file_id}}',
          reference: { node: 'node_2', key: 'file_id' },
        },
      ],
    ],
    [
      'every reference of a sentence, in order',
      'From {{ a.x }} to {{ b.y }}',
      [
        { text: '{{ a.x }}', reference: { node: 'a', key: 'x' } },
        { text: '{{ b.y }}', reference: { node: 'b', key: 'y' } },
      ],
    ],
    [
      'braces without a key',
      '{{ trigger }}',
      [{ text: '{{ trigger }}', reference: null }],
    ],
    [
      'braces that hold code',
      '{{ process.exit(1) }}',
      [{ text: '{{ process.exit(1) }}', reference: null }],
    ],
    ['empty braces', '{{}}', [{ text: '{{}}', reference: null }]],
    [
      'a reference written over several lines',
      '{{\n  trigger.subject\n}}',
      [
        {
          text: '{{\n  trigger.subject\n}}',
          reference: { node: 'trigger', key: 'subject' },
        },
      ],
    ],
    [
      'braces that hold code over several lines',
      '{{\nprocess.exit(1)\n}}',
      [{ text: '{{\nprocess.exit(1)\n}}', reference: null }],
    ],
    ['nothing in single braces', '{ trigger.subject }', []],
  ])('finds %s', (_, value, found) => {
    expect(templates(value)).toEqual(found);
  });
});
