import { SafeAreaView } from "react-native-safe-area-context";
import { ScrollView, type ScrollViewProps } from "react-native";
import { cn } from "../../lib/utils";

export function Screen({ className, contentContainerClassName, ...props }: ScrollViewProps & { className?: string; contentContainerClassName?: string }) {
  return (
    <SafeAreaView className={cn("flex-1 bg-background", className)}>
      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingBottom: 32, paddingTop: 12 }}
        contentContainerClassName={contentContainerClassName}
        {...props}
      />
    </SafeAreaView>
  );
}
