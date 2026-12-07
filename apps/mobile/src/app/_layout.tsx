import '@/core/theme/global.css';

import { Stack } from 'expo-router';

import { GluestackUIProvider } from '@/core/ui/gluestack-ui-provider';

export default function RootLayout() {
  return (
    <GluestackUIProvider mode="light">
      <Stack />
    </GluestackUIProvider>
  );
}
