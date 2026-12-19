import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../components/common/ScreenWrapper';
import { FieldButton } from '../../components/field';
import { AppCard } from '../../components/ui/AppCard';
import { AppInput } from '../../components/ui/AppInput';
import { salespersonService } from '../../services/salesperson/salespersonService';
import { PropertyType } from '../../types/admin';
import { colors } from '../../constants/colors';
import { borderRadius, spacing } from '../../constants/theme';
import { fieldCardShadow, fieldLayout, fieldTypography } from '../../constants/fieldTheme';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const CUSTOMER_TYPE_OPTIONS: { label: string; value: PropertyType }[] = [
  { label: 'Residential', value: 'RESIDENTIAL' },
  { label: 'Commercial', value: 'COMMERCIAL' },
];

const isValidIndianMobile = (rawPhone: string): boolean => {
  const digits = rawPhone.replace(/\D/g, '');
  let local = '';
  if (digits.length === 10) {
    local = digits;
  } else if (digits.length === 11 && digits.startsWith('0')) {
    local = digits.slice(1);
  } else if (digits.length === 12 && digits.startsWith('91')) {
    local = digits.slice(2);
  } else if (digits.length === 13 && digits.startsWith('091')) {
    local = digits.slice(3);
  } else {
    return false;
  }
  return /^[6-9]\d{9}$/.test(local);
};

