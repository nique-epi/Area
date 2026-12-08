import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { isServerReachable } from '@/core/network/server';
import { useServer } from '@/core/network/server-provider';
import { Alert, AlertText } from '@/core/ui/alert';
import { Button, ButtonSpinner, ButtonText } from '@/core/ui/button';
import { Heading } from '@/core/ui/heading';

import { Field } from '@/features/auth/presentation/components/field';

export function ServerScreen() {
  const router = useRouter();
  const { serverUrl, setServerUrl } = useServer();
  const [input, setInput] = useState(serverUrl ?? '');
  const [isChecking, setIsChecking] = useState(false);
  const [isUnreachable, setIsUnreachable] = useState(false);

  const submit = async () => {
    const url = input.trim().replace(/\/+$/, '');
    setIsChecking(true);
    const reachable = await isServerReachable(url);
    setIsChecking(false);
    setIsUnreachable(!reachable);
    if (!reachable) return;
    if (url === serverUrl) {
      router.replace('/sign-in');
    } else {
      await setServerUrl(url);
    }
  };

  return (
    <View className="flex-1 justify-center gap-4 bg-background px-5">
      <Heading size="2xl">Où se trouve votre serveur AREA ?</Heading>
      <Field
        label="Adresse du serveur"
        value={input}
        onChangeText={setInput}
        placeholder="http://192.168.1.20:8080"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />
      {isUnreachable ? (
        <Alert variant="destructive">
          <AlertText>
            Serveur injoignable. Vérifiez l'adresse (avec http://) et le réseau.
          </AlertText>
        </Alert>
      ) : null}
      <Button onPress={submit} isDisabled={isChecking}>
        {isChecking ? <ButtonSpinner /> : null}
        <ButtonText>Tester et continuer</ButtonText>
      </Button>
    </View>
  );
}
