import { useState } from 'react';
import { View } from 'react-native';

import { useServer } from '@/core/network/server-provider';
import { Alert, AlertText } from '@/core/ui/alert';
import { Button, ButtonSpinner, ButtonText } from '@/core/ui/button';
import { Heading } from '@/core/ui/heading';

import { Field } from '@/features/auth/presentation/components/field';

type Notice = { variant: 'default' | 'warning' | 'destructive'; text: string };

const NOTICES = {
  notVerified: {
    variant: 'warning',
    text: "Ce compte n'est pas encore confirmé. Ouvrez le lien reçu par email.",
  },
  failed: {
    variant: 'destructive',
    text: 'Échec. Vérifiez votre email et votre mot de passe.',
  },
  tooManyAttempts: {
    variant: 'destructive',
    text: 'Trop de tentatives. Réessayez dans un instant.',
  },
  unreachable: { variant: 'destructive', text: 'Serveur injoignable.' },
  signedUp: {
    variant: 'default',
    text: 'Compte créé. Ouvrez le lien reçu par email, puis connectez-vous.',
  },
  serverError: {
    variant: 'destructive',
    text: 'Le serveur a rencontré une erreur. Réessayez dans un instant.',
  },
} satisfies Record<string, Notice>;

const TOO_MANY_REQUESTS_STATUS = 429;
const FIRST_SERVER_ERROR_STATUS = 500;

const NOTICE_BY_ERROR_CODE: Record<string, Notice> = {
  EMAIL_NOT_VERIFIED: NOTICES.notVerified,
};

function noticeFor(error: { status: number; code?: string }): Notice {
  if (error.status === TOO_MANY_REQUESTS_STATUS) {
    return NOTICES.tooManyAttempts;
  }
  if (error.status >= FIRST_SERVER_ERROR_STATUS) {
    return NOTICES.serverError;
  }
  return (error.code && NOTICE_BY_ERROR_CODE[error.code]) || NOTICES.failed;
}

export function SignInScreen() {
  const { authClient, editServer } = useServer();
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async () => {
    if (!authClient) return;
    setNotice(null);
    setIsSubmitting(true);
    try {
      const { error } = isSignUp
        ? await authClient.signUp.email({ name, email, password })
        : await authClient.signIn.email({ email, password });
      if (error) {
        setNotice(noticeFor(error));
      } else if (isSignUp) {
        setIsSignUp(false);
        setNotice(NOTICES.signedUp);
      }
    } catch {
      setNotice(NOTICES.unreachable);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View className="flex-1 justify-center gap-4 bg-background px-5">
      <Heading size="2xl">{isSignUp ? 'Créer un compte' : 'Connexion'}</Heading>
      {isSignUp ? (
        <Field label="Nom" value={name} onChangeText={setName} />
      ) : null}
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <Field
        label="Mot de passe"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
      {notice ? (
        <Alert variant={notice.variant}>
          <AlertText>{notice.text}</AlertText>
        </Alert>
      ) : null}
      <Button onPress={submit} isDisabled={isSubmitting}>
        {isSubmitting ? <ButtonSpinner /> : null}
        <ButtonText>{isSignUp ? 'Créer le compte' : 'Se connecter'}</ButtonText>
      </Button>
      <Button variant="link" onPress={() => setIsSignUp(!isSignUp)}>
        <ButtonText>
          {isSignUp ? "J'ai déjà un compte" : 'Créer un compte'}
        </ButtonText>
      </Button>
      <Button variant="link" onPress={editServer}>
        <ButtonText>Changer de serveur</ButtonText>
      </Button>
    </View>
  );
}
