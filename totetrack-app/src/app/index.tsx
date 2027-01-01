import { Ionicons } from "@expo/vector-icons";
import { router, Stack } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  ScrollView,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Button,
  EmptyState,
  IconButton,
  tap,
  ToteBadge,
} from "../components/ui";
import { useAuth } from "../lib/auth";
import { useHousehold } from "../lib/household";
import { useSync } from "../lib/sync";
import { FREE_TOTE_LIMIT, usePro } from "../lib/pro";
import { itemCount, timeAgo, useTotes } from "../lib/store";
import { SwipeRow } from "../components/SwipeRow";
import { radius, useTheme } from "../lib/theme";
import { Tote } from "../lib/types";
import { placeOf, reminderCount, reminders } from "../lib/extras";
import { shareInventoryReport } from "../lib/report";
import { maybeAskForReview } from "../lib/review";

type Row = { tote: Tote; matches: string[]; header?: string };

export default function Home() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const store = useTotes();
  const { totes, ready } = store;
  const [query, setQuery] = useState("");
  const [byPlace, setByPlace] = useState(false);
  const [reporting, setReporting] = useState(false);
  const { session } = useAuth();
  const pro = usePro();
  const sync = useSync();
  const household = useHousehold();
  const [refreshing, setRefreshing] = useState(false);
  // Pull down to fetch the latest totes now (handy in a shared household), instead of waiting for the next sync.
  const pullToRefresh = async () => {
    setRefreshing(true);
    try {
      await household.refresh().catch(() => {});
      await sync.finishSync();
    } finally {
      setRefreshing(false);
    }
  };
  const attention = useMemo(() => reminderCount(reminders(totes.filter((x) => !pro.isLocked(x.id)))), [totes, pro]);

  const report = async () => {
    setReporting(true);
    try {
      await shareInventoryReport(totes.filter((x) => !pro.isLocked(x.id)));
    } catch (e) {
      Alert.alert("Couldn't make the report", e instanceof Error ? e.message : String(e));
    } finally {
      setReporting(false);
    }
  };

  const rows = useMemo<Row[]>(() => {
    const sorted = [...totes].sort((a, b) => b.updatedAt - a.updatedAt);
    if (byPlace) {
      const place = (x: Tote) => placeOf(x.location) || "No place set";
      sorted.sort(
        (a, b) =>
          Number(!a.location.trim()) - Number(!b.location.trim()) ||
          place(a).localeCompare(place(b), undefined, { sensitivity: "base" }) ||
          a.name.localeCompare(b.name),
      );
    }
    const q = query.trim().toLowerCase();
    const words = q.split(/\s+/);
    const filtered: Row[] = !q
      ? sorted.map((tote) => ({ tote, matches: [] }))
      : sorted
      .map((tote) => {
        // A locked tote (Pro ended, past the free totes) is found by its name only; its contents wait for Pro.
        const locked = pro.isLocked(tote.id);
        const context = (locked ? tote.name : [tote.name, tote.location, tote.notes].join(" ")).toLowerCase();
        const missing = words.filter((word) => !context.includes(word));
        const matches = (locked ? [] : tote.items)
          .filter((item) => {
            const name = item.name.toLowerCase();
            return name.includes(q) || (missing.length > 0 && missing.every((word) => name.includes(word)));
          })
          .map((item) => item.name);
        const hit = matches.length > 0 || missing.length === 0;
        return hit ? { tote, matches } : null;
      })
      .filter((r): r is Row => r !== null);
    if (!byPlace) return filtered;
    let last = "";
    return filtered.map((r) => {
      const p = placeOf(r.tote.location) || "No place set";
      const header = p.toLowerCase() !== last ? p : undefined;
      last = p.toLowerCase();
      return { ...r, header };
    });
  }, [totes, query, byPlace, pro]);

  // A search that found an item is a happy moment: ask for a rating once the person has stopped typing.
  const found = query.trim().length > 1 && rows.some((r) => r.matches.length > 0);
  useEffect(() => {
    if (!found) return;
    const t = setTimeout(maybeAskForReview, 2500);
    return () => clearTimeout(t);
  }, [found]);

  const totalItems = totes.reduce((n, x) => n + (pro.isLocked(x.id) ? 0 : itemCount(x)), 0);
  const locations = new Set(totes.map((x) => placeOf(x.location).toLowerCase()).filter(Boolean))
    .size;

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen
        options={{
          headerLeft: () => (
            <IconButton
              icon={session ? "person-circle" : "person-circle-outline"}
              label="Account and backup"
              onPress={() => router.push("/account")}
            />
          ),
          headerRight: () =>
            totes.length > 0 ? (
              <IconButton
                icon="print-outline"
                label="Print labels"
                onPress={() => router.push("/print")}
              />
            ) : null,
        }}
      />
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        refreshControl={
          session ? (
            <RefreshControl refreshing={refreshing} onRefresh={pullToRefresh} tintColor={t.textMuted} />
          ) : undefined
        }
        data={rows}
        keyExtractor={(r) => r.tote.id}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: 140 + insets.bottom,
        }}
        ListHeaderComponent={
          <View>
            <Text style={[styles.pageTitle, { color: t.text }]}>My Totes</Text>
            {sync.status === "needKey" || (sync.lock && !sync.lock.saved && household.role !== "member") ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/account")}
                style={[styles.proHint, { backgroundColor: t.primarySoft }]}
              >
                <Ionicons name="key" size={16} color={t.primary} />
                <Text style={{ color: t.text, flex: 1, fontSize: 14 }}>
                  {sync.status === "needKey"
                    ? "Your backed-up totes are locked. Enter your tote key to open them here."
                    : "Your backed-up totes are now locked so only your phones can read them. Save your tote key in case you lose your phone."}
                </Text>
                <Text style={{ color: t.primary, fontWeight: "700", fontSize: 14 }}>
                  {sync.status === "needKey" ? "Unlock" : "Save key"}
                </Text>
              </Pressable>
            ) : null}
            {totes.length > 0 ? (
              <View>
                <View style={styles.stats}>
                  <Stat label="Totes" value={totes.length} icon="cube" />
                  <Stat label="Items" value={totalItems} icon="list" />
                  <Stat label="Places" value={locations} icon="location" />
                </View>
                {pro.lockOn ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push(pro.canPick ? "/keep" : "/pro")}
                    style={[styles.proHint, { backgroundColor: t.primarySoft }]}
                  >
                    <Ionicons name="lock-closed" size={16} color={t.primary} />
                    <Text style={{ color: t.text, flex: 1, fontSize: 14 }}>
                      {pro.canPick
                        ? `Pro has ended. Choose the ${FREE_TOTE_LIMIT} totes that stay open.`
                        : `Pro has ended. ${FREE_TOTE_LIMIT} totes stay open; resubscribe to see what's inside the rest.`}
                    </Text>
                    <Text style={{ color: t.primary, fontWeight: "700", fontSize: 14 }}>
                      {pro.canPick ? "Choose" : "Get Pro"}
                    </Text>
                  </Pressable>
                ) : pro.freeLeft !== null && pro.freeLeft <= 3 ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push("/pro")}
                    style={[styles.proHint, { backgroundColor: t.primarySoft }]}
                  >
                    <Ionicons name="star" size={16} color={t.primary} />
                    <Text style={{ color: t.text, flex: 1, fontSize: 14 }}>
                      {pro.freeLeft === 0
                        ? "You've used all your free totes"
                        : `${pro.freeLeft} free tote${pro.freeLeft === 1 ? "" : "s"} left`}
                    </Text>
                    <Text style={{ color: t.primary, fontWeight: "700", fontSize: 14 }}>
                      Get Pro
                    </Text>
                  </Pressable>
                ) : null}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.tools}
                >
                  <Tool
                    icon="notifications"
                    label="Reminders"
                    badge={attention}
                    onPress={() => router.push("/reminders")}
                  />
                  <Tool
                    icon="bag-check"
                    label="Packing lists"
                    onPress={() => router.push("/lists")}
                  />
                  <Tool
                    icon="car"
                    label="Moving"
                    onPress={() => router.push("/moving")}
                  />
                  <Tool
                    icon="document-text"
                    label={reporting ? "Making…" : "Inventory PDF"}
                    onPress={() => !reporting && report()}
                  />
                </ScrollView>
                <View
                  style={[
                    styles.search,
                    { backgroundColor: t.card, borderColor: t.border },
                  ]}
                >
                  <Ionicons name="search" size={18} color={t.textMuted} />
                  <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search items, totes, rooms or notes"
                    accessibilityLabel="Search items, totes, rooms or notes"
                    placeholderTextColor={t.textMuted}
                    style={[styles.searchInput, { color: t.text }]}
                    clearButtonMode="while-editing"
                    returnKeyType="search"
                    autoCorrect={false}
                  />
                  <Pressable
                    accessibilityLabel={byPlace ? "Sort by recent" : "Group by place"}
                    hitSlop={8}
                    onPress={() => {
                      tap();
                      setByPlace((v) => !v);
                    }}
                    style={[
                      styles.groupBtn,
                      { backgroundColor: byPlace ? t.primary : t.cardAlt },
                    ]}
                  >
                    <Ionicons
                      name="location"
                      size={14}
                      color={byPlace ? t.onPrimary : t.textMuted}
                    />
                    <Text
                      style={{
                        color: byPlace ? t.onPrimary : t.textMuted,
                        fontWeight: "600",
                        fontSize: 13,
                      }}
                    >
                      By place
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
          </View>
        }
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        renderItem={({ item }) => (
          <View>
            {item.header ? (
              <View style={styles.placeHeader}>
                <Ionicons name="location" size={15} color={t.primary} />
                <Text style={[styles.placeText, { color: t.text }]}>
                  {item.header}
                </Text>
              </View>
            ) : null}
            <SwipeRow
              color={t.danger}
              background={t.bg}
              label="Delete"
              onDelete={() => store.deleteTote(item.tote.id)}
              confirm={() =>
                new Promise<boolean>((done) =>
                  Alert.alert(
                    `Delete ${item.tote.name || "this tote"}?`,
                    "Its item list will be deleted. The printed label can be reused for a new tote.",
                    [
                      { text: "Cancel", style: "cancel", onPress: () => done(false) },
                      { text: "Delete", style: "destructive", onPress: () => done(true) },
                    ],
                    { cancelable: true, onDismiss: () => done(false) },
                  ),
                )
              }
            >
              <ToteRow row={item} query={query} locked={pro.isLocked(item.tote.id)} />
            </SwipeRow>
          </View>
        )}
        ListEmptyComponent={
          !ready ? undefined : totes.length === 0 ? (
            <EmptyState
              icon="qr-code"
              title="Organize your totes"
              body="Create a tote, print its QR label, and stick it on. Scan it anytime to see or update what's inside."
              action={
                <Button
                  title="Print blank labels first"
                  icon="print-outline"
                  variant="secondary"
                  onPress={() => router.push("/print")}
                />
              }
            />
          ) : (
            <EmptyState
              icon="search"
              title="Nothing found"
              body={`No tote has “${query.trim()}” in it.`}
            />
          )
        }
      />

      <View
        style={[
          styles.fabBar,
          { paddingBottom: insets.bottom + 12, backgroundColor: t.bg + "F2" },
        ]}
      >
        <Button
          title="Scan"
          icon="scan"
          onPress={() => router.push("/scan")}
          style={{ flex: 1.3 }}
        />
        <Button
          title="New tote"
          icon="add"
          variant="secondary"
          onPress={() => router.push("/tote/edit")}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

