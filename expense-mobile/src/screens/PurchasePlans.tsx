import React, { useCallback, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import axiosClient from "../api/axiosClient";
import EmptyState from "../components/ui/EmptyState";
import SavingsGoalModal, { type GoalFormData } from "../components/modal/SavingsGoalModal";
import SectionCard from "../components/ui/SectionCard";
import { colors } from "../theme/colors";
import { fonts } from "../theme/fonts";

interface Plan {
  id: string;
  title: string;
  amount: string;
  created_at: string;
  completed_at: string | null;
}

interface PurchasePlansProps {
  onBack: () => void;
}

const formatMoney = (amount: number | string) => `${Number(amount).toLocaleString("vi-VN")} đ`;
const formatTime = (value: string) => new Date(value).toLocaleString("vi-VN", {
  dateStyle: "short",
  timeStyle: "short",
});

export default function PurchasePlans({ onBack }: PurchasePlansProps) {
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    setError("");
    axiosClient.get<Plan[]>("/purchase-plans").then(({ data }) => {
      if (active && !pending.current) setPlans(data);
    }).catch(() => {
      if (active) setError("Không thể tải kế hoạch. Hãy mở lại màn hình để thử lại.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []));

  const run = async (action: () => Promise<void>) => {
    if (pending.current || loading) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (err) {
      const data = isAxiosError<{ code?: string; message?: string }>(err) ? err.response?.data : undefined;
      if (data?.code === "INSUFFICIENT_BALANCE") {
        Alert.alert("Số dư không đủ", data.message, [{ text: "Đã hiểu" }]);
      } else {
        setError(data?.message || "Không thể thực hiện. Vui lòng thử lại.");
      }
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  const add = async (form: GoalFormData) => {
    const { data } = await axiosClient.post<Plan>("/purchase-plans", {
      title: form.name,
      amount: form.target_amount,
    });
    setPlans((items) => [data, ...(items ?? [])]);
    setError("");
  };

  const complete = (plan: Plan) => run(async () => {
    const { data } = await axiosClient.post<Plan>(`/purchase-plans/${plan.id}/complete`);
    setPlans((items) => items?.map((item) => item.id === data.id ? data : item) ?? null);
  });

  const remove = (id: string) => run(async () => {
    await axiosClient.delete(`/purchase-plans/${id}`);
    setPlans((items) => items?.filter((item) => item.id !== id) ?? null);
  });

  const locked = busy || loading;
  const waiting = plans?.filter((plan) => !plan.completed_at) ?? [];
  const plannedTotal = waiting.reduce((sum, plan) => sum + Number(plan.amount), 0);
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.heading}>
          <Pressable accessibilityRole="button" accessibilityLabel="Quay về Tổng quan" onPress={onBack} style={styles.iconButton}>
            <Feather name="arrow-left" size={24} color={colors.text} />
          </Pressable>
          <View style={styles.headingText}>
            <Text accessibilityRole="header" style={styles.title}>Kế hoạch mua sắm</Text>
            <Text style={styles.subtitle}>Lên danh sách món muốn mua và ghi nhận chi tiêu khi đã mua.</Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={locked || plans === null}
          onPress={() => setFormOpen(true)}
          style={[styles.add, (locked || plans === null) && styles.disabled]}
        >
          <Feather name="plus" size={20} color={colors.textInverse} />
          <Text style={styles.addText}>Thêm kế hoạch</Text>
        </Pressable>
        {error !== "" && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        {loading && <ActivityIndicator color={colors.primary} />}
        {plans?.length === 0 && (
          <SectionCard title="Danh sách kế hoạch">
            <EmptyState text="Chưa có kế hoạch mua sắm" />
          </SectionCard>
        )}
        {plans && plans.length > 0 && (
          <Text style={styles.secondary}>
            {waiting.length} chưa mua · {plans.length - waiting.length} đã mua

          </Text>
        )}
        {plans?.map((plan) => {
          const done = Boolean(plan.completed_at);
          return (
            <View key={plan.id} style={styles.row}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel={`Đánh dấu đã mua ${plan.title}`}
                accessibilityState={{ checked: done, disabled: locked || done }}
                disabled={locked || done}
                onPress={() => complete(plan)}
                style={styles.iconButton}
              >
                <Feather name={done ? "check-circle" : "circle"} size={24} color={colors.primary} />
              </Pressable>
              <View style={styles.details}>
                <Text style={styles.name}>{plan.title}</Text>
                <Text style={styles.secondary}>
                  {done ? "Đã mua" : "Chưa mua"}
                </Text>
                <Text style={styles.secondary}>Ngày lập {formatTime(plan.created_at)}</Text>
                {plan.completed_at && <Text style={styles.secondary}>Ngày mua {formatTime(plan.completed_at)}</Text>}
              </View>
              <View style={styles.cardActions}>
                {!done && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Xóa kế hoạch ${plan.title}`}
                    disabled={locked}
                    onPress={() => Alert.alert("Xóa kế hoạch", `Bạn có muốn xóa “${plan.title}” không?`, [
                      { text: "Hủy", style: "cancel" },
                      { text: "Xóa", style: "destructive", onPress: () => remove(plan.id) },
                    ])}
                    style={styles.iconButton}
                  >
                    <Feather name="trash-2" size={18} color={colors.expense} />
                  </Pressable>
                )}
                <Text style={styles.amount}>{formatMoney(plan.amount)}</Text>
              </View>
            </View>
          );
        })}
        {plans && plans.length > 0 && (
          <Text style={[styles.secondary, styles.total]}>
            Tổng tiền dự kiến còn lại <Text style={styles.amount}>{formatMoney(plannedTotal)}</Text>
          </Text>
        )}
      </ScrollView>
      <SavingsGoalModal
        visible={formOpen}
        onClose={() => setFormOpen(false)}
        purchasePlan
        onSave={add}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { flexGrow: 1, padding: 16, paddingBottom: 8, gap: 12 },
  heading: { flexDirection: "row", alignItems: "center", gap: 8 },
  headingText: { flex: 1, gap: 4 },
  subtitle: {
    fontFamily: fonts.family.sans,
    fontSize: fonts.size.xs,
    color: colors.textMuted,
  },
  title: {
    fontFamily: fonts.family.sans,
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.bold,
    color: colors.text,
  },
  add: {
    flexDirection: "row",
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  addText: {
    color: colors.textInverse,
    fontFamily: fonts.family.sans,
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.semiBold,
  },
  disabled: { opacity: 0.55 },
  error: { color: colors.expense },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 8,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  details: { flex: 1, gap: 4 },
  name: { color: colors.primary, fontFamily: fonts.family.sans, fontSize: fonts.size.md, fontWeight: fonts.weight.bold },
  secondary: { color: colors.textMuted, fontFamily: fonts.family.sans, fontSize: fonts.size.sm },
  cardActions: { alignSelf: "stretch", justifyContent: "flex-end", alignItems: "flex-end", paddingLeft: 6 },
  amount: { color: colors.primary, fontFamily: fonts.family.sans, fontWeight: fonts.weight.bold },
  total: { marginTop: "auto", textAlign: "right" },
  iconButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
});
