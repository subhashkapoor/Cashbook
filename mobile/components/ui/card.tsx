import { View, type ViewProps } from "react-native";
import { cn } from "../../lib/utils";
import { Text } from "./text";

export function Card({ className, ...props }: ViewProps & { className?: string }) {
  return (
    <View
      className={cn("rounded-lg border border-border bg-card p-4 shadow-sm shadow-black/5", className)}
      {...props}
    />
  );
}

export function CardTitle({ className, children }: { className?: string; children: React.ReactNode }) {
  return <Text className={cn("text-lg font-semibold text-card-foreground", className)}>{children}</Text>;
}

export function CardDescription({ className, children }: { className?: string; children: React.ReactNode }) {
  return <Text className={cn("text-sm text-muted-foreground", className)}>{children}</Text>;
}
