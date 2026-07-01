import { forwardRef } from "react";
import { TextInput, type TextInputProps } from "react-native";
import { cn } from "../../lib/utils";

export const Input = forwardRef<TextInput, TextInputProps & { className?: string }>(
  ({ className, ...props }, ref) => (
    <TextInput
      ref={ref}
      className={cn(
        "h-11 rounded-md border border-input bg-background px-3 text-base text-foreground",
        className
      )}
      placeholderTextColor="#9ca3af"
      {...props}
    />
  )
);
Input.displayName = "Input";
