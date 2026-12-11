'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Datele sunt considerate imediat „vechi”: la fiecare intrare pe o pagină
            // (montarea componentei) se reface cererea la back-end, afișând între timp
            // datele din cache, ca să vedem mereu ultimele actualizări fără refresh.
            staleTime: 0,
            refetchOnMount: 'always',
            retry: 1,
          },
        },
      })
  );

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
