import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../constants/colors';
import { borderRadius, shadows, spacing } from '../../constants/theme';
import { fieldLayout, fieldTypography } from '../../constants/fieldTheme';

export interface FieldSearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  rightAccessory?: React.ReactNode;
}

/**
 * Search input matching Customer My Service Tickets screen.
 */
export const FieldSearchBar: React.FC<FieldSearchBarProps> = ({
  value,
  onChangeText,
  placeholder = 'Search...',
  rightAccessory,
}) => {
  return (
    <View style={styles.searchRow}>
      <View style={styles.searchContainer}>
        <Ionicons
          name="search-outline"
          size={18}
          color={colors.text.secondary}
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder={placeholder}
          placeholderTextColor={colors.text.muted}
          value={value}
          onChangeText={onChangeText}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
        />
        {value.length > 0 ? (
          <TouchableOpacity
            onPress={() => onChangeText('')}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            style={styles.clearBtn}
          >
            <Ionicons name="close-circle" size={18} color={colors.text.secondary} />
          </TouchableOpacity>
        ) : null}
      </View>
      {rightAccessory}
    </View>
  );
};

export interface FieldFilterOption<T extends string> {
  label: string;
  value: T;
  count?: number;
}

export interface FieldFilterChipsProps<T extends string> {
  options: FieldFilterOption<T>[];
  selectedValue: T;
  onSelect: (value: T) => void;
}

/**
 * Horizontal filter pills matching Customer My Service Tickets screen.
 */
export function FieldFilterChips<T extends string>({
  options,
  selectedValue,
  onSelect,
}: FieldFilterChipsProps<T>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chipsRow}
      style={styles.chipsScroll}
    >
      {options.map((option) => {
        const isSelected = option.value === selectedValue;
        return (
          <TouchableOpacity
            key={option.value}
            style={[styles.chip, isSelected && styles.chipActive]}
            activeOpacity={0.7}
            onPress={() => onSelect(option.value)}
            accessibilityRole="button"
            accessibilityLabel={`Filter by ${option.label}`}
          >
            <Text style={[styles.chipLabel, isSelected && styles.chipLabelActive]}>
              {option.label}
            </Text>
            {typeof option.count === 'number' ? (
              <View style={[styles.chipCount, isSelected && styles.chipCountActive]}>
                <Text
                  style={[
                    styles.chipCountText,
                    isSelected && styles.chipCountTextActive,
                  ]}
                >
                  {option.count}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

export interface FieldButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'navy' | 'outline' | 'gold' | 'destructive';
  size?: 'sm' | 'md';
  disabled?: boolean;
  isLoading?: boolean;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  style?: ViewStyle;
}

/**
 * Consistent action button for Technician & Salesperson portals:
 * Primary actions use Navy (#001735) with crisp white text and balanced 46px height.
 */
export const FieldButton: React.FC<FieldButtonProps> = ({
  title,
  onPress,
  variant = 'navy',
  size = 'md',
  disabled = false,
  isLoading = false,
  leftIcon,
  style,
}) => {
  const isDisabled = disabled || isLoading;
  const isSm = size === 'sm';

  const variantStyle =
    variant === 'navy'
      ? styles.btnNavy
      : variant === 'gold'
        ? styles.btnGold
        : variant === 'destructive'
          ? styles.btnDestructive
          : styles.btnOutline;

  const textColor =
    variant === 'navy' || variant === 'destructive'
      ? colors.white
      : variant === 'gold'
        ? colors.navy[900]
        : colors.navy[800];

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      disabled={isDisabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: isLoading }}
      style={[
        styles.btnBase,
        isSm ? styles.btnSm : styles.btnMd,
        variantStyle,
        isDisabled && styles.btnDisabled,
        style,
      ]}
    >
      {isLoading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <>
          {leftIcon ? (
            <Ionicons
              name={leftIcon}
              size={isSm ? 15 : 17}
              color={textColor}
              style={{ marginRight: 6 }}
            />
          ) : null}
          <Text
            style={[
              styles.btnText,
              isSm && styles.btnTextSm,
              { color: textColor },
            ]}
            numberOfLines={1}
          >
            {title}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.medium,
    paddingHorizontal: spacing.sm + 2,
    height: 44,
    borderWidth: 1,
    borderColor: colors.border.default,
    ...shadows.sm,
  },
  searchIcon: {
    marginRight: spacing.xs,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 13,
    color: colors.text.primary,
    paddingVertical: 0,
  },
  clearBtn: {
    padding: 4,
  },
  chipsScroll: {
    marginHorizontal: -fieldLayout.screenPadding,
    marginBottom: spacing.xs + 2,
  },
  chipsRow: {
    paddingHorizontal: fieldLayout.screenPadding,
    gap: spacing.xs,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: colors.border.default,
    gap: 6,
  },
  chipActive: {
    backgroundColor: colors.navy[800],
    borderColor: colors.navy[800],
  },
  chipLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  chipLabelActive: {
    color: colors.white,
    fontWeight: '700',
  },
  chipCount: {
    backgroundColor: colors.surfaceSubtle,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
  },
  chipCountActive: {
    backgroundColor: colors.navy[700],
  },
  chipCountText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.text.secondary,
  },
  chipCountTextActive: {
    color: colors.gold[300],
  },
  btnBase: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: fieldLayout.inputRadius,
    borderWidth: 1,
  },
  btnMd: {
    height: fieldLayout.buttonHeight,
    paddingHorizontal: spacing.md,
  },
  btnSm: {
    height: 36,
    paddingHorizontal: spacing.sm + 2,
  },
  btnNavy: {
    backgroundColor: colors.navy[800],
    borderColor: colors.navy[800],
  },
  btnGold: {
    backgroundColor: colors.gold[500],
    borderColor: colors.gold[500],
  },
  btnOutline: {
    backgroundColor: colors.surface,
    borderColor: colors.navy[800],
    borderWidth: 1.5,
  },
  btnDestructive: {
    backgroundColor: colors.feedback.error,
    borderColor: colors.feedback.error,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  btnText: {
    ...fieldTypography.buttonLabel,
  },
  btnTextSm: {
    fontSize: 13,
    lineHeight: 18,
  },
});
