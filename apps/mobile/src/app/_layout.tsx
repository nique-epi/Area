import '@/core/theme/global.css';

import { SplashScreen, Stack } from 'expo-router';
import { useEffect, useState } from 'react';

import {
  ServerProvider,
  useServer,
  useSession,
} from '@/core/network/server-provider';
import { GluestackUIProvider } from '@/core/ui/gluestack-ui-provider';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <GluestackUIProvider mode="light">
      <ServerProvider>
        <RootNavigator />
      </ServerProvider>
    </GluestackUIProvider>
  );
}

function RootNavigator() {
  const { isLoading, serverUrl } = useServer();
  const { isPending, user } = useSession();
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (!isLoading && !isPending) {
      setIsReady(true);
      SplashScreen.hide();
    }
  }, [isLoading, isPending]);

  if (!isReady) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected
        guard={user !== null}
        redirectTo={serverUrl ? '/sign-in' : '/server'}
      >
        <Stack.Screen name="index" />
      </Stack.Protected>
      <Stack.Protected guard={user === null} redirectTo="/">
        <Stack.Screen name="server" />
        <Stack.Protected guard={serverUrl !== null} redirectTo="/server">
          <Stack.Screen name="sign-in" />
        </Stack.Protected>
      </Stack.Protected>
    </Stack>
  );
}
