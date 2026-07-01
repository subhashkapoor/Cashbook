import { cva, type VariantProps } from "class-variance-authority";
import { ActivityIndicator, Pressable, type PressableProps } from "react-native";
import { cn } from "../../lib/utils";
import { Text } from "./text";

const buttonVariants = cva("flex-row items-center justify-center rounded-md active:opacity-80", {
  variants: {
    variant: {
      default: "bg-primary",
      secondary: "bg-secondary",
      destructive: "bg-destructive",
      outline: "border border-border bg-transparent",
      ghost: "bg-transparent",
    },
    size: {
      default: "h-11 px-4",
      sm: "h-9 px-3",
      lg: "h-14 px-6",
    },
  },
  defaultVariants: { variant: "default", size: "default" },
});

const textVariants = cva("font-medium", {
  variants: {
    variant: {
      default: "text-primary-foreground",
      secondary: "text-secondary-foreground",
      destructive: "text-destructive-foreground",
      outline: "text-foreground",
      ghost: "text-foreground",
    },
    size: {
      default: "text-base",
      sm: "text-sm",
      lg: "text-lg",
    },
  },
  defaultVariants: { variant: "default", size: "default" },
});

interface ButtonProps extends PressableProps, VariantProps<typeof buttonVariants> {
  className?: string;
  children: React.ReactNode;
  loading?: boolean;
}

export function Button({ className, variant, size, children, loading, disabled, ...props }: ButtonProps) {
  return (
    <Pressable
      className={cn(buttonVariants({ variant, size }), (disabled || loading) && "opacity-50", className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={variant === "outline" || variant === "ghost" ? "#111827" : "#fff"} />
      ) : typeof children === "string" ? (
        <Text className={textVariants({ variant, size })}>{children}</Text>
      ) : (
        children
      )}
    </Pressable>
  );
}
