import React, { useRef, useState } from "react";
import { isAxiosError } from "axios";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

interface BalanceAdjustmentModalProps {
  currentBalance: string;
  onClose: () => void;
  onSave: (actualBalance: number, note: string) => Promise<void>;
}

export default function BalanceAdjustmentModal({
  currentBalance,
  onClose,
  onSave,
}: BalanceAdjustmentModalProps) {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const handleClose = () => {
    if (!savingRef.current) onClose();
  };

  const handleSave = async () => {
    if (savingRef.current) return;

    const value = Number(amount.trim());
    if (!/^\d+$/.test(amount.trim()) || value > 9_999_999_999) {
      setError("Nhập số dư từ 0 đến 9.999.999.999 đ, chỉ dùng chữ số.");
      return;
    }

    savingRef.current = true;
    setSaving(true);
    setError("");

    try {
      await onSave(value, note.trim());
      onClose();
    } catch (err) {
      setError(
        (isAxiosError<{ message?: string }>(err) && err.response?.data?.message) ||
          "Không thể lưu điều chỉnh số dư. Vui lòng thử lại.",
      );
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.panel} accessibilityViewIsModal>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Text style={styles.title} accessibilityRole="header">Điều chỉnh số dư</Text>
            <Text style={styles.label}>Số dư tích lũy hiện tại {currentBalance}</Text>
            <Text style={styles.label}>Số dư thực tế (đ)</Text>
            <TextInput
              accessibilityLabel="Số dư thực tế tính bằng đồng"
              style={styles.input}
              placeholder="Ví dụ 1000000"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              value={amount}
              onChangeText={setAmount}
              editable={!saving}
            />
            <Text style={styles.label}>Ghi chú (không bắt buộc)</Text>
            <TextInput
              accessibilityLabel="Ghi chú"
              style={styles.input}
              value={note}
              onChangeText={setNote}
              editable={!saving}
            />
            {error !== "" && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
            <View style={styles.actions}>
              <Pressable accessibilityRole="button" disabled={saving} onPress={handleClose} style={styles.button}>
                <Text style={styles.label}>Hủy</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={saving}
                onPress={handleSave}
                style={[styles.button, styles.save]}
              >
                <Text style={styles.saveText}>{saving ? "Đang lưu…" : "Lưu điều chỉnh"}</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    padding: 16,
    backgroundColor: colors.modalOverlay,
  },
  panel: {
    maxHeight: "90%",
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  content: {
    padding: 20,
    gap: 10,
  },
  title: {
    color: colors.text,
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.bold,
  },
  label: {
    color: colors.text,
    fontSize: fonts.size.base,
  },
  input: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    color: colors.text,
    fontSize: fonts.size.base,
  },
  error: {
    color: colors.expense,
    fontSize: fonts.size.sm,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  button: {
    flex: 1,
    minHeight: 44,
    padding: 8,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg,
  },
  save: {
    backgroundColor: colors.primary,
  },
  saveText: {
    color: colors.textInverse,
    fontSize: fonts.size.base,
    fontWeight: fonts.weight.semiBold,
  },
});
