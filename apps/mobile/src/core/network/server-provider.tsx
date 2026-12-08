import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';
import * as SecureStore from 'expo-secure-store';
import { createContext, type ReactNode, use, useEffect, useState } from 'react';

import { readServerUrl, saveServerUrl } from '@/core/network/server';

function createAreaAuthClient(serverUrl: string) {
  return createAuthClient({
    baseURL: `${serverUrl}/api/auth`,
    plugins: [
      expoClient({
        scheme: 'area',
        storagePrefix: 'area',
        storage: SecureStore,
      }),
    ],
  });
}

type AuthClient = ReturnType<typeof createAreaAuthClient>;
type User = AuthClient['$Infer']['Session']['user'];

type ServerState = {
  isLoading: boolean;
  serverUrl: string | null;
  authClient: AuthClient | null;
  isEditingServer: boolean;
  editServer: () => void;
  setServerUrl: (url: string) => Promise<void>;
};
type SessionState = { isPending: boolean; user: User | null };

const ServerContext = createContext<ServerState | null>(null);
const SessionContext = createContext<SessionState>({
  isPending: false,
  user: null,
});

export function ServerProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [serverUrl, setServerUrlState] = useState<string | null>(null);
  const [isEditingServer, setIsEditingServer] = useState(false);
  const authClient = serverUrl ? createAreaAuthClient(serverUrl) : null;

  useEffect(() => {
    readServerUrl()
      .catch(() => null)
      .then((url) => {
        setServerUrlState(url);
        setIsLoading(false);
      });
  }, []);

  const setServerUrl = async (url: string) => {
    await saveServerUrl(url);
    setServerUrlState(url);
    setIsEditingServer(false);
  };

  return (
    <ServerContext
      value={{
        isLoading,
        serverUrl,
        authClient,
        isEditingServer,
        editServer: () => setIsEditingServer(true),
        setServerUrl,
      }}
    >
      {authClient ? (
        <ClientSession key={serverUrl} authClient={authClient}>
          {children}
        </ClientSession>
      ) : (
        children
      )}
    </ServerContext>
  );
}

function ClientSession({
  authClient,
  children,
}: {
  authClient: AuthClient;
  children: ReactNode;
}) {
  const { data, isPending } = authClient.useSession();
  return (
    <SessionContext value={{ isPending, user: data?.user ?? null }}>
      {children}
    </SessionContext>
  );
}

export function useServer(): ServerState {
  const state = use(ServerContext);
  if (!state) {
    throw new Error('useServer must be used inside <ServerProvider>');
  }
  return state;
}

export function useSession(): SessionState {
  return use(SessionContext);
}
