import React from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Text,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../constants/colors';
import {
  opCardShadow,
  opLayout,
  opTypography,
} from '../../constants/operationalTheme';

export interface AdminSearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}

export const AdminSearchBar: React.FC<AdminSearchBarProps> = ({
  value,
  onChangeText,
  placeholder = 'Search...',
}) => {
  return (
    <View style={styles.searchContainer}>
      <Ionicons
        name="search-outline"
        size={17}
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
          <Ionicons name="close-circle" size={17} color={colors.text.secondary} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

export interface FilterChipOption<T extends string> {
  label: string;
  value: T;
  count?: number;
}

export interface AdminFilterChipsProps<T extends string> {
  options: FilterChipOption<T>[];
  selectedValue: T;
  onSelect: (value: T) => void;
}

export function AdminFilterChips<T extends string>({
  options,
  selectedValue,
  onSelect,
}: AdminFilterChipsProps<T>) {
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
            activeOpacity={0.75}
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

const styles = StyleSheet.create({
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: opLayout.inputRadius,
    paddingHorizontal: 12,
    height: opLayout.buttonHeight,
    borderWidth: 1,
    borderColor: colors.border.default,
    marginBottom: 10,
    ...opCardShadow,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    ...opTypography.body,
    paddingVertical: 0,
  },
  clearBtn: {
    padding: 4,
  },
  chipsScroll: {
    marginHorizontal: -opLayout.screenPadding,
    marginBottom: 8,
  },
  chipsRow: {
    paddingHorizontal: opLayout.screenPadding,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: opLayout.pillRadius,
    borderWidth: 1,
    borderColor: colors.border.default,
    gap: 6,
  },
  chipActive: {
    backgroundColor: colors.navy[800],
    borderColor: colors.navy[800],
  },
  chipLabel: {
    ...opTypography.caption,
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  chipLabelActive: {
    color: colors.white,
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
    fontFamily: opTypography.caption.fontFamily,
    fontSize: 10.5,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  chipCountTextActive: {
    color: colors.gold[300],
  },
});
