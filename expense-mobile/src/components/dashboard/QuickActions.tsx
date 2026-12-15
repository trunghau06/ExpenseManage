import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';

import { colors } from '../../theme/colors';
import { fonts } from '../../theme/fonts';

interface ActionItem {
  id: keyof QuickActionsProps;
  label: string;
  icon: keyof typeof Feather.glyphMap;
}

interface QuickActionsProps {
  onTransactionsPress: () => void;
  onBudgetPress: () => void;
  onStatPress: () => void;
  onGoalPress: () => void;
  onPlanPress: () => void;
}

const actions: ActionItem[] = [
  {
    id: 'onTransactionsPress',
    label: 'Giao dịch',
    icon: 'plus-circle',
  },
  {
    id: 'onBudgetPress',
    label: 'Ngân sách',
    icon: 'credit-card',
  },
  {
    id: 'onStatPress',
    label: 'Báo cáo',
    icon: 'bar-chart-2',
  },
  {
    id: 'onGoalPress',
    label: 'Mục tiêu',
    icon: 'target',
  },
  {
    id: 'onPlanPress',
    label: 'Kế hoạch',
    icon: 'check-square',
  },
];

export default function QuickActions(props: QuickActionsProps) {
  return (
    <View style={styles.quickActions}>
      {actions.map((item) => (
        <TouchableOpacity
          key={item.id}
          style={styles.quickActions__item}
          activeOpacity={0.8}
          accessibilityRole="button"
          onPress={props[item.id]}
        >
          <View style={styles.quickActions__icon}>
            <Feather
              name={item.icon}
              size={18}
              color={colors.primary}
            />
          </View>

          <Text style={styles.quickActions__label}>
            {item.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },

  quickActions__item: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
  },

  quickActions__icon: {
    width: 50,
    height: 50,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 7,
  },

  quickActions__label: {
    fontSize: fonts.size.xs,
    fontFamily: fonts.family.sans,
    fontWeight: fonts.weight.medium,
    color: colors.text,
    textAlign: 'center',
  },
});