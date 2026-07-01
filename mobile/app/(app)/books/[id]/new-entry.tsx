import * as ImagePicker from "expo-image-picker";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Mic, Paperclip, X } from "lucide-react-native";
import { useCallback, useState } from "react";
import { Image, Pressable, View } from "react-native";
import { Button } from "../../../../components/ui/button";
import { Input } from "../../../../components/ui/input";
import { Screen } from "../../../../components/ui/screen";
import { Text } from "../../../../components/ui/text";
import { API_BASE_URL, ApiError, apiFetch } from "../../../../lib/api";
import { cn } from "../../../../lib/utils";
import type { Category, CustomFieldDefinition, Entry, EntryType } from "../../../../lib/types";

const PAYMENT_MODES = ["Cash", "UPI", "Bank Transfer", "Cheque", "Card"];

// No real speech-to-text integration (needs a native module outside Expo Go) — this fills a
// sample remark to demonstrate the voice-entry flow that the real CashBook app supports.
const MOCK_VOICE_NOTES = [
  "Paid to local supplier for materials",
  "Auto fare for site visit",
  "Advance given to contractor",
];

export default function NewEntryScreen() {
  const { id, type: initialType } = useLocalSearchParams<{ id: string; type?: EntryType }>();
  const [type, setType] = useState<EntryType>(initialType === "CASH_OUT" ? "CASH_OUT" : "CASH_IN");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [fieldDefs, setFieldDefs] = useState<CustomFieldDefinition[]>([]);
  const [customFieldValues, setCustomFieldValues] = useState<Record<string, string>>({});
  const [images, setImages] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    const [c, f] = await Promise.all([
      apiFetch<Category[]>("/categories"),
      apiFetch<CustomFieldDefinition[]>("/custom-fields"),
    ]);
    setCategories(c);
    setFieldDefs(f);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load().catch(() => {});
    }, [load])
  );

  function mockVoiceInput() {
    setNote(MOCK_VOICE_NOTES[Math.floor(Math.random() * MOCK_VOICE_NOTES.length)]);
  }

  async function pickImage() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });
    if (!result.canceled) setImages((prev) => [...prev, ...result.assets]);
  }

  async function onSubmit() {
    setError(null);
    if (!amount) {
      setError("Enter an amount");
      return;
    }
    setLoading(true);
    try {
      const entry = await apiFetch<Entry>(`/books/${id}/entries`, {
        method: "POST",
        body: JSON.stringify({
          type,
          amountRupees: Number(amount),
          note: note || undefined,
          paymentMode,
          categoryId: categoryId ?? undefined,
          customFields: Object.keys(customFieldValues).length ? customFieldValues : undefined,
        }),
      });

      for (const image of images) {
        const form = new FormData();
        form.append("file", {
          uri: image.uri,
          name: image.fileName ?? `photo-${Date.now()}.jpg`,
          type: image.mimeType ?? "image/jpeg",
        } as unknown as Blob);
        await fetch(`${API_BASE_URL}/entries/${entry.id}/attachments`, { method: "POST", body: form });
      }

      router.back();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <Text className="text-2xl font-bold mb-4">Add entry</Text>

      <View className="flex-row rounded-md border border-border mb-4 overflow-hidden">
        <Pressable className="flex-1" onPress={() => setType("CASH_IN")}>
          <View className={cn("items-center py-3", type === "CASH_IN" ? "bg-success" : "bg-transparent")}>
            <Text className={type === "CASH_IN" ? "text-success-foreground font-semibold" : "text-muted-foreground"}>
              CASH IN
            </Text>
          </View>
        </Pressable>
        <Pressable className="flex-1" onPress={() => setType("CASH_OUT")}>
          <View className={cn("items-center py-3", type === "CASH_OUT" ? "bg-destructive" : "bg-transparent")}>
            <Text className={type === "CASH_OUT" ? "text-destructive-foreground font-semibold" : "text-muted-foreground"}>
              CASH OUT
            </Text>
          </View>
        </Pressable>
      </View>

      <View className="gap-3">
        <Input placeholder="Amount (INR)" keyboardType="numeric" value={amount} onChangeText={setAmount} autoFocus />

        <View className="flex-row items-center gap-2">
          <Input className="flex-1" placeholder="Remark / note" value={note} onChangeText={setNote} />
          <Pressable onPress={mockVoiceInput}>
            <View className="h-11 w-11 items-center justify-center rounded-full bg-primary">
              <Mic size={18} color="#fff" />
            </View>
          </Pressable>
        </View>

        <View>
          <Text className="text-sm text-muted-foreground mb-2">Payment mode</Text>
          <View className="flex-row flex-wrap gap-2">
            {PAYMENT_MODES.map((mode) => (
              <Pressable key={mode} onPress={() => setPaymentMode(mode)}>
                <View className={cn("rounded-full border px-3 py-2", paymentMode === mode ? "bg-primary border-primary" : "border-border")}>
                  <Text className={cn("text-xs", paymentMode === mode && "text-primary-foreground")}>{mode}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        </View>

        {categories.length > 0 && (
          <View>
            <Text className="text-sm text-muted-foreground mb-2">Category / tag</Text>
            <View className="flex-row flex-wrap gap-2">
              {categories.map((c) => (
                <Pressable key={c.id} onPress={() => setCategoryId(categoryId === c.id ? null : c.id)}>
                  <View className={cn("rounded-full border px-3 py-2", categoryId === c.id ? "bg-primary border-primary" : "border-border")}>
                    <Text className={cn("text-xs", categoryId === c.id && "text-primary-foreground")}>{c.name}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {fieldDefs.map((def) => (
          <Input
            key={def.id}
            placeholder={def.label}
            value={customFieldValues[def.label] ?? ""}
            onChangeText={(v) => setCustomFieldValues((prev) => ({ ...prev, [def.label]: v }))}
          />
        ))}

        <Pressable onPress={pickImage}>
          <View className="flex-row items-center gap-2 rounded-md border border-dashed border-border py-3 justify-center">
            <Paperclip size={16} color="#0f8a5f" />
            <Text className="text-primary text-sm font-medium">Attach bill / receipt photo</Text>
          </View>
        </Pressable>

        {images.length > 0 && (
          <View className="flex-row flex-wrap gap-2">
            {images.map((img, idx) => (
              <View key={img.uri} className="relative">
                <Image source={{ uri: img.uri }} className="h-16 w-16 rounded-md" />
                <Pressable
                  className="absolute -top-1 -right-1 h-5 w-5 items-center justify-center rounded-full bg-destructive"
                  onPress={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                >
                  <X size={12} color="#fff" />
                </Pressable>
              </View>
            ))}
          </View>
        )}

        {error && <Text className="text-destructive text-sm">{error}</Text>}

        <Button onPress={onSubmit} loading={loading} className={cn("mt-2", type === "CASH_OUT" && "bg-destructive")}>
          Save entry
        </Button>
      </View>
    </Screen>
  );
}
