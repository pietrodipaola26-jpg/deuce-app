import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";

export type BlockedMember = {
  player_id: string;
  first_name: string | null;
  last_name: string | null;
  blocked_at: string;
};

/** The members you blocked (00053), through /api/mobile/blocks. */
export function useBlocks() {
  return useQuery({
    queryKey: ["blocks"],
    queryFn: async () => (await api<{ blocked: BlockedMember[] }>("GET", "/blocks")).blocked,
  });
}

/**
 * Block or unblock. A block changes what the feed, games, profiles and threads
 * show, so everything is read again afterwards.
 */
export function useSetBlock() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ playerId, blocked }: { playerId: string; blocked: boolean }) =>
      api(blocked ? "POST" : "DELETE", "/blocks", { playerId }),
    onSuccess: () => client.invalidateQueries(),
  });
}
