import { Test } from '@nestjs/testing';
import { FakeConnectorsModule } from '@/connectors/registry/specs/fake-connectors.module.ts';
import { DefinitionsModule } from '@/workflows/definitions/definitions.module.ts';
import {
  DefinitionsService,
  InvalidDefinitionException,
} from '@/workflows/definitions/services/definitions.service.ts';

const repeat = {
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

async function bootDefinitions() {
  const moduleRef = await Test.createTestingModule({
    imports: [DefinitionsModule, FakeConnectorsModule],
  }).compile();
  await moduleRef.init();
  return moduleRef;
}

const refusal = (parse: () => unknown): InvalidDefinitionException => {
  try {
    parse();
  } catch (error) {
    if (error instanceof InvalidDefinitionException) {
      return error;
    }
  }
  throw new Error('the definition was not refused');
};

describe('DefinitionsService.parse', () => {
  it('gives back a definition the discovered catalogue accepts', async () => {
    const moduleRef = await bootDefinitions();
    expect(moduleRef.get(DefinitionsService).parse(repeat)).toEqual(repeat);
    await moduleRef.close();
  });

  it('answers 400 with the path and reason of a wrong shape', async () => {
    const moduleRef = await bootDefinitions();
    const error = refusal(() =>
      moduleRef.get(DefinitionsService).parse({ nodes: [] }),
    );
    expect(error.getStatus()).toBe(400);
    expect(error.problems.map(({ path }) => path)).toEqual(['nodes']);
    await moduleRef.close();
  });

  it('answers 400 with the reference the catalogue refuses', async () => {
    const moduleRef = await bootDefinitions();
    const [trigger, answer] = repeat.nodes;
    const error = refusal(() =>
      moduleRef.get(DefinitionsService).parse({
        nodes: [
          trigger,
          {
            ...answer,
            parameters: { channel: 'general', text: '{{ trigger.author }}' },
          },
        ],
      }),
    );
    expect(error.getResponse()).toEqual({
      statusCode: 400,
      error: 'Bad Request',
      message: 'the workflow definition is invalid',
      problems: [
        {
          path: 'nodes.1.parameters.text',
          message: '"trigger" does not publish "author"',
        },
      ],
    });
    await moduleRef.close();
  });
});
