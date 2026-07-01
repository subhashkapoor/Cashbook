import { Link, router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Download, Users as UsersIcon } from "lucide-react-native";
import { useCallback, useState } from "react";
import { Linking, Pressable, RefreshControl, View } from "react-native";
import { Badge } from "../../../../components/ui/badge";
import { Card } from "../../../../components/ui/card";
import { Screen } from "../../../../components/ui/screen";
import { Text } from "../../../../components/ui/text";
import { API_BASE_URL, apiFetch } from "../../../../lib/api";
import { cn, formatRupees } from "../../../../lib/utils";
import type { Book, BookSummary, Entry, EntryType } from "../../../../lib/types";

const TYPE_FILTERS: { label: string; value: EntryType | null }[] = [
  { label: "All", value: null },
  { label: "Cash In", value: "CASH_IN" },
  { label: "Cash Out", value: "CASH_OUT" },
];

export default function BookDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [book, setBook] = useState<Book | null>(null);
  const [summary, setSummary] = useState<BookSummary | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [typeFilter, setTypeFilter] = useState<EntryType | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const query = typeFilter ? `?type=${typeFilter}` : "";
    const [b, s, e] = await Promise.all([
      apiFetch<Book>(`/books/${id}`),
      apiFetch<BookSummary>(`/reports/books/${id}/summary`),
      apiFetch<Entry[]>(`/books/${id}/entries${query}`),
    ]);
    setBook(b);
    setSummary(s);
    setEntries(e);
  }, [id, typeFilter]);

  useFocusEffect(
    useCallback(() => {
      load().catch(() => {});
    }, [load])
  );

  async function onRefresh() {
    setRefreshing(true);
    await load().catch(() => {});
    setRefreshing(false);
  }

  if (!book || !summary) {
    return (
      <Screen>
        <Text className="text-muted-foreground mt-10 text-center">Loading...</Text>
      </Screen>
    );
  }

  const grouped = groupByDate(entries);

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <View className="flex-row items-center justify-between mb-1">
        <Text className="text-2xl font-bold">{book.name}</Text>
        <Pressable onPress={() => router.push(`/(app)/books/${id}/members`)}>
          <View className="flex-row items-center gap-1">
            <UsersIcon size={16} color="#0f8a5f" />
            <Text className="text-primary text-sm">{book.memberCount}</Text>
          </View>
        </Pressable>
      </View>
      <Text className="text-muted-foreground mb-4">
        {book.members.map((m) => m.name).join(", ")}
      </Text>

      <Card className="mb-4">
        <View className="flex-row justify-between mb-2">
          <Text className="text-muted-foreground">Net Balance</Text>
          <Text className="text-xl font-bold">{formatRupees(summary.netBalanceRupees)}</Text>
        </View>
        <View className="flex-row justify-between mb-1">
          <Text className="text-muted-foreground">Total In (+)</Text>
          <Text className="text-success font-medium">{formatRupees(summary.totalInRupees)}</Text>
        </View>
        <View className="flex-row justify-between">
          <Text className="text-muted-foreground">Total Out (-)</Text>
          <Text className="text-destructive font-medium">{formatRupees(summary.totalOutRupees)}</Text>
        </View>
        <Pressable
          className="mt-3 flex-row items-center gap-1"
          onPress={() => Linking.openURL(`${API_BASE_URL}/reports/books/${id}/ledger.csv`)}
        >
          <Download size={14} color="#0f8a5f" />
          <Text className="text-primary text-sm font-medium">Export CSV</Text>
        </Pressable>
      </Card>

      <View className="flex-row gap-2 mb-4">
        {TYPE_FILTERS.map((f) => (
          <Pressable key={f.label} onPress={() => setTypeFilter(f.value)}>
            <View className={cn("rounded-full border px-3 py-1.5", typeFilter === f.value ? "bg-primary border-primary" : "border-border")}>
              <Text className={cn("text-xs", typeFilter === f.value && "text-primary-foreground")}>{f.label}</Text>
            </View>
          </Pressable>
        ))}
      </View>

      <Text className="text-sm text-muted-foreground mb-2">Showing {entries.length} entries</Text>

      {grouped.map(([date, dayEntries]) => (
        <View key={date} className="mb-3">
          <Text className="text-xs text-muted-foreground mb-2">{date}</Text>
          <View className="gap-2">
            {dayEntries.map((entry) => (
              <Link key={entry.id} href={`/(app)/books/${id}/entries/${entry.id}`} asChild>
                <Pressable>
                  <Card>
                    <View className="flex-row items-center justify-between">
                      <View className="flex-1">
                        <View className="flex-row items-center gap-2 mb-1">
                          <Badge variant="outline">{entry.paymentMode}</Badge>
                          {entry.category && <Badge variant="secondary">{entry.category.name}</Badge>}
                        </View>
                        {entry.note && <Text className="text-sm">{entry.note}</Text>}
                        <Text className="text-xs text-muted-foreground mt-1">
                          {entry.createdBy.name} · {new Date(entry.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          {entry.attachments.length > 0 ? ` · ${entry.attachments.length} attachment${entry.attachments.length > 1 ? "s" : ""}` : ""}
                        </Text>
                      </View>
                      <Text className={entry.type === "CASH_IN" ? "text-success font-semibold" : "text-destructive font-semibold"}>
                        {entry.type === "CASH_IN" ? "+" : "-"}
                        {formatRupees(entry.amountPaise / 100)}
                      </Text>
                    </View>
                  </Card>
                </Pressable>
              </Link>
            ))}
          </View>
        </View>
      ))}

      {entries.length === 0 && (
        <Text className="text-muted-foreground text-center mt-6">No entries yet.</Text>
      )}

      <View className="h-24" />

      <View className="absolute bottom-0 left-0 right-0 flex-row gap-3 px-4 pb-4 pt-3 bg-background border-t border-border">
        <Pressable className="flex-1" onPress={() => router.push({ pathname: "/(app)/books/[id]/new-entry", params: { id, type: "CASH_IN" } })}>
          <View className="items-center justify-center rounded-md bg-success py-4">
            <Text className="text-success-foreground font-semibold">+ CASH IN</Text>
          </View>
        </Pressable>
        <Pressable className="flex-1" onPress={() => router.push({ pathname: "/(app)/books/[id]/new-entry", params: { id, type: "CASH_OUT" } })}>
          <View className="items-center justify-center rounded-md bg-destructive py-4">
            <Text className="text-destructive-foreground font-semibold">- CASH OUT</Text>
          </View>
        </Pressable>
      </View>
    </Screen>
  );
}

function groupByDate(entries: Entry[]): [string, Entry[]][] {
  const map = new Map<string, Entry[]>();
  for (const entry of entries) {
    const date = new Date(entry.createdAt).toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    if (!map.has(date)) map.set(date, []);
    map.get(date)!.push(entry);
  }
  return Array.from(map.entries());
}
