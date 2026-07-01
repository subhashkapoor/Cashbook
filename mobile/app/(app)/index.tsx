import { router, useFocusEffect } from "expo-router";
import { Plus, Users as UsersIcon } from "lucide-react-native";
import { useCallback, useState } from "react";
import { Pressable, RefreshControl, View } from "react-native";
import { Card } from "../../components/ui/card";
import { Screen } from "../../components/ui/screen";
import { Text } from "../../components/ui/text";
import { apiFetch } from "../../lib/api";
import { useAuth } from "../../lib/auth-context";
import { formatRupees } from "../../lib/utils";
import type { Book } from "../../lib/types";

export default function BooksScreen() {
  const { user } = useAuth();
  const [books, setBooks] = useState<Book[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const data = await apiFetch<Book[]>("/books");
    setBooks(data);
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

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <View className="flex-row items-center justify-between mb-1">
        <View>
          <Text className="text-2xl font-bold">Your Books</Text>
          <Text className="text-muted-foreground">{user?.name?.split(" ")[0]}'s business</Text>
        </View>
      </View>

      <View className="gap-3 mt-4">
        {books.map((book) => (
          <Pressable key={book.id} onPress={() => router.push(`/(app)/books/${book.id}`)}>
            <Card>
              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <Text className="text-lg font-semibold">{book.name}</Text>
                  <View className="flex-row items-center gap-1 mt-1">
                    <UsersIcon size={14} color="#6b7280" />
                    <Text className="text-xs text-muted-foreground">
                      {book.memberCount} {book.memberCount === 1 ? "member" : "members"} · Updated{" "}
                      {new Date(book.updatedAt).toLocaleDateString()}
                    </Text>
                  </View>
                </View>
                <Text className={book.netBalanceRupees >= 0 ? "text-success font-semibold" : "text-destructive font-semibold"}>
                  {formatRupees(book.netBalanceRupees)}
                </Text>
              </View>
            </Card>
          </Pressable>
        ))}

        {books.length === 0 && (
          <Text className="text-muted-foreground text-center mt-10">
            No books yet. Create one for a trip, a project, or anything you want to track together.
          </Text>
        )}
      </View>

      <Pressable onPress={() => router.push("/(app)/books/new")} className="mt-4">
        <View className="flex-row items-center justify-center gap-2 rounded-full bg-primary py-4">
          <Plus size={18} color="#fff" />
          <Text className="text-primary-foreground font-semibold">Add New Book</Text>
        </View>
      </Pressable>
    </Screen>
  );
}
