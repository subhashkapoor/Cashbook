import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { Screen } from "../../../components/ui/screen";
import { Text } from "../../../components/ui/text";
import { ApiError, apiFetch } from "../../../lib/api";
import type { Book } from "../../../lib/types";

export default function NewBookScreen() {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    setError(null);
    setLoading(true);
    try {
      const book = await apiFetch<Book>("/books", { method: "POST", body: JSON.stringify({ name }) });
      router.replace(`/(app)/books/${book.id}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <Text className="text-2xl font-bold mb-1">Add a new book</Text>
      <Text className="text-muted-foreground mb-6">
        A book is a ledger for anything — a trip, a renovation, a client, a department.
      </Text>

      <View className="gap-4">
        <Input placeholder="e.g. Goa Trip, Home Renovation" value={name} onChangeText={setName} autoFocus />

        {error && <Text className="text-destructive text-sm">{error}</Text>}

        <Button onPress={onSubmit} loading={loading} disabled={!name.trim()}>
          Create book
        </Button>
      </View>
    </Screen>
  );
}
