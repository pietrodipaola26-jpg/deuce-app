import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

/**
 * Tabs stay mounted, so a screen reads again each time the member comes back to
 * it, as opening the website's page would. Returns the pull to refresh props;
 * the spinner shows only for a pull, never for the quiet read on focus.
 * `refetch` must be stable (a React Query refetch, or wrapped in useCallback).
 */
export function useScreenRefresh(refetch: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);
  const first = useRef(true);

  useFocusEffect(
    useCallback(() => {
      // The first focus is the first read, which the query makes itself.
      if (first.current) {
        first.current = false;
        return;
      }
      void refetch();
    }, [refetch]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void refetch().finally(() => setRefreshing(false));
  }, [refetch]);

  return { refreshing, onRefresh };
}
