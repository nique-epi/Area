import { render, screen } from '@testing-library/react-native';
import Index from '@/app/index';

test('renders the application name as a header', async () => {
  await render(<Index />);

  expect(screen.getByRole('header').props.children).toBe('AREA');
});
