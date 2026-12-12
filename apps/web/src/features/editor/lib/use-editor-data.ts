import { useEffect, useState } from 'react';
import type { AuthError } from '@/features/auth/lib/auth-errors';
import { useSignedInCall } from '@/features/auth/lib/use-signed-in-call';
import {
  type CatalogServiceDto,
  catalogList,
  libraryGet,
  type WorkflowDto,
} from '@/lib/api-client';

const UNKNOWN_WORKFLOW_STATUSES: readonly number[] = [400, 404];

type EditorData =
  | { state: 'loading' }
  | { state: 'failed'; error: AuthError }
  | { state: 'missing' }
  | {
      state: 'ready';
      services: CatalogServiceDto[];
      workflow: WorkflowDto | null;
    };

export function useEditorData(workflowId: string | null): EditorData {
  const call = useSignedInCall();
  const [data, setData] = useState<EditorData>({ state: 'loading' });

  useEffect(() => {
    let isCurrent = true;

    async function load(): Promise<EditorData> {
      const [catalogue, saved] = await Promise.all([
        call(catalogList),
        workflowId
          ? call((options) =>
              libraryGet(encodeURIComponent(workflowId), options),
            )
          : { data: null },
      ]);
      if ('signedOut' in catalogue || 'signedOut' in saved) {
        return { state: 'loading' };
      }
      if ('error' in saved) {
        return UNKNOWN_WORKFLOW_STATUSES.includes(saved.status ?? 0)
          ? { state: 'missing' }
          : { state: 'failed', error: saved.error };
      }
      if ('error' in catalogue) {
        return { state: 'failed', error: catalogue.error };
      }
      return {
        state: 'ready',
        services: catalogue.data.services,
        workflow: saved.data,
      };
    }

    load().then((loaded) => {
      if (isCurrent) setData(loaded);
    });
    return () => {
      isCurrent = false;
    };
  }, [call, workflowId]);

  return data;
}
