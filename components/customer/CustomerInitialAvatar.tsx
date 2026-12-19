import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

export interface CustomerInitialAvatarProps {
  name?: string | null;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Derive 1-2 character uppercase initials dynamically from a customer's name.
 * Handles multi-word names, single-word names, and missing/empty values safely.
 */
export const getCustomerInitials = (name?: string | null): string => {
  const cleaned = (name || '')
    .trim()
    .replace(/\s+/g, ' ');

  if (!cleaned) {
    return 'CU';
  }

  const words = cleaned
    .split(' ')
    .map((part) => part.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, ''))
    .filter(Boolean);

  if (words.length >= 2) {
    return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
  }

  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }

  return cleaned.slice(0, 2).toUpperCase();
};

export const CustomerInitialAvatar: React.FC<CustomerInitialAvatarProps> = ({
  name,
  size = 38,
  style,
}) => {
  const initials = getCustomerInitials(name);

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
        style,
      ]}
      accessible
      accessibilityLabel={name?.trim() ? `${name.trim()} avatar (${initials})` : `Customer avatar (${initials})`}
    >
      <Text
        style={[
          styles.initialsText,
          {
            fontSize: Math.round(size * 0.36),
          },
        ]}
        numberOfLines={1}
      >
        {initials}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#E8EEF5',
    borderWidth: 1,
    borderColor: '#D5E0EE',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  initialsText: {
    color: '#001735',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
