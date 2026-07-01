import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Text } from "../../components/ui/text";
import { ApiError } from "../../lib/api";
import { useAuth } from "../../lib/auth-context";

export default function RegisterScreen() {
  const { register } = useAuth();
  const [businessName, setBusinessName] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    setError(null);
    setLoading(true);
    try {
      await register(businessName, name, email, password);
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
        <Text className="text-2xl font-bold mb-4">Create your business</Text>

        <Input placeholder="Business name" value={businessName} onChangeText={setBusinessName} />
        <Input placeholder="Your full name" value={name} onChangeText={setName} />
        <Input
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <Input placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry />

        {error && <Text className="text-destructive text-sm">{error}</Text>}

        <Button onPress={onSubmit} loading={loading} className="mt-2">
          Create account
        </Button>
      </View>
    </KeyboardAvoidingView>
  );
}
