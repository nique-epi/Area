import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { RunStep } from '@/core/ui/run-step';

test('shows the step and what happened', async () => {
  await render(
    <RunStep
      status="failure"
      label="Reaction · Gmail"
      title="Send a mail"
      detail="Failed after 0.9 s."
      isLast
    >
      <Text>HTTP 401</Text>
    </RunStep>,
  );

  expect(screen.getByText('Reaction · Gmail')).toBeOnTheScreen();
  expect(screen.getByText('Send a mail')).toBeOnTheScreen();
  expect(screen.getByText('Failed after 0.9 s.')).toBeOnTheScreen();
  expect(screen.getByText('HTTP 401')).toBeOnTheScreen();
});
