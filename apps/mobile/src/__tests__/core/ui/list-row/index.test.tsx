import { fireEvent, render, screen } from '@testing-library/react-native';

import { ListRow } from '@/core/ui/list-row';

test('shows the title and the subtitle', async () => {
  await render(
    <ListRow title="Server address" subtitle="http://192.168.1.20:8080" />,
  );

  expect(screen.getByText('Server address')).toBeOnTheScreen();
  expect(screen.getByText('http://192.168.1.20:8080')).toBeOnTheScreen();
});

test('is a button that calls onPress when it has one', async () => {
  const onPress = jest.fn();
  await render(<ListRow title="Server address" onPress={onPress} />);

  await fireEvent.press(screen.getByRole('button'));

  expect(onPress).toHaveBeenCalledTimes(1);
});

test('is not a button without onPress', async () => {
  await render(<ListRow title="App version" />);

  expect(screen.queryByRole('button')).toBeNull();
});
