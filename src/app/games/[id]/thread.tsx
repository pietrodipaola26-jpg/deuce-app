import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SymbolView } from "expo-symbols";

import { useGame } from "@/lib/games";
import { confirmRemoveMessage } from "@/components/moderator-controls";
import { useModeratorAction } from "@/lib/moderation";
import { Avatar } from "@/components/avatar";
import { RoundButton } from "@/components/flow";
import { gameName } from "@/components/game-card";
import { Text, TextInput } from "@/components/text";
import { FormError, text } from "@/components/ui";
import { colors, lift } from "@/constants/theme";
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

const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" });

const threadClosed = (g: { starts_at: string; minutes: number }) =>
  Date.now() > new Date(g.starts_at).getTime() + g.minutes * 60_000 + 24 * 3_600_000;

export default function Thread() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useSession();
  const insets = useSafeAreaInsets();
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

  const all = messages.data ?? [];
  const back = () => (router.canGoBack() ? router.back() : router.replace({ pathname: "/games/[id]", params: { id } }));

  return (
    <View style={styles.page}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.top, { paddingTop: insets.top + 6 }]}>
        <RoundButton icon="chevron.left" label="Back" onPress={back} />
        {game ? (
          <>
            <View style={styles.clock}>
              <Text style={styles.clockText}>{formatTime(game.starts_at)}</Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.topTitle} numberOfLines={1} accessibilityRole="header">
                {gameName(game)}
              </Text>
              <Text style={text.small} numberOfLines={1}>
                {formatDay(game.starts_at)} · {game.venue.name} · {game.taken} {game.taken === 1 ? "player" : "players"}
              </Text>
            </View>
          </>
        ) : (
          <Text style={[styles.topTitle, { flex: 1 }]} accessibilityRole="header">
            The game thread
          </Text>
        )}
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <FlatList
          ref={list}
          data={all}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
          ListHeaderComponent={
            // Who else reads this, said at the top as the privacy page promises (00047).
            <View style={styles.notice}>
              <SymbolView name="lock.fill" size={13} tintColor={colors.courtText} />
              <Text style={styles.noticeText}>
                {game?.organiser
                  ? `The organiser of this event, ${game.organiser.name}, can read this chat. Otherwise only the players in this game can.`
                  : "Only the players in this game can read this. It closes a day after you play."}
              </Text>
            </View>
          }
          renderItem={({ item, index }) => {
            const prev = all[index - 1];
            const day = dayKey.format(new Date(item.created_at));
            const newDay = !prev || dayKey.format(new Date(prev.created_at)) !== day;
            // A run of messages from one person shows their name and face once.
            const sameSender = !newDay && !!prev && !prev.is_system && prev.sender_id === item.sender_id;
            return (
              <>
                {newDay ? <Text style={styles.day}>{formatDay(item.created_at)}</Text> : null}
                <Bubble
                  message={item}
                  mine={item.sender_id === profile?.id}
                  continued={sameSender}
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
              </>
            );
          }}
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
        <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          <FormError message={error} />
          {reading ? (
            <Text style={[text.small, styles.closed]}>You are reading this as a moderator. Hold a message to remove it.</Text>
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
                style={[styles.send, (sending || !body.trim()) && { opacity: 0.45 }]}
              >
                {sending ? (
                  <ActivityIndicator color={colors.ink} />
                ) : (
                  <SymbolView name="arrow.up" size={20} weight="bold" tintColor={colors.ink} />
                )}
              </Pressable>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

function Bubble({
  message,
  mine,
  continued,
  onRemove,
}: {
  message: Message;
  mine: boolean;
  continued: boolean;
  onRemove?: () => void;
}) {
  if (message.is_system) {
    return (
      <View style={styles.systemWrap}>
        <Text style={styles.system}>{message.body}</Text>
      </View>
    );
  }
  return (
    <View style={[styles.bubbleWrap, mine && { alignItems: "flex-end" }, continued && { marginTop: -6 }]}>
      {!mine && !continued ? (
        <Text style={styles.name}>{message.sender ? playerName(message.sender) : "A player"}</Text>
      ) : null}
      <View style={[styles.line, mine && { justifyContent: "flex-end" }]}>
        {!mine ? (
          <View style={styles.face}>
            {!continued && message.sender ? <Avatar person={message.sender} size={32} /> : null}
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
      </View>
      <Text style={[styles.when, !mine && { marginLeft: 44 }]}>{formatTime(message.created_at)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  top: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: colors.paper,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.rule,
  },
  clock: { backgroundColor: colors.band, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 8 },
  clockText: { fontFamily: "display", fontSize: 16, fontWeight: "800", letterSpacing: -0.5, color: colors.court, fontVariant: ["tabular-nums"] },
  topTitle: { fontFamily: "display", fontSize: 17, fontWeight: "800", letterSpacing: -0.3, color: colors.ink },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    gap: 8,
    backgroundColor: colors.courtWash,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginBottom: 6,
    maxWidth: "100%",
  },
  noticeText: { flexShrink: 1, fontSize: 12, lineHeight: 16, fontWeight: "600", color: colors.courtText },
  list: { padding: 16, gap: 12, flexGrow: 1 },
  empty: { textAlign: "center", marginTop: 40, paddingHorizontal: 24 },
  day: { textAlign: "center", fontSize: 12, fontWeight: "700", color: colors.muted, marginTop: 6 },
  systemWrap: { alignItems: "center" },
  system: {
    textAlign: "center",
    fontSize: 13,
    color: colors.inkSoft,
    backgroundColor: colors.chip,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    overflow: "hidden",
  },
  bubbleWrap: { alignItems: "flex-start", gap: 4 },
  name: { fontSize: 12, fontWeight: "700", color: colors.inkFaint, marginLeft: 44 },
  line: { flexDirection: "row", alignItems: "flex-end", gap: 10, width: "100%" },
  face: { width: 32 },
  bubble: { maxWidth: "78%", paddingHorizontal: 15, paddingVertical: 11 },
  mine: { backgroundColor: colors.court, borderRadius: 20, borderBottomRightRadius: 6 },
  theirs: { backgroundColor: colors.surface, borderRadius: 20, borderBottomLeftRadius: 6, ...lift },
  body: { fontSize: 15, lineHeight: 21, fontWeight: "500", color: colors.ink },
  removed: { fontStyle: "italic", color: colors.inkFaint },
  when: { fontSize: 11, fontWeight: "600", color: colors.muted, marginHorizontal: 4 },
  composer: {
    paddingHorizontal: 14,
    paddingTop: 10,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: colors.ink,
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
  },
  closed: { textAlign: "center", paddingVertical: 8 },
  row: { flexDirection: "row", alignItems: "flex-end", gap: 10 },
  input: {
    flex: 1,
    minHeight: 46,
    maxHeight: 120,
    borderRadius: 23,
    backgroundColor: colors.paper,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 12,
    fontSize: 16,
    color: colors.ink,
  },
  send: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.court, alignItems: "center", justifyContent: "center" },
});