export default function SalespersonAddLeadScreen() {
  const router = useRouter();
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const submittingLockRef = useRef(false);

  // Section A: Customer Details
  const [customerName, setCustomerName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');

  // Section B: Solar Requirement
  const [customerType, setCustomerType] = useState<PropertyType>('RESIDENTIAL');
  const [capacityText, setCapacityText] = useState('');
  const [notes, setNotes] = useState('');

  // Validation & submission state
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      setSuccessMessage(null);
      return () => {
        if (redirectTimerRef.current) {
          clearTimeout(redirectTimerRef.current);
          redirectTimerRef.current = null;
        }
      };
    }, [])
  );

  const resetForm = () => {
    setCustomerName('');
    setPhoneNumber('');
    setEmail('');
    setAddress('');
    setCustomerType('RESIDENTIAL');
    setCapacityText('');
    setNotes('');
    setFieldErrors({});
    setGeneralError(null);
  };

  const clearFieldError = (key: string) => {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (generalError) setGeneralError(null);
    if (successMessage) setSuccessMessage(null);
  };

  const validate = (): boolean => {
    const errors: Record<string, string> = {};

    if (!customerName.trim()) {
      errors.customerName = 'Customer name is required.';
    }

    if (!phoneNumber.trim()) {
      errors.phoneNumber = 'Phone number is required.';
    } else if (!isValidIndianMobile(phoneNumber)) {
      errors.phoneNumber = 'Enter a valid 10-digit Indian mobile number.';
    }

    if (email.trim() && !EMAIL_REGEX.test(email.trim())) {
      errors.email = 'Enter a valid email address.';
    }

    if (!address.trim()) {
      errors.address = 'Location / address is required.';
    }

    if (capacityText.trim()) {
      const cap = parseFloat(capacityText.trim());
      if (isNaN(cap) || cap <= 0) {
        errors.capacityText = 'System capacity must be a positive number.';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async () => {
    if (submittingLockRef.current || isSubmitting) return;
    setGeneralError(null);
    setSuccessMessage(null);

    if (!validate()) return;

    const parsedCap = capacityText.trim()
      ? parseFloat(capacityText.trim())
      : undefined;
    const typeLabel = customerType === 'COMMERCIAL' ? 'Commercial' : 'Residential';
    const inquiryType =
      customerType === 'COMMERCIAL'
        ? 'Commercial Net-Metering'
        : 'Grid-Tie Rooftop';
    const resolvedNotes =
      notes.trim() ||
      `${typeLabel} solar enquiry${parsedCap ? ` (${parsedCap} kW)` : ''}.`;

    submittingLockRef.current = true;
    setIsSubmitting(true);
    try {
      const created = await salespersonService.createLead({
        customerName: customerName.trim(),
        phoneNumber: phoneNumber.trim(),
        email: email.trim() || undefined,
        address: address.trim(),
        inquiryType,
        estimatedCapacityKw: parsedCap,
        propertyType: customerType,
        requirements: resolvedNotes,
        source: 'FIELD_VISIT',
      });

      resetForm();
      setSuccessMessage(`Lead ${created.leadNumber} saved successfully.`);

      redirectTimerRef.current = setTimeout(() => {
        router.push(`/(salesperson)/leads/${created.id}` as any);
      }, 300);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to save customer lead.';
      setGeneralError(message);

      if (
        message.toLowerCase().includes('mobile') ||
        message.toLowerCase().includes('phone') ||
        message.toLowerCase().includes('already exists')
      ) {
        setFieldErrors((prev) => ({ ...prev, phoneNumber: message }));
      }
    } finally {
      submittingLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenWrapper scrollable contentContainerStyle={styles.scrollContent}>
      <View style={styles.headerBlock}>
        <Text style={styles.pageTitle}>Add Lead</Text>
        <Text style={styles.pageSubtitle}>
          Enter customer details to create a new enquiry
        </Text>
      </View>

      {generalError ? (
        <View style={styles.errorBanner} accessibilityRole="alert">
          <Ionicons name="alert-circle-outline" size={18} color="#B42318" />
          <Text style={styles.errorBannerText}>{generalError}</Text>
        </View>
      ) : null}

      {successMessage ? (
        <View style={styles.successBanner} accessibilityRole="alert">
          <Ionicons name="checkmark-circle-outline" size={18} color="#027A48" />
          <Text style={styles.successBannerText}>{successMessage}</Text>
        </View>
      ) : null}

      {/* Section A: Customer Details */}
      <AppCard variant="elevated" style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Customer Details</Text>

        <AppInput
          label="Customer Name *"
          placeholder="e.g., Siddharth Hegde"
          value={customerName}
          onChangeText={(v) => {
            setCustomerName(v);
            clearFieldError('customerName');
          }}
          error={fieldErrors.customerName}
          autoCapitalize="words"
          returnKeyType="next"
          editable={!isSubmitting}
          inputStyle={styles.inputText}
        />

        <AppInput
          label="Phone Number *"
          placeholder="e.g., 9844177234"
          keyboardType="phone-pad"
          value={phoneNumber}
          onChangeText={(v) => {
            setPhoneNumber(v);
            clearFieldError('phoneNumber');
          }}
          error={fieldErrors.phoneNumber}
          returnKeyType="next"
          editable={!isSubmitting}
          inputStyle={styles.inputText}
        />

        <AppInput
          label="Email (Optional)"
          placeholder="e.g., customer@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          value={email}
          onChangeText={(v) => {
            setEmail(v);
            clearFieldError('email');
          }}
          error={fieldErrors.email}
          returnKeyType="next"
          editable={!isSubmitting}
          inputStyle={styles.inputText}
        />

        <AppInput
          label="Location / Address *"
          placeholder="House/Plot, Street, Area, City"
          value={address}
          onChangeText={(v) => {
            setAddress(v);
            clearFieldError('address');
          }}
          error={fieldErrors.address}
          returnKeyType="next"
          editable={!isSubmitting}
          containerStyle={styles.lastFieldContainer}
          inputStyle={styles.inputText}
        />
      </AppCard>

      {/* Section B: Solar Requirement */}
      <AppCard variant="elevated" style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Solar Requirement</Text>

        <Text style={styles.fieldLabel}>Customer Type</Text>
        <View style={styles.segmentedRow}>
          {CUSTOMER_TYPE_OPTIONS.map((opt) => {
            const active = customerType === opt.value;
            return (
              <TouchableOpacity
                key={opt.value}
                style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                onPress={() => setCustomerType(opt.value)}
                disabled={isSubmitting}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text
                  style={[
                    styles.segmentText,
                    active && styles.segmentTextActive,
                  ]}
                  numberOfLines={1}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <AppInput
          label="System Capacity (kW, Optional)"
          placeholder="e.g., 5.0"
          keyboardType="decimal-pad"
          value={capacityText}
          onChangeText={(v) => {
            setCapacityText(v);
            clearFieldError('capacityText');
          }}
          error={fieldErrors.capacityText}
          returnKeyType="next"
          editable={!isSubmitting}
          inputStyle={styles.inputText}
        />

        <Text style={styles.fieldLabel}>Requirement / Notes (Optional)</Text>
        <TextInput
          style={styles.multilineBox}
          placeholder="Roof details, power backup, or enquiry notes..."
          placeholderTextColor={colors.text.muted}
          value={notes}
          onChangeText={(v) => {
            setNotes(v);
            if (generalError) setGeneralError(null);
          }}
          multiline
          textAlignVertical="top"
          returnKeyType="done"
          editable={!isSubmitting}
        />
      </AppCard>

      <FieldButton
        title="Save Lead"
        variant="navy"
        onPress={handleSubmit}
        isLoading={isSubmitting}
        disabled={isSubmitting}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: fieldLayout.screenPadding,
    paddingTop: spacing.sm,
    paddingBottom: 40,
    backgroundColor: colors.background,
  },
  headerBlock: {
    marginTop: spacing.xxs,
    marginBottom: spacing.md,
  },
  pageTitle: {
    ...fieldTypography.pageTitle,
  },
  pageSubtitle: {
    ...fieldTypography.pageSubtitle,
    marginTop: 2,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.feedback.errorBg,
    borderWidth: 1,
    borderColor: colors.feedback.errorBorder,
    borderRadius: borderRadius.medium,
    padding: 12,
    marginBottom: spacing.md,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: '#B42318',
    lineHeight: 18,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.feedback.successBg,
    borderWidth: 1,
    borderColor: colors.feedback.successBorder,
    borderRadius: borderRadius.medium,
    padding: 12,
    marginBottom: spacing.md,
  },
  successBannerText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: '#027A48',
    lineHeight: 18,
  },
  sectionCard: {
    marginBottom: spacing.md,
    borderRadius: fieldLayout.cardRadius,
    padding: fieldLayout.cardPadding,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.surface,
    ...fieldCardShadow,
  },
  sectionTitle: {
    ...fieldTypography.sectionTitle,
    color: colors.navy[800],
    marginBottom: spacing.sm + 4,
  },
  inputText: {
    fontSize: 14,
  },
  lastFieldContainer: {
    marginBottom: 0,
  },
  fieldLabel: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 6,
  },
  segmentedRow: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
    marginBottom: spacing.md,
  },
  segmentBtn: {
    flex: 1,
    height: 44,
    borderRadius: borderRadius.medium,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  segmentBtnActive: {
    backgroundColor: colors.navy[800],
    borderColor: colors.navy[800],
  },
  segmentText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  segmentTextActive: {
    color: colors.white,
    fontWeight: '700',
  },
  multilineBox: {
    borderWidth: 1.5,
    borderColor: colors.border.default,
    borderRadius: borderRadius.medium,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    minHeight: 88,
    fontSize: 14,
    color: colors.text.primary,
    backgroundColor: colors.surface,
    marginBottom: 0,
  },
});
