import type {
  PublishedByNode,
  PublishedValue,
} from '@/workflows/definitions/models/workflow-definition.model.ts';
import {
  MissingValueError,
  resolvedParameters,
} from '@/workflows/definitions/services/helpers/substitution.helper.ts';

const published: PublishedByNode = {
  trigger: {
    title: 'Database down',
    number: 42,
    locked: false,
    comments: 0,
    body: '',
  },
  notify: { message_id: 'm_1' },
};

const resolved = (value: PublishedValue, values = published) =>
  resolvedParameters({ text: value }, values).text;

describe('resolvedParameters', () => {
  describe('a value an earlier node published', () => {
    it.each<[string, string, PublishedValue]>([
      ['inside a sentence', 'Issue {{ trigger.title }}', 'Issue Database down'],
      ['without spaces', 'Issue {{trigger.title}}', 'Issue Database down'],
      [
        'across line breaks',
        'Issue {{\n  trigger.title\n}}',
        'Issue Database down',
      ],
      [
        'from several nodes',
        '{{ trigger.title }} sent as {{ notify.message_id }}',
        'Database down sent as m_1',
      ],
      [
        'named twice',
        '{{ trigger.title }}, again: {{ trigger.title }}',
        'Database down, again: Database down',
      ],
      ['a number in a sentence', 'Issue #{{ trigger.number }}', 'Issue #42'],
      [
        'a boolean in a sentence',
        'Locked: {{ trigger.locked }}',
        'Locked: false',
      ],
      ['a zero in a sentence', '{{ trigger.comments }} comments', '0 comments'],
      ['an empty text in a sentence', 'Body: {{ trigger.body }}', 'Body: '],
    ])('replaces a reference %s', (_, value, expected) => {
      expect(resolved(value)).toBe(expected);
    });

    it.each<[string, string, PublishedValue]>([
      ['a number', '{{ trigger.number }}', 42],
      ['a boolean', '{{ trigger.locked }}', false],
      ['a zero', '{{ trigger.comments }}', 0],
      ['an empty text', '{{ trigger.body }}', ''],
      ['a text', '{{ trigger.title }}', 'Database down'],
    ])(
      'keeps the type of %s when the reference is the whole value',
      (_, value, expected) => {
        expect(resolved(value)).toBe(expected);
      },
    );

    it('turns a number into text when anything surrounds the reference', () => {
      expect(resolved(' {{ trigger.number }}')).toBe(' 42');
    });
  });

  describe('a value that names nothing', () => {
    it.each<[string, PublishedValue]>([
      ['plain text', 'Hello'],
      ['an empty text', ''],
      ['a number', 3],
      ['a boolean', true],
      ['braces that never close', 'Issue {{ trigger.title'],
      ['braces that hold no reference', '{{ process.exit(1) }}'],
    ])('leaves %s as it is', (_, value) => {
      expect(resolved(value)).toBe(value);
    });

    it('returns every parameter, each under its own name', () => {
      expect(
        resolvedParameters(
          { channel: 'alerts', text: '{{ trigger.title }}', pin: true },
          published,
        ),
      ).toEqual({ channel: 'alerts', text: 'Database down', pin: true });
    });

    it('returns no parameter when there is none', () => {
      expect(resolvedParameters({}, published)).toEqual({});
    });

    it('does not change the parameters it was given', () => {
      const parameters = { text: '{{ trigger.title }}' };
      resolvedParameters(parameters, published);
      expect(parameters).toEqual({ text: '{{ trigger.title }}' });
    });
  });

  describe('a published value that looks like code', () => {
    it.each<[string, string]>([
      ['another reference', '{{ notify.message_id }}'],
      ['a replacement pattern', "$& $1 $$ $` $'"],
      ['a template literal', '${process.exit(1)}'],
      ['a script', '<script>alert(1)</script>'],
      ['a call', 'process.exit(1)'],
    ])('inserts %s as it is inside a sentence', (_, title) => {
      expect(
        resolved('Issue {{ trigger.title }}!', { trigger: { title } }),
      ).toBe(`Issue ${title}!`);
    });

    it('inserts another reference as it is when it is the whole value', () => {
      expect(
        resolved('{{ trigger.title }}', {
          trigger: { title: '{{ notify.message_id }}' },
          notify: { message_id: 'm_1' },
        }),
      ).toBe('{{ notify.message_id }}');
    });
  });

  describe('a value missing from the run', () => {
    it.each<[string, string, PublishedByNode]>([
      ['a key the node did not publish', '{{ trigger.author }}', published],
      ['a node that published nothing', '{{ comment.id }}', published],
      ['no node at all', '{{ trigger.title }}', {}],
      [
        'a key published as null',
        '{{ trigger.title }}',
        { trigger: { title: null } },
      ],
      [
        'a key published as undefined',
        '{{ trigger.title }}',
        { trigger: { title: undefined } },
      ],
      ['a key every object inherits', '{{ trigger.constructor }}', published],
      ['a node every object inherits', '{{ toString.length }}', published],
      ['the prototype of a node', '{{ trigger.__proto__ }}', published],
    ])('refuses %s', (_, value, values) => {
      expect(() => resolved(value, values)).toThrow(MissingValueError);
    });

    it('refuses it inside a sentence as it does alone', () => {
      expect(() => resolved('By {{ trigger.author }}')).toThrow(
        MissingValueError,
      );
    });

    it('refuses a key published as null inside a sentence', () => {
      expect(() =>
        resolved('Issue {{ trigger.title }}', { trigger: { title: null } }),
      ).toThrow(MissingValueError);
    });

    it('refuses the whole node when one of its values is missing', () => {
      expect(() =>
        resolvedParameters(
          {
            channel: 'alerts',
            text: '{{ trigger.title }} {{ trigger.author }}',
          },
          published,
        ),
      ).toThrow(MissingValueError);
    });

    it('names the missing reference', () => {
      expect(() => resolved('{{ trigger.author }}')).toThrow(
        expect.objectContaining({
          reference: { node: 'trigger', key: 'author' },
          message: '"trigger" published no "author" during this run',
        }),
      );
    });
  });
});
