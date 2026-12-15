import React, { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import axiosClient from "../api/axiosClient";
import EmptyState from "../components/ui/EmptyState";
import SavingsGoalModal, {
  type GoalData,
  type GoalFormData,
} from "../components/modal/SavingsGoalModal";
import { colors } from "../theme/colors";
import { fonts } from "../theme/fonts";

interface SavingsGoalProps {
  onBack: () => void;
}

interface GoalResponse {
  id: string;
  title: string;
  target_amount: number | string;
}

const formatMoney = (value: number) => `${value.toLocaleString("vi-VN")} đ`;

export default function SavingsGoal({ onBack }: SavingsGoalProps) {
  const [goals, setGoals] = useState<GoalResponse[]>([]);
  const [editingGoal, setEditingGoal] = useState<GoalData | null>(null);
  const [currentBalance, setCurrentBalance] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [moving, setMoving] = useState(false);
  const [priorityGoalId, setPriorityGoalId] = useState<string | null>(null);
  const pendingMove = useRef(false);

  const fetchData = useCallback(async () => {
    setLoading(true);

    try {
      const [goalRes, balanceRes] = await Promise.all([
        axiosClient.get<GoalResponse[]>("/savings-goals/items"),
        axiosClient.get("/balance"),
      ]);

      setGoals(goalRes.data);

      setCurrentBalance(
        Math.max(Number(balanceRes.data?.currentBalance ?? 0), 0),
      );
    } catch (error) {
      console.log("Lỗi tải mục tiêu tiết kiệm:", error);
      Alert.alert("Lỗi", "Không thể tải dữ liệu mục tiêu tiết kiệm.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData]),
  );

  const handleSaveGoal = async (data: GoalFormData) => {
    const payload = { title: data.name.trim(), targetAmount: data.target_amount };
    if (editingGoal?.id) {
      await axiosClient.put(`/savings-goals/items/${editingGoal.id}`, payload);
    } else {
      await axiosClient.post("/savings-goals/items", payload);
    }
    await fetchData();
  };

  const changeGoals = async (action: () => Promise<void>) => {
    if (pendingMove.current) return;
    pendingMove.current = true;
    setMoving(true);
    try {
      await action();
    } catch {
      Alert.alert("Không thể cập nhật mục tiêu", "Hãy thử lại.");
    } finally {
      pendingMove.current = false;
      setMoving(false);
    }
  };

  const moveGoal = (position: number) => {
    const id = priorityGoalId;
    setPriorityGoalId(null);
    if (!id) return;
    void changeGoals(async () => {
      const { data } = await axiosClient.patch<GoalResponse[]>(
        `/savings-goals/items/${id}/priority`, { position },
      );
      setGoals(data);
    });
  };

  const confirmDelete = (goal: GoalResponse) => Alert.alert(
    "Xóa mục tiêu",
    `Bạn có muốn xóa mục tiêu “${goal.title}” không?`,
    [
      { text: "Hủy", style: "cancel" },
      { text: "Xóa", style: "destructive", onPress: () => changeGoals(async () => {
        await axiosClient.delete(`/savings-goals/items/${goal.id}`);
        setGoals((items) => items.filter((item) => item.id !== goal.id));
      }) },
    ],
  );

  let available = currentBalance;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Feather name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.heading}>
          <Text style={styles.title}>Mục tiêu tiết kiệm</Text>
          <Text style={styles.subtitle}>
            Theo dõi tiến độ tích lũy theo thứ tự ưu tiên
          </Text>
        </View>
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.intro}>
          <View style={styles.icon}>
            <Feather name="target" size={24} color={colors.primary} />
          </View>
          <View style={styles.heading}>
            <Text style={styles.sectionTitle}>Kế hoạch tiết kiệm</Text>
            <Text style={styles.label}>
              Đặt mục tiêu và theo dõi tiến độ tích lũy
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.button}
          disabled={loading}
          onPress={() => { setEditingGoal(null); setShowModal(true); }}
        >
          <Feather
            name="plus"
            size={20}
            color={colors.textInverse}
          />
          <Text style={styles.buttonText}>
            Thêm mục tiêu
          </Text>
        </TouchableOpacity>
        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : goals.length === 0 ? (
          <View style={styles.card}>
            <EmptyState text="Bạn chưa thiết lập mục tiêu tiết kiệm" />
          </View>
        ) : goals.map((goal, index) => {
          const target = Number(goal.target_amount);
          const saved = Math.min(target, available);
          available -= saved;
          const percent = saved === target ? 100 : Math.floor(saved / target * 100);

          return (
            <View key={goal.id} style={styles.card}>
              <View style={styles.row}>
                <Text style={[styles.sectionTitle, styles.goalName]}>
                  {goal.title}
                </Text>
                <TouchableOpacity accessibilityRole="button" disabled={moving || goals.length < 2} onPress={() => setPriorityGoalId(goal.id)}>
                  <Text style={styles.badge}>Ưu tiên {index + 1}{goals.length > 1 ? " ⌄" : ""}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={`Chỉnh sửa ${goal.title}`}
                  onPress={() => {
                    setEditingGoal({ id: goal.id, name: goal.title, target_amount: target });
                    setShowModal(true);
                  }}
                >
                  <Feather name="edit-2" size={18} color={colors.primary} />
                </TouchableOpacity>
              </View>
              <Text style={styles.label}>Số tiền mục tiêu</Text>
              <Text style={styles.amount}>{formatMoney(target)}</Text>
              <View style={styles.row}>
                <Text style={styles.label}>Tiến độ hoàn thành</Text>
                <Text style={styles.percent}>{percent}%</Text>
              </View>
              <View style={styles.progress}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${percent}%` as `${number}%` },
                  ]}
                />
              </View>
              <View style={styles.row}>
                <View>
                  <Text style={styles.label}>Đã tích lũy</Text>
                  <Text style={styles.value}>{formatMoney(saved)}</Text>
                </View>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={`Xóa mục tiêu ${goal.title}`}
                  disabled={moving}
                  onPress={() => confirmDelete(goal)}
                  style={styles.deleteButton}
                >
                  <Feather name="trash-2" size={18} color={colors.expense} />
                </TouchableOpacity>
              </View>
              {percent >= 100 && (
                <View style={styles.completed}>
                  <Feather name="check-circle" size={18} color={colors.income} />
                  <Text style={styles.completedText}>
                    Bạn đã đạt mục tiêu tiết kiệm!
                  </Text>
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>
      <Modal visible={priorityGoalId !== null} transparent animationType="fade" onRequestClose={() => setPriorityGoalId(null)}>
        <View style={styles.priorityOverlay}>
          <View style={styles.priorityPanel} accessibilityViewIsModal>
            <Text style={styles.sectionTitle}>Chọn thứ tự ưu tiên</Text>
            <ScrollView keyboardShouldPersistTaps="handled">
              {goals.map((goal, index) => (
                <TouchableOpacity
                  key={goal.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: goal.id === priorityGoalId }}
                  style={styles.priorityOption}
                  onPress={() => moveGoal(index + 1)}
                >
                  <Text style={styles.value}>Ưu tiên {index + 1}</Text>
                  {goal.id === priorityGoalId && <Feather name="check" size={20} color={colors.primary} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.priorityOption} onPress={() => setPriorityGoalId(null)}>
              <Text style={styles.label}>Hủy</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <SavingsGoalModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        goal={editingGoal}
        onSave={handleSaveGoal}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    padding: 16,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  heading: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: fonts.size.lg,
    fontFamily: fonts.family.sans,
    fontWeight: fonts.weight.bold,
    color: colors.text,
  },
  subtitle: {
    fontSize: fonts.size.xs,
    fontFamily: fonts.family.sans,
    color: colors.textMuted,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 16,
  },
  intro: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  icon: {
    width: 48,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionTitle: {
    fontSize: fonts.size.md,
    fontFamily: fonts.family.sans,
    fontWeight: fonts.weight.bold,
    color: colors.text,
    flexShrink: 1,
  },
  goalName: { color: colors.primary },
  deleteButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  priorityOverlay: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
    backgroundColor: colors.modalOverlay,
  },
  priorityPanel: {
    maxHeight: "80%",
    padding: 16,
    gap: 8,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  priorityOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 44,
    paddingHorizontal: 8,
  },
  badge: {
    color: colors.primary,
    backgroundColor: colors.bg,
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.semiBold,
  },
  label: {
    fontSize: fonts.size.sm,
    fontFamily: fonts.family.sans,
    color: colors.textMuted,
  },
  button: {
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: 8,
  },
  buttonText: {
    fontSize: fonts.size.sm,
    fontFamily: fonts.family.sans,
    fontWeight: fonts.weight.semiBold,
    color: colors.textInverse,
  },
  card: {
    padding: 12,
    gap: 8,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  amount: {
    fontSize: fonts.size.xl,
    fontFamily: fonts.family.sans,
    fontWeight: fonts.weight.bold,
    color: colors.primary,
  },
  percent: {
    fontSize: fonts.size.sm,
    fontFamily: fonts.family.sans,
    fontWeight: fonts.weight.semiBold,
    color: colors.primary,
  },
  progress: {
    height: 8,
    backgroundColor: colors.border,
    borderRadius: 8,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: 8,
  },
  value: {
    fontSize: fonts.size.base,
    fontFamily: fonts.family.sans,
    fontWeight: fonts.weight.semiBold,
    color: colors.text,
    marginTop: 4,
  },
  completed: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.successSoft,
    padding: 12,
    borderRadius: 8,
  },
  completedText: {
    fontSize: fonts.size.sm,
    fontFamily: fonts.family.sans,
    fontWeight: fonts.weight.semiBold,
    color: colors.income,
  },
});
