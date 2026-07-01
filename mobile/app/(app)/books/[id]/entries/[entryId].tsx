import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Image, Pressable, Share, View } from "react-native";
import { Badge } from "../../../../../components/ui/badge";
import { Card } from "../../../../../components/ui/card";
import { Screen } from "../../../../../components/ui/screen";
import { Text } from "../../../../../components/ui/text";
import { API_BASE_URL, apiFetch } from "../../../../../lib/api";
import { formatRupees } from "../../../../../lib/utils";
import type { Entry } from "../../../../../lib/types";

export default function EntryDetailScreen() {
  const { entryId } = useLocalSearchParams<{ id: string; entryId: string }>();
  const [entry, setEntry] = useState<Entry | null>(null);

  const load = useCallback(async () => {
    const data = await apiFetch<Entry>(`/entries/${entryId}`);
    setEntry(data);
  }, [entryId]);

  useFocusEffect(
    useCallback(() => {
      load().catch(() => {});
    }, [load])
  );

  if (!entry) {
    return (
      <Screen>
        <Text className="text-muted-foreground mt-10 text-center">Loading...</Text>
      </Screen>
    );
  }

  async function onShare() {
    if (!entry) return;
    const sign = entry.type === "CASH_IN" ? "+" : "-";
    await Share.share({
      message: `${entry.type === "CASH_IN" ? "Cash In" : "Cash Out"}: ${sign}${formatRupees(
        entry.amountPaise / 100
      )}${entry.note ? `\n${entry.note}` : ""}\nvia CashBook`,
    });
  }

  return (
    <Screen>
      <Card className={entry.type === "CASH_OUT" ? "border-l-4 border-l-destructive" : "border-l-4 border-l-success"}>
        <View className="flex-row justify-between items-start">
          <Text className="text-muted-foreground">{entry.type === "CASH_IN" ? "Cash In" : "Cash Out"}</Text>
          <Text className="text-sm font-medium">
            {new Date(entry.createdAt).toLocaleString([], { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
          </Text>
        </View>
        <Text className={entry.type === "CASH_IN" ? "text-success text-3xl font-bold mt-1" : "text-destructive text-3xl font-bold mt-1"}>
          {formatRupees(entry.amountPaise / 100)}
        </Text>

        {entry.note && <Text className="mt-3">{entry.note}</Text>}

        <View className="flex-row flex-wrap gap-2 mt-3">
          <Badge variant="outline">{entry.paymentMode}</Badge>
          {entry.category && <Badge variant="secondary">{entry.category.name}</Badge>}
        </View>

        {entry.customFields && Object.keys(entry.customFields).length > 0 && (
          <View className="mt-3 gap-1">
            {Object.entries(entry.customFields).map(([label, value]) => (
              <View key={label} className="flex-row justify-between">
                <Text className="text-muted-foreground text-sm">{label}</Text>
                <Text className="text-sm">{value}</Text>
              </View>
            ))}
          </View>
        )}
      </Card>

      {entry.attachments.length > 0 && (
        <View className="mt-4">
          <Text className="text-sm text-muted-foreground mb-2">Attachments</Text>
          <View className="flex-row flex-wrap gap-2">
            {entry.attachments.map((a) => (
              <Image key={a.id} source={{ uri: `${API_BASE_URL}${a.fileUrl}` }} className="h-20 w-20 rounded-md" />
            ))}
          </View>
        </View>
      )}

      <View className="mt-4">
        <Text className="text-xs text-muted-foreground">Created by {entry.createdBy.name}</Text>
      </View>

      <Pressable onPress={onShare} className="mt-6">
        <View className="items-center justify-center rounded-md bg-success py-4">
          <Text className="text-success-foreground font-semibold">Share Entry</Text>
        </View>
      </Pressable>
    </Screen>
  );
}
