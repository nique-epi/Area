import { useCallback, useEffect, useRef, useState } from 'react';
import type { AuthError } from '@/features/auth/lib/auth-errors';
import { useSignedInCall } from '@/features/auth/lib/use-signed-in-call';
import {
  type CatalogServiceDto,
  catalogList,
  connectionsList,
  type ServiceConnectionStatus,
} from '@/lib/api-client';

export type ServiceEntry = {
  service: CatalogServiceDto;
  status: ServiceConnectionStatus | null;
};

export function useServices() {
  const call = useSignedInCall();
  const [entries, setEntries] = useState<ServiceEntry[] | null>(null);
  const [error, setError] = useState<AuthError | null>(null);

  const lookup = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    lookup.current?.abort();
    const current = new AbortController();
    lookup.current = current;
    setError(null);
    const [catalogue, connections] = await Promise.all([
      call(catalogList),
      call(connectionsList),
    ]);
    if (current.signal.aborted) return;
    if ('error' in catalogue) {
      setError(catalogue.error);
      return;
    }
    if ('error' in connections) {
      setError(connections.error);
      return;
    }
    if ('data' in catalogue && 'data' in connections) {
      const statuses = new Map(
        connections.data.map(({ serviceId, status }) => [serviceId, status]),
      );
      setEntries(
        catalogue.data.services.map((service) => ({
          service,
          status: statuses.get(service.id) ?? null,
        })),
      );
    }
  }, [call]);

  useEffect(() => {
    load();
    return () => lookup.current?.abort();
  }, [load]);

  return { entries, error, retry: load };
}
