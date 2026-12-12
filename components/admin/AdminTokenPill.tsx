import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { borderRadius } from '../../constants/theme';
import { StatusThemeToken } from '../../utils/formatters';

export interface AdminTokenPillProps {
  token: StatusThemeToken;
  size?: 'sm' | 'md';
  showDot?: boolean;
  style?: ViewStyle;
}

export const AdminTokenPill: React.FC<AdminTokenPillProps> = ({
  token,
  size = 'sm',
  showDot = true,
  style,
}) => {
  const isSm = size === 'sm';
  return (
    <View
      style={[
        styles.pill,
        isSm ? styles.pillSm : styles.pillMd,
        {
          backgroundColor: token.bg,
          borderColor: token.border,
        },
        style,
      ]}
    >
      {showDot ? (
        <View
          style={[
            styles.dot,
            isSm && styles.dotSm,
            { backgroundColor: token.dot },
          ]}
        />
      ) : null}
      <Text style={[styles.text, isSm && styles.textSm, { color: token.text }]}>
        {token.label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  pillSm: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  pillMd: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  dotSm: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginRight: 4,
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
  },
  textSm: {
    fontSize: 10.5,
    lineHeight: 14,
  },
});
