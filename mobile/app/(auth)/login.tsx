import { Link, router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Text } from "../../components/ui/text";
import { ApiError } from "../../lib/api";
import { useAuth } from "../../lib/auth-context";

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState("subhash@sevenfold.test");
  const [password, setPassword] = useState("password123");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      router.replace("/(app)");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className="flex-1 bg-background"
    >
      <View className="flex-1 justify-center px-6 gap-4">
        <View className="mb-6">
          <Text className="text-3xl font-bold text-primary">CashBook</Text>
          <Text className="text-muted-foreground mt-1">Digital cashbook for your team</Text>
        </View>

        <View className="gap-1">
          <Text className="text-sm text-muted-foreground">Email</Text>
          <Input
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="you@company.com"
          />
        </View>

        <View className="gap-1">
          <Text className="text-sm text-muted-foreground">Password</Text>
          <Input value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••••" />
        </View>

        {error && <Text className="text-destructive text-sm">{error}</Text>}

        <Button onPress={onSubmit} loading={loading} className="mt-2">
          Sign in
        </Button>

        <View className="flex-row justify-center gap-1 mt-4">
          <Text className="text-muted-foreground">New business?</Text>
          <Link href="/(auth)/register" className="text-primary font-medium">
            Register
          </Link>
        </View>

        <View className="mt-8 rounded-md bg-secondary p-3">
          <Text className="text-xs text-muted-foreground">
            Demo admin: subhash@sevenfold.test / password123{"\n"}Demo employee: ravi@sevenfold.test / password123
          </Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
