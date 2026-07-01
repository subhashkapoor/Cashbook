import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { X } from "lucide-react-native";
import { useCallback, useState } from "react";
import { Pressable, View } from "react-native";
import { Badge } from "../../../../components/ui/badge";
import { Card } from "../../../../components/ui/card";
import { Screen } from "../../../../components/ui/screen";
import { Text } from "../../../../components/ui/text";
import { apiFetch } from "../../../../lib/api";
import type { Book, TeamMember } from "../../../../lib/types";

export default function BookMembersScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [book, setBook] = useState<Book | null>(null);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [b, t] = await Promise.all([apiFetch<Book>(`/books/${id}`), apiFetch<TeamMember[]>("/team")]);
    setBook(b);
    setTeam(t.filter((m) => !m.isPending));
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load().catch(() => {});
    }, [load])
  );

  async function addMember(userId: string) {
    setBusyId(userId);
    try {
      await apiFetch(`/books/${id}/members`, { method: "POST", body: JSON.stringify({ userId }) });
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function removeMember(userId: string) {
    setBusyId(userId);
    try {
      await apiFetch(`/books/${id}/members/${userId}`, { method: "DELETE" });
      await load();
    } finally {
      setBusyId(null);
    }
  }

  if (!book) {
    return (
      <Screen>
        <Text className="text-muted-foreground mt-10 text-center">Loading...</Text>
      </Screen>
    );
  }

  const memberIds = new Set(book.members.map((m) => m.id));
  const nonMembers = team.filter((t) => !memberIds.has(t.id));

  return (
    <Screen>
      <Text className="text-2xl font-bold mb-1">{book.name}</Text>
      <Text className="text-muted-foreground mb-4">Members</Text>

      <View className="gap-2 mb-6">
        {book.members.map((m) => (
          <Card key={m.id}>
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="font-medium">{m.name}</Text>
                <Badge variant={m.role === "ADMIN" ? "default" : "secondary"} className="mt-1">
                  {m.role}
                </Badge>
              </View>
              <Pressable onPress={() => removeMember(m.id)} disabled={busyId === m.id}>
                <X size={18} color="#ef4444" />
              </Pressable>
            </View>
          </Card>
        ))}
      </View>

      {nonMembers.length > 0 && (
        <>
          <Text className="text-sm text-muted-foreground mb-2">Add from your team</Text>
          <View className="gap-2">
            {nonMembers.map((m) => (
              <Pressable key={m.id} onPress={() => addMember(m.id)} disabled={busyId === m.id}>
                <Card>
                  <View className="flex-row items-center justify-between">
                    <Text>{m.name}</Text>
                    <Text className="text-primary text-sm font-medium">Add</Text>
                  </View>
                </Card>
              </Pressable>
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}
