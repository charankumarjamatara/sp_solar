import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../components/common/ScreenWrapper';
import { AppCard } from '../../components/ui/AppCard';
import { AppButton } from '../../components/ui/AppButton';
import { AppInput } from '../../components/ui/AppInput';
import {
  LEAD_SOURCE_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  SOLAR_INQUIRY_TYPES,
} from '../../services/salesperson/mockSalespersonData';
import { salespersonService } from '../../services/salesperson/salespersonService';
import { CustomerLead, LeadSource, PropertyType } from '../../types/admin';
import { colors } from '../../constants/colors';
import { borderRadius, spacing } from '../../constants/theme';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getDateOffsetIso = (days: number): string =>
  new Date(Date.now() + 1000 * 60 * 60 * 24 * days).toISOString().slice(0, 10);

export default function SalespersonAddLeadScreen() {
  const router = useRouter();

  // Customer Information
  const [customerName, setCustomerName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');

  // Solar Requirement
  const [inquiryType, setInquiryType] = useState(SOLAR_INQUIRY_TYPES[0]);
  const [capacityText, setCapacityText] = useState('');
  const [propertyType, setPropertyType] = useState<PropertyType>('RESIDENTIAL');
  const [requirements, setRequirements] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');

  // Lead Information
  const [source, setSource] = useState<LeadSource>('FIELD_VISIT');
  const [nextFollowUpDate, setNextFollowUpDate] = useState(getDateOffsetIso(2));
  const [additionalRemarks, setAdditionalRemarks] = useState('');

  // Validation & submission state
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdLead, setCreatedLead] = useState<CustomerLead | null>(null);

  const resetForm = () => {
    setCustomerName('');
    setPhoneNumber('');
    setEmail('');
    setAddress('');
    setInquiryType(SOLAR_INQUIRY_TYPES[0]);
    setCapacityText('');
    setPropertyType('RESIDENTIAL');
    setRequirements('');
    setAdditionalNotes('');
    setSource('FIELD_VISIT');
    setNextFollowUpDate(getDateOffsetIso(2));
    setAdditionalRemarks('');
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
  };

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (!customerName.trim()) {
      errors.customerName = 'Customer full name is required.';
    }

    const digits = phoneNumber.replace(/\D/g, '');
    if (!phoneNumber.trim()) {
      errors.phoneNumber = 'Mobile number is required.';
    } else if (digits.length < 10 || digits.length > 13) {
      errors.phoneNumber = 'Enter a valid 10-digit mobile number.';
    }

    if (email.trim() && !EMAIL_REGEX.test(email.trim())) {
      errors.email = 'Enter a valid email address.';
    }

    if (!address.trim()) {
      errors.address = 'Location / service address is required.';
    }

    if (!requirements.trim()) {
      errors.requirements = "Describe the customer's solar requirements.";
    }

    if (capacityText.trim()) {
      const cap = parseFloat(capacityText);
      if (isNaN(cap) || cap <= 0) {
        errors.capacityText = 'Estimated capacity must be a positive number.';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setGeneralError(null);
    if (!validate()) return;

    const parsedCap = capacityText.trim() ? parseFloat(capacityText) : undefined;

    setIsSubmitting(true);
    try {
      const created = await salespersonService.createLead({
        customerName: customerName.trim(),
        phoneNumber: phoneNumber.trim(),
        email: email.trim() || undefined,
        address: address.trim(),
        inquiryType,
        estimatedCapacityKw: parsedCap,
        propertyType,
        requirements: requirements.trim(),
        additionalNotes: additionalNotes.trim() || undefined,
        source,
        nextFollowUpDate: nextFollowUpDate.trim() || undefined,
        additionalRemarks: additionalRemarks.trim() || undefined,
      });
      setCreatedLead(created);
      resetForm();
    } catch (err) {
      setGeneralError(
        err instanceof Error ? err.message : 'Unable to submit customer lead.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenWrapper scrollable contentContainerStyle={styles.scrollContent}>
      <View style={styles.headerBlock}>
        <Text style={styles.pageTitle}>Add Customer Lead</Text>
        <Text style={styles.pageSubtitle}>
          Submit a new solar sales lead for tracking and Admin visibility.
        </Text>
      </View>

      {generalError ? (
        <View style={styles.errorBanner} accessibilityRole="alert">
          <Ionicons name="alert-circle-outline" size={18} color="#B42318" />
          <Text style={styles.errorBannerText}>{generalError}</Text>
        </View>
      ) : null}

      {/* 1. Customer Information */}
      <AppCard variant="elevated" style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Ionicons name="person-outline" size={16} color={colors.navy[800]} />
          <Text style={styles.sectionTitle}>Customer Information</Text>
        </View>

        <AppInput
          label="Customer Full Name *"
          placeholder="e.g., Siddharth Hegde"
          value={customerName}
          onChangeText={(v) => {
            setCustomerName(v);
            clearFieldError('customerName');
          }}
          error={fieldErrors.customerName}
        />

        <AppInput
          label="Mobile Number *"
          placeholder="e.g., +91 98441 77234"
          keyboardType="phone-pad"
          value={phoneNumber}
          onChangeText={(v) => {
            setPhoneNumber(v);
            clearFieldError('phoneNumber');
          }}
          error={fieldErrors.phoneNumber}
        />

        <AppInput
          label="Email Address (Optional)"
          placeholder="e.g., customer@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={(v) => {
            setEmail(v);
            clearFieldError('email');
          }}
          error={fieldErrors.email}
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
          containerStyle={{ marginBottom: 0 }}
        />
      </AppCard>

      {/* 2. Solar Requirement */}
      <AppCard variant="elevated" style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Ionicons name="sunny-outline" size={16} color={colors.navy[800]} />
          <Text style={styles.sectionTitle}>Solar Requirement</Text>
        </View>

        <Text style={styles.fieldLabel}>Type of Inquiry *</Text>
        <View style={styles.chipsWrap}>
          {SOLAR_INQUIRY_TYPES.map((item) => {
            const active = inquiryType === item;
            return (
              <TouchableOpacity
                key={item}
                style={[styles.choiceChip, active && styles.choiceChipActive]}
                onPress={() => setInquiryType(item)}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.choiceChipText,
                    active && styles.choiceChipTextActive,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.fieldLabel}>Property Type (Optional)</Text>
        <View style={styles.chipsWrap}>
          {PROPERTY_TYPE_OPTIONS.map((opt) => {
            const active = propertyType === opt.value;
            return (
              <TouchableOpacity
                key={opt.value}
                style={[styles.choiceChip, active && styles.choiceChipActive]}
                onPress={() => setPropertyType(opt.value)}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.choiceChipText,
                    active && styles.choiceChipTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <AppInput
          label="Estimated Solar Capacity (kW, Optional)"
          placeholder="e.g., 8.0"
          keyboardType="decimal-pad"
          value={capacityText}
          onChangeText={(v) => {
            setCapacityText(v);
            clearFieldError('capacityText');
          }}
          error={fieldErrors.capacityText}
        />

        <Text style={styles.fieldLabel}>Customer Requirements *</Text>
        <TextInput
          style={[
            styles.multilineBox,
            Boolean(fieldErrors.requirements) && styles.multilineError,
          ]}
          placeholder="Roof size, monthly electricity bill, backup preference, net-metering needs..."
          placeholderTextColor={colors.text.muted}
          value={requirements}
          onChangeText={(v) => {
            setRequirements(v);
            clearFieldError('requirements');
          }}
          multiline
          textAlignVertical="top"
        />
        {fieldErrors.requirements ? (
          <Text style={styles.inlineError}>{fieldErrors.requirements}</Text>
        ) : null}

        <Text style={styles.fieldLabel}>Additional Notes (Optional)</Text>
        <TextInput
          style={[styles.multilineBox, styles.multilineSmall]}
          placeholder="Shading observations, preferred installation window..."
          placeholderTextColor={colors.text.muted}
          value={additionalNotes}
          onChangeText={setAdditionalNotes}
          multiline
          textAlignVertical="top"
        />
      </AppCard>

      {/* 3. Lead Information */}
      <AppCard variant="elevated" style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Ionicons name="briefcase-outline" size={16} color={colors.navy[800]} />
          <Text style={styles.sectionTitle}>Lead Information</Text>
        </View>

        <Text style={styles.fieldLabel}>Lead Source *</Text>
        <View style={styles.chipsWrap}>
          {LEAD_SOURCE_OPTIONS.map((opt) => {
            const active = source === opt.value;
            return (
              <TouchableOpacity
                key={opt.value}
                style={[styles.choiceChip, active && styles.choiceChipActive]}
                onPress={() => setSource(opt.value)}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.choiceChipText,
                    active && styles.choiceChipTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <AppInput
          label="Follow-Up Date (Optional, YYYY-MM-DD)"
          placeholder="YYYY-MM-DD"
          value={nextFollowUpDate}
          onChangeText={setNextFollowUpDate}
          containerStyle={{ marginBottom: spacing.xs }}
        />

        <View style={styles.dateQuickRow}>
          {[
            { label: 'Today', days: 0 },
            { label: '+2 Days', days: 2 },
            { label: '+1 Week', days: 7 },
          ].map((preset) => (
            <TouchableOpacity
              key={preset.label}
              style={styles.datePresetBtn}
              onPress={() => setNextFollowUpDate(getDateOffsetIso(preset.days))}
            >
              <Text style={styles.datePresetText}>{preset.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.fieldLabel}>Additional Remarks (Optional)</Text>
        <TextInput
          style={[styles.multilineBox, styles.multilineSmall]}
          placeholder="Any special commercial or coordination notes..."
          placeholderTextColor={colors.text.muted}
          value={additionalRemarks}
          onChangeText={setAdditionalRemarks}
          multiline
          textAlignVertical="top"
        />
      </AppCard>

      <AppButton
        title="Submit Customer Lead"
        variant="primary"
        size="lg"
        onPress={handleSubmit}
        isLoading={isSubmitting}
        disabled={isSubmitting}
        fullWidth
      />

      <Text style={styles.mockNote}>
        Submitted leads are stored in the shared session store and become immediately visible in the Operations Admin panel.
      </Text>

      {/* Confirmation Modal */}
      <Modal
        visible={Boolean(createdLead)}
        transparent
        animationType="fade"
        onRequestClose={() => setCreatedLead(null)}
      >
        <View style={styles.modalBackdrop}>
          <AppCard variant="elevated" style={styles.modalCard}>
            <View style={styles.successCircle}>
              <Ionicons
                name="checkmark"
                size={28}
                color={colors.feedback.success}
              />
            </View>
            <Text style={styles.modalTitle}>Lead Submitted</Text>
            <Text style={styles.modalLeadId}>{createdLead?.leadNumber}</Text>
            <Text style={styles.modalBody}>
              Lead for {createdLead?.customerName} has been logged and shared with Operations Admin.
            </Text>
            <View style={styles.modalActions}>
              <AppButton
                title="View Lead"
                variant="outline"
                onPress={() => {
                  const leadId = createdLead?.id;
                  setCreatedLead(null);
                  if (leadId) {
                    router.push(`/(salesperson)/leads/${leadId}` as any);
                  }
                }}
                style={{ flex: 1 }}
              />
              <AppButton
                title="My Leads"
                variant="primary"
                onPress={() => {
                  setCreatedLead(null);
                  router.push('/(salesperson)/leads' as any);
                }}
                style={{ flex: 1 }}
              />
            </View>
          </AppCard>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: spacing['4xl'],
  },
  headerBlock: {
    marginBottom: spacing.md,
  },
  pageTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: colors.navy[800],
    letterSpacing: -0.3,
  },
  pageSubtitle: {
    fontSize: 12.5,
    color: colors.text.secondary,
    marginTop: 2,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: '#FEF3F2',
    borderWidth: 1,
    borderColor: '#FECDCA',
    borderRadius: borderRadius.medium,
    padding: spacing.sm + 2,
    marginBottom: spacing.md,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: '#B42318',
  },
  sectionCard: {
    padding: spacing.md,
    borderRadius: borderRadius.large,
    marginBottom: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.navy[800],
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 6,
    marginTop: spacing.xs,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  choiceChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.surface,
  },
  choiceChipActive: {
    backgroundColor: colors.navy[800],
    borderColor: colors.navy[800],
  },
  choiceChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  choiceChipTextActive: {
    color: colors.white,
    fontWeight: '700',
  },
  multilineBox: {
    borderWidth: 1.5,
    borderColor: colors.border.default,
    borderRadius: borderRadius.medium,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 88,
    fontSize: 14,
    color: colors.text.primary,
    backgroundColor: colors.surface,
    marginBottom: spacing.xs,
  },
  multilineSmall: {
    minHeight: 68,
  },
  multilineError: {
    borderColor: colors.feedback.error,
  },
  inlineError: {
    fontSize: 12,
    color: colors.feedback.error,
    marginBottom: spacing.xs,
  },
  dateQuickRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  datePresetBtn: {
    backgroundColor: colors.navy[50],
    borderWidth: 1,
    borderColor: colors.navy[200],
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
  },
  datePresetText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.navy[800],
  },
  mockNote: {
    fontSize: 11.5,
    color: colors.text.muted,
    textAlign: 'center',
    marginTop: spacing.sm,
    lineHeight: 16,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    padding: spacing.xl,
    borderRadius: borderRadius.extraLarge,
    alignItems: 'center',
  },
  successCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.feedback.successBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm + 2,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.navy[800],
  },
  modalLeadId: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.gold[700],
    marginTop: 2,
    marginBottom: 8,
  },
  modalBody: {
    fontSize: 13,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: spacing.lg,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
  },
});
