import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, RefreshControl, View } from "react-native";
import { Badge } from "../../components/ui/badge";
import { Card } from "../../components/ui/card";
import { Screen } from "../../components/ui/screen";
import { Text } from "../../components/ui/text";
import { apiFetch } from "../../lib/api";
import { useAuth } from "../../lib/auth-context";
import type { TeamMember } from "../../lib/types";

export default function TeamScreen() {
  const { user } = useAuth();
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [resendingId, setResendingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const data = await apiFetch<TeamMember[]>("/team");
    setTeam(data);
  }, []);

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

  const pending = team.filter((m) => m.isPending);
  const active = team.filter((m) => !m.isPending);
  const isAdmin = user?.role === "PRIMARY_ADMIN" || user?.role === "ADMIN";

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <Text className="text-2xl font-bold mb-4">Business Team</Text>

      {pending.length > 0 && (
        <>
          <Text className="text-sm font-medium text-muted-foreground mb-2">Pending Invitations ({pending.length})</Text>
          <View className="gap-2 mb-6">
            {pending.map((m) => (
              <Card key={m.id}>
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="font-semibold flex-1">{m.name}</Text>
                  <Badge variant="secondary">{m.role === "EMPLOYEE" ? "Employee" : m.role}</Badge>
                </View>
                {m.email && <Text className="text-sm text-muted-foreground mb-2">{m.email}</Text>}
                {m.phone && <Text className="text-sm text-muted-foreground mb-2">{m.phone}</Text>}
                <Pressable
                  onPress={() => m.invitationId && onResend(m.invitationId, setResendingId)}
                  disabled={resendingId === m.invitationId}
                >
                  <Text className="text-primary text-sm font-medium">
                    {resendingId === m.invitationId ? "Resending..." : "Resend Invitation"}
                  </Text>
                </Pressable>
              </Card>
            ))}
          </View>
        </>
      )}

      <Text className="text-sm font-medium text-muted-foreground mb-2">
        Primary Admin / Admin ({active.filter((m) => m.role !== "EMPLOYEE").length})
      </Text>
      <View className="gap-2 mb-2">
        {active
          .filter((m) => m.role !== "EMPLOYEE")
          .map((m) => (
            <Card key={m.id}>
              <View className="flex-row items-center justify-between">
                <Text className="font-semibold">
                  {m.name} {m.id === user?.id ? "(You)" : ""}
                </Text>
                <Badge variant="default">{m.role === "PRIMARY_ADMIN" ? "Primary Admin" : "Admin"}</Badge>
              </View>
            </Card>
          ))}
      </View>

      {active.filter((m) => m.role === "EMPLOYEE").length > 0 && (
        <>
          <Text className="text-sm font-medium text-muted-foreground mb-2 mt-4">Employees</Text>
          <View className="gap-2">
            {active
              .filter((m) => m.role === "EMPLOYEE")
              .map((m) => (
                <Card key={m.id}>
                  <View className="flex-row items-center justify-between mb-1">
                    <Text className="font-semibold">{m.name}</Text>
                    <Badge variant="secondary">Employee</Badge>
                  </View>
                  <Text className="text-xs text-muted-foreground">
                    {m.bookCount} {m.bookCount === 1 ? "book" : "books"}
                  </Text>
                </Card>
              ))}
          </View>
        </>
      )}

      {isAdmin && (
        <Pressable onPress={() => router.push("/(app)/team/invite")} className="mt-6">
          <View className="flex-row items-center justify-center gap-2 rounded-full bg-primary py-4">
            <Text className="text-primary-foreground font-semibold">+ ADD TEAM MEMBER</Text>
          </View>
        </Pressable>
      )}
    </Screen>
  );
}

async function onResend(invitationId: string, setResendingId: (id: string | null) => void) {
  setResendingId(invitationId);
  try {
    await apiFetch(`/team/invitations/${invitationId}/resend`, { method: "POST" });
  } finally {
    setResendingId(null);
  }
}
