import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { Screen } from "../../../components/ui/screen";
import { Text } from "../../../components/ui/text";
import { ApiError, apiFetch } from "../../../lib/api";
import { cn } from "../../../lib/utils";

type ContactMethod = "email" | "phone";

export default function InviteTeamMemberScreen() {
  const [name, setName] = useState("");
  const [contactMethod, setContactMethod] = useState<ContactMethod>("email");
  const [contact, setContact] = useState("");
  const [role, setRole] = useState<"ADMIN" | "EMPLOYEE">("EMPLOYEE");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    setError(null);
    setLoading(true);
    try {
      await apiFetch("/team/invite", {
        method: "POST",
        body: JSON.stringify({
          name,
          role,
          [contactMethod]: contact,
        }),
      });
      router.back();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <Text className="text-2xl font-bold mb-1">Add team member</Text>
      <Text className="text-muted-foreground mb-6">They'll show up under Pending Invitations until they join.</Text>

      <View className="gap-4">
        <Input placeholder="Full name" value={name} onChangeText={setName} />

        <View className="flex-row rounded-md border border-border overflow-hidden">
          <Pressable className="flex-1" onPress={() => setContactMethod("email")}>
            <View className={cn("items-center py-2", contactMethod === "email" && "bg-primary")}>
              <Text className={contactMethod === "email" ? "text-primary-foreground" : "text-muted-foreground"}>
                Email
              </Text>
            </View>
          </Pressable>
          <Pressable className="flex-1" onPress={() => setContactMethod("phone")}>
            <View className={cn("items-center py-2", contactMethod === "phone" && "bg-primary")}>
              <Text className={contactMethod === "phone" ? "text-primary-foreground" : "text-muted-foreground"}>
                Phone
              </Text>
            </View>
          </Pressable>
        </View>

        <Input
          placeholder={contactMethod === "email" ? "email@company.com" : "+91 98765 43210"}
          value={contact}
          onChangeText={setContact}
          autoCapitalize="none"
          keyboardType={contactMethod === "email" ? "email-address" : "phone-pad"}
        />

        <View>
          <Text className="text-sm text-muted-foreground mb-2">Role</Text>
          <View className="flex-row gap-2">
            {(["EMPLOYEE", "ADMIN"] as const).map((r) => (
              <Pressable key={r} onPress={() => setRole(r)}>
                <View className={cn("rounded-full border px-3 py-2", role === r ? "bg-primary border-primary" : "border-border")}>
                  <Text className={cn("text-xs", role === r && "text-primary-foreground")}>{r === "ADMIN" ? "Admin" : "Employee"}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        </View>

        {error && <Text className="text-destructive text-sm">{error}</Text>}

        <Button onPress={onSubmit} loading={loading} disabled={!name.trim() || !contact.trim()}>
          Send invitation
        </Button>
      </View>
    </Screen>
  );
}
