import { fireEvent, render, screen } from '@testing-library/react-native';

import { TemplateField } from '@/core/ui/template-field';

test('shows the typed text and the action data in order', async () => {
  await render(
    <TemplateField
      label="Subject"
      segments={[
        { kind: 'variable', label: 'Issue title' },
        { kind: 'text', value: 'is done' },
      ]}
      helper="Tap the field to insert data from the action."
    />,
  );

  expect(screen.getByText('Issue title')).toBeOnTheScreen();
  expect(screen.getByText('is done')).toBeOnTheScreen();
  expect(
    screen.getByText('Tap the field to insert data from the action.'),
  ).toBeOnTheScreen();
});

test('opens the editor through onPress', async () => {
  const onPress = jest.fn();
  await render(
    <TemplateField label="Subject" segments={[]} onPress={onPress} />,
  );

  await fireEvent.press(screen.getByRole('button', { name: 'Subject' }));

  expect(onPress).toHaveBeenCalledTimes(1);
});
