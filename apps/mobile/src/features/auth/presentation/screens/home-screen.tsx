import { View } from 'react-native';

import { useServer, useSession } from '@/core/network/server-provider';
import { Button, ButtonText } from '@/core/ui/button';
import { Heading } from '@/core/ui/heading';
import { Text } from '@/core/ui/text';

export function HomeScreen() {
  const { serverUrl, authClient } = useServer();
  const { user } = useSession();

  const signOut = () => authClient?.signOut().catch(() => undefined);

  return (
    <View className="flex-1 justify-center gap-4 bg-background px-5">
      <Heading size="2xl">Bonjour {user?.name}</Heading>
      <Text className="text-muted-foreground">{serverUrl}</Text>
      <Button variant="outline" onPress={signOut}>
        <ButtonText>Se déconnecter</ButtonText>
      </Button>
    </View>
  );
}
