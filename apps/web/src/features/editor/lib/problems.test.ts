import { expect, test } from 'vitest';
import { placeProblems } from '@/features/editor/lib/problems';
import type { LibraryCreateBodyDefinition } from '@/lib/api-client';

const DEFINITION: LibraryCreateBodyDefinition = {
  nodes: [
    {
      id: 'trigger',
      type: 'trigger',
      service: 'github',
      action: 'issue_opened',
      parameters: {},
      next: null,
    },
  ],
};

test.each([
  ['definition.nodes.0.parameters.text', 'trigger', 'parameters.text'],
  ['definition.nodes.0', 'trigger', ''],
  ['definition.nodes', null, 'definition.nodes'],
  ['definition.nodes.7.service', null, 'definition.nodes.7.service'],
  ['name', null, 'name'],
])('places the problem found at %s', (path, nodeId, field) => {
  expect(placeProblems([{ path, message: 'no' }], DEFINITION)).toEqual([
    { nodeId, field, message: 'no' },
  ]);
});
