import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useGame } from "@/lib/games";
import { confirmRemoveMessage } from "@/components/moderator-controls";
import { useModeratorAction } from "@/lib/moderation";
import { Avatar } from "@/components/avatar";
import { Text, TextInput } from "@/components/text";
import { FormError, text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { api, ApiError } from "@/lib/api";
import { formatDay, formatTime, playerName } from "@/lib/format";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";

/**
 * A GAME'S THREAD, for the practical details: which entrance, who brings what.
 *
 * Read through Supabase, where the policy lets only the game's players see it,
 * and kept live with Realtime, as on the website. Posting goes through
 * /api/mobile, under the website's message limit; the policy refuses a
 * message from somebody not in the game or after the thread has closed, a day
 * after the game.
 */
type Message = {
  id: string;
  body: string;
  is_system: boolean;
  created_at: string;
  removed_at: string | null;
  sender_id: string | null;
  sender: { first_name: string | null; last_name: string | null; tint: number } | null;
};

const threadClosed = (g: { starts_at: string; minutes: number }) =>
  Date.now() > new Date(g.starts_at).getTime() + g.minutes * 60_000 + 24 * 3_600_000;

export default function Thread() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useSession();
  const client = useQueryClient();
  const list = useRef<FlatList<Message>>(null);
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  // A day after the game ends the database refuses new messages (as on the
  // website), so the box goes when writing would fail.
  const game = useGame(id).data;
  const closed = !!game && threadClosed(game);
  // A moderator reading a reported game's thread is not in it, and cannot write (M2).
  const reading = !!game && !!profile?.is_moderator && !game.players.some((p) => p.player_id === profile.id);
  const removal = useModeratorAction();

  const messages = useQuery({
    queryKey: ["thread", id],
    // A safety net for a dropped live connection on campus Wi-Fi.
    refetchInterval: 20_000,
    queryFn: async (): Promise<Message[]> => {
      const { data, error } = await supabase
        .from("messages")
        .select("id, body, is_system, created_at, removed_at, sender_id, sender:profiles ( first_name, last_name, tint )")
        .eq("game_id", id)
        .order("created_at", { ascending: true })
        .limit(300);
      if (error) throw new Error("We could not load the thread.");
      return (data ?? []) as Message[];
    },
  });

  // New messages from anybody, live. The payload has no sender name, so the
  // thread is read again, which also fills in the name.
  //
  // Realtime decides what a subscriber may receive with the same policy as a
  // read, so it must hold the member's token before subscribing; without it
  // the channel connects as an anonymous visitor and receives nothing.
  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let stopped = false;
    void (async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (stopped) return;
      await supabase.realtime.setAuth(session?.access_token ?? null);
      channel = supabase
        .channel(`game-thread:${id}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `game_id=eq.${id}` }, () =>
          client.invalidateQueries({ queryKey: ["thread", id] }),
        )
        .subscribe((status) => {
          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") console.warn("[thread] realtime", status);
        });
    })();
    return () => {
      stopped = true;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [id, client]);

  async function send() {
    const text = body.trim();
    if (!text) return;
    setError(null);
    setSending(true);
    try {
      await api("POST", `/games/${id}/messages`, { body: text });
      setBody("");
      await client.invalidateQueries({ queryKey: ["thread", id] });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "We could not reach Deuce. Check your connection.");
    } finally {
      setSending(false);
    }
  }

  return (
    <SafeAreaView style={styles.page} edges={["bottom"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={100}>
        <FlatList
          ref={list}
          data={messages.data ?? []}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
          ListHeaderComponent={
            // Who else reads this, said at the top as the privacy page promises (00047).
            game?.organiser ? (
              <Text style={[text.small, styles.notice]}>
                The organiser of this event, {game.organiser.name}, can read this chat. Otherwise only the players in
                this game can.
              </Text>
            ) : undefined
          }
          renderItem={({ item }) => (
            <Bubble
              message={item}
              mine={item.sender_id === profile?.id}
              onRemove={
                profile?.is_moderator && !item.is_system && !item.removed_at
                  ? () =>
                      confirmRemoveMessage((reason) =>
                        removal.mutate(
                          { method: "DELETE", path: `/messages/${item.id}`, body: { reason } },
                          { onError: (e) => setError(e instanceof ApiError ? e.message : "We could not remove that message.") },
                        ),
                      )
                  : undefined
              }
            />
          )}
          ListEmptyComponent={
            messages.isPending ? (
              <ActivityIndicator style={{ marginTop: 40 }} color={colors.inkFaint} />
            ) : (
              <Text style={[text.body, styles.empty]}>
                {messages.isError
                  ? messages.error.message
                  : "Nothing here yet. Whoever says hello first makes it much easier for everybody else."}
              </Text>
            )
          }
        />
        <View style={styles.composer}>
          <FormError message={error} />
          {reading ? (
            <Text style={[text.small, styles.closed]}>
              You are reading this as a moderator. Hold a message to remove it.
            </Text>
          ) : closed ? (
            <Text style={[text.small, styles.closed]}>
              This thread closed a day after the game. It stays readable, and it cannot be added to.
            </Text>
          ) : (
          <View style={styles.row}>
            <TextInput
              accessibilityLabel="Message the game"
              value={body}
              onChangeText={setBody}
              placeholder="Message the game…"
              placeholderTextColor={colors.inkFaint}
              multiline
              maxLength={1000}
              style={styles.input}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send"
              onPress={send}
              disabled={sending || !body.trim()}
              style={[styles.send, (sending || !body.trim()) && { opacity: 0.5 }]}
            >
              <Text style={styles.sendText}>Send</Text>
            </Pressable>
          </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Bubble({ message, mine, onRemove }: { message: Message; mine: boolean; onRemove?: () => void }) {
  const when = `${formatDay(message.created_at)} ${formatTime(message.created_at)}`;
  if (message.is_system) {
    return <Text style={styles.system}>{message.body}</Text>;
  }
  return (
    <View style={[styles.bubbleWrap, mine && { alignItems: "flex-end" }]}>
      {!mine ? (
        <View style={styles.from}>
          {message.sender ? <Avatar person={message.sender} size={26} /> : null}
          <Text style={styles.name}>{message.sender ? playerName(message.sender) : "A player"}</Text>
        </View>
      ) : null}
      <Pressable
        onLongPress={onRemove}
        disabled={!onRemove}
        accessibilityHint={onRemove ? "Hold to remove this message, as a moderator" : undefined}
        style={[styles.bubble, mine ? styles.mine : styles.theirs]}
      >
        <Text style={[styles.body, message.removed_at ? styles.removed : null]}>
          {message.removed_at ? "Removed by a moderator." : message.body}
        </Text>
      </Pressable>
      <Text style={styles.when}>{when}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { textAlign: "center", marginBottom: 12, paddingHorizontal: 12 },
  page: { flex: 1, backgroundColor: colors.paper },
  list: { padding: 16, gap: 12, flexGrow: 1 },
  empty: { textAlign: "center", marginTop: 40, paddingHorizontal: 24 },
  system: { textAlign: "center", fontSize: 13, color: colors.inkFaint, marginVertical: 4 },
  bubbleWrap: { alignItems: "flex-start", gap: 3 },
  from: { flexDirection: "row", alignItems: "center", gap: 6 },
  name: { fontSize: 13, fontWeight: "600", color: colors.inkSoft, marginLeft: 4 },
  bubble: { maxWidth: "82%", borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  mine: { backgroundColor: colors.court },
  theirs: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  body: { fontSize: 16, lineHeight: 22, color: colors.ink },
  removed: { fontStyle: "italic", color: colors.inkFaint },
  when: { fontSize: 11, color: colors.inkFaint, marginHorizontal: 4 },
  composer: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, backgroundColor: colors.paper },
  closed: { textAlign: "center", paddingVertical: 8 },
  row: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.edge,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingTop: 11,
    paddingBottom: 11,
    fontSize: 16,
    color: colors.ink,
  },
  send: { height: 44, borderRadius: 22, backgroundColor: colors.court, paddingHorizontal: 18, justifyContent: "center" },
  sendText: { fontSize: 16, fontWeight: "700", color: colors.ink },
});