function Stat({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: "cube" | "list" | "location";
}) {
  const t = useTheme();
  return (
    <View style={[styles.stat, { backgroundColor: t.card }]}>
      <Ionicons name={icon} size={16} color={t.primary} />
      <Text style={[styles.statValue, { color: t.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: t.textMuted }]}>{label}</Text>
    </View>
  );
}

function Tool({
  icon,
  label,
  badge,
  onPress,
}: {
  icon: "notifications" | "bag-check" | "car" | "document-text";
  label: string;
  badge?: number;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.tool,
        { backgroundColor: t.card, opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <Ionicons name={icon} size={17} color={t.primary} />
      <Text style={{ color: t.text, fontWeight: "600", fontSize: 14 }}>
        {label}
      </Text>
      {badge ? (
        <View style={[styles.badge, { backgroundColor: t.danger }]}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

function ToteRow({ row, query, locked }: { row: Row; query: string; locked: boolean }) {
  const t = useTheme();
  const { tote, matches } = row;
  const count = locked ? 0 : itemCount(tote);
  const preview = locked ? "Locked · resubscribe to see what's inside" : tote.items
    .slice(0, 3)
    .map((i) => i.name)
    .join(" · ");
  return (
    <Pressable
      onPress={() => {
        tap();
        router.push(`/tote/${tote.id}`);
      }}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: t.card, opacity: pressed ? 0.85 : 1 },
      ]}
    >
      <View style={[styles.rowStripe, { backgroundColor: tote.color }]} />
      <ToteBadge color={tote.color} icon={tote.icon} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[styles.rowTitle, { color: t.text }]} numberOfLines={1}>
          {tote.name || "Untitled tote"}
        </Text>
        {tote.location && !locked ? (
          <View style={styles.rowMeta}>
            <Ionicons name="location-outline" size={13} color={t.textMuted} />
            <Text
              style={[styles.rowSub, { color: t.textMuted }]}
              numberOfLines={1}
            >
              {tote.location}
            </Text>
          </View>
        ) : null}
        {query.trim() && matches.length ? (
          <View style={{ gap: 6 }}>
            <Text
              style={[styles.rowSub, { color: t.primary, fontWeight: "600" }]}
              numberOfLines={2}
            >
              Has: {matches.join(", ")}
            </Text>
            <Pressable
              hitSlop={6}
              onPress={() => {
                tap();
                router.push(
                  `/scan?find=${tote.id}&item=${encodeURIComponent(matches[0])}`,
                );
              }}
              style={[styles.findBtn, { backgroundColor: t.primarySoft }]}
            >
              <Ionicons name="scan" size={14} color={t.primary} />
              <Text style={{ color: t.primary, fontWeight: "700", fontSize: 13 }}>
                Find it with the camera
              </Text>
            </Pressable>
          </View>
        ) : preview ? (
          <Text
            style={[styles.rowSub, { color: t.textMuted }]}
            numberOfLines={1}
          >
            {preview}
          </Text>
        ) : null}
      </View>
      <View style={{ alignItems: "flex-end", gap: 6 }}>
        <View style={[styles.pill, { backgroundColor: t.cardAlt }]}>
          {locked ? (
            <Ionicons name="lock-closed" size={13} color={t.textMuted} accessibilityLabel="Locked" />
          ) : (
            <Text style={[styles.pillText, { color: t.text }]}>{count}</Text>
          )}
        </View>
        <Text style={[styles.time, { color: t.textMuted }]}>
          {timeAgo(tote.updatedAt)}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  proHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 12,
  },
  pageTitle: {
    fontSize: 34,
    fontWeight: "800",
    letterSpacing: 0.2,
    marginBottom: 12,
  },
  stats: { flexDirection: "row", gap: 10, marginTop: 4 },
  stat: { flex: 1, borderRadius: radius.md, padding: 12, gap: 2 },
  statValue: { fontSize: 24, fontWeight: "800", marginTop: 4 },
  statLabel: { fontSize: 13, fontWeight: "500" },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    height: 46,
    marginTop: 14,
    marginBottom: 16,
  },
  searchInput: { flex: 1, fontSize: 16 },
  tools: { gap: 8, paddingTop: 12 },
  tool: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: 19,
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: "#fff", fontSize: 12, fontWeight: "800" },
  groupBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    height: 28,
    borderRadius: 14,
  },
  placeHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
    marginBottom: 8,
  },
  placeText: { fontSize: 17, fontWeight: "800" },
  findBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    height: 28,
    borderRadius: 14,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    paddingLeft: 18,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  rowStripe: { position: "absolute", left: 0, top: 0, bottom: 0, width: 5 },
  rowTitle: { fontSize: 17, fontWeight: "700" },
  rowMeta: { flexDirection: "row", alignItems: "center", gap: 3 },
  rowSub: { fontSize: 14 },
  pill: {
    minWidth: 32,
    paddingHorizontal: 9,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  pillText: { fontSize: 14, fontWeight: "700" },
  time: { fontSize: 12 },
  fabBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
});
