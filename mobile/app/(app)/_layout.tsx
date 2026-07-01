import { Redirect, Tabs } from "expo-router";
import { BookOpen, Users } from "lucide-react-native";
import { useAuth } from "../../lib/auth-context";

export default function AppLayout() {
  const { user, isLoading } = useAuth();

  if (isLoading) return null;
  if (!user) return <Redirect href="/(auth)/login" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#0f8a5f",
        tabBarInactiveTintColor: "#6b7280",
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "Books", tabBarIcon: ({ color, size }) => <BookOpen color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="team"
        options={{ title: "Team", tabBarIcon: ({ color, size }) => <Users color={color} size={size} /> }}
      />
      <Tabs.Screen name="books/new" options={{ href: null }} />
      <Tabs.Screen name="books/[id]/index" options={{ href: null }} />
      <Tabs.Screen name="books/[id]/new-entry" options={{ href: null }} />
      <Tabs.Screen name="books/[id]/members" options={{ href: null }} />
      <Tabs.Screen name="books/[id]/entries/[entryId]" options={{ href: null }} />
      <Tabs.Screen name="team/invite" options={{ href: null }} />
    </Tabs>
  );
}
