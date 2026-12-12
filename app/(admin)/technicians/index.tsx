import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../../components/common/ScreenWrapper';
import { AppCard } from '../../../components/ui/AppCard';
import { AppAvatar } from '../../../components/ui/AppAvatar';
import { LoadingView } from '../../../components/ui/LoadingState';
import { ErrorView } from '../../../components/ui/ErrorState';
import { EmptyState } from '../../../components/ui/EmptyState';
import {
  AdminFilterChips,
  AdminSearchBar,
  FilterChipOption,
} from '../../../components/admin/AdminControls';
import { AdminTokenPill } from '../../../components/admin/AdminTokenPill';
import { adminService } from '../../../services/admin/adminService';
import { AdminTechnician, TechnicianAvailability } from '../../../types/admin';
import { getTechnicianAvailabilityMeta } from '../../../utils/formatters';
import { colors } from '../../../constants/colors';
import { borderRadius, spacing } from '../../../constants/theme';

type AvailabilityFilter = TechnicianAvailability | 'ALL';

export default function AdminTechniciansListScreen() {
  const router = useRouter();

  const [technicians, setTechnicians] = useState<AdminTechnician[]>([]);
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const loadTechnicians = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    setError(false);
    try {
      const data = await adminService.getTechnicians();
      setTechnicians(data);
    } catch {
      setError(true);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    adminService
      .getTechnicians()
      .then((data) => {
        if (active) {
          setTechnicians(data);
          setError(false);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setError(true);
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      adminService
        .getTechnicians()
        .then(setTechnicians)
        .catch(() => {});
    }, [])
  );

  const counts = useMemo(() => {
    const map: Record<AvailabilityFilter, number> = {
      ALL: technicians.length,
      AVAILABLE: 0,
      ON_SITE: 0,
      BUSY: 0,
      OFF_DUTY: 0,
    };
    technicians.forEach((t) => {
      map[t.availability] += 1;
    });
    return map;
  }, [technicians]);

  const filterOptions: FilterChipOption<AvailabilityFilter>[] = [
    { label: 'All', value: 'ALL', count: counts.ALL },
    { label: 'Available', value: 'AVAILABLE', count: counts.AVAILABLE },
    { label: 'On Site', value: 'ON_SITE', count: counts.ON_SITE },
    { label: 'Busy', value: 'BUSY', count: counts.BUSY },
    { label: 'Off Duty', value: 'OFF_DUTY', count: counts.OFF_DUTY },
  ];

  const filteredTechnicians = useMemo(() => {
    return technicians.filter((tech) => {
      if (availabilityFilter !== 'ALL' && tech.availability !== availabilityFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          tech.name.toLowerCase().includes(q) ||
          (tech.specialization || '').toLowerCase().includes(q) ||
          tech.serviceZone.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [technicians, availabilityFilter, searchQuery]);

  if (isLoading && technicians.length === 0) {
    return <LoadingView message="Loading technicians..." color="navy" />;
  }

  if (error && technicians.length === 0) {
    return (
      <ErrorView
        message="Unable to load technician roster."
        onRetry={() => loadTechnicians(false)}
      />
    );
  }

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      <Text style={styles.pageTitle}>Technicians</Text>
      <Text style={styles.pageSubtitle}>
        Monitor field availability, workload & daily service reports.
      </Text>

      <AdminSearchBar
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search technician, specialty, or zone..."
      />

      <AdminFilterChips
        options={filterOptions}
        selectedValue={availabilityFilter}
        onSelect={setAvailabilityFilter}
      />
    </View>
  );

  return (
    <ScreenWrapper disableContentPadding style={styles.screen}>
      <FlatList
        data={filteredTechnicians}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const availMeta = getTechnicianAvailabilityMeta(item.availability);
          const loadPct = Math.min(
            100,
            Math.round((item.activeTicketsCount / Math.max(item.maxCapacity, 1)) * 100)
          );

          return (
            <AppCard
              variant="elevated"
              style={styles.card}
              onPress={() => router.push(`/(admin)/technicians/${item.id}` as any)}
            >
              <View style={styles.cardTopRow}>
                <AppAvatar name={item.name} url={item.avatarUrl} size={48} variant="navy" />
                <View style={styles.infoCol}>
                  <View style={styles.nameRow}>
                    <Text style={styles.techName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <AdminTokenPill token={availMeta} size="sm" />
                  </View>
                  <Text style={styles.techSpec} numberOfLines={1}>
                    {item.specialization || 'Solar PV Technician'}
                  </Text>
                  <View style={styles.zoneRow}>
                    <Ionicons
                      name="location-outline"
                      size={12}
                      color={colors.text.muted}
                    />
                    <Text style={styles.zoneText} numberOfLines={1}>
                      {item.serviceZone}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Workload Bar */}
              <View style={styles.workloadBox}>
                <View style={styles.workloadLabelRow}>
                  <Text style={styles.workloadLabel}>
                    Active Workload: {item.activeTicketsCount} / {item.maxCapacity} tickets
                  </Text>
                  <Text style={styles.workloadPct}>{loadPct}%</Text>
                </View>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${loadPct}%`,
                        backgroundColor:
                          loadPct >= 80 ? colors.feedback.warning : colors.navy[800],
                      },
                    ]}
                  />
                </View>
              </View>

              {/* Stats Footer */}
              <View style={styles.footerRow}>
                <View style={styles.statPill}>
                  <Ionicons
                    name="checkmark-done-outline"
                    size={13}
                    color={colors.feedback.success}
                  />
                  <Text style={styles.statText}>{item.completedJobsCount} Completed</Text>
                </View>
                <View style={styles.statPill}>
                  <Ionicons name="star" size={12} color={colors.gold[600]} />
                  <Text style={styles.statText}>
                    {item.rating?.toFixed(1) || '4.7'}
                  </Text>
                </View>
                <View style={styles.viewLink}>
                  <Text style={styles.viewLinkText}>Profile & Reports</Text>
                  <Ionicons name="chevron-forward" size={14} color={colors.navy[800]} />
                </View>
              </View>
            </AppCard>
          );
        }}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <EmptyState
            icon="construct-outline"
            title="No Technicians Found"
            description="No technicians match your current filter or search query."
            actionTitle="Show All"
            onAction={() => {
              setAvailabilityFilter('ALL');
              setSearchQuery('');
            }}
          />
        }
        contentContainerStyle={styles.listContent}
        refreshing={isRefreshing}
        onRefresh={() => loadTechnicians(true)}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing['4xl'],
    flexGrow: 1,
  },
  headerBlock: {
    marginBottom: spacing.xs,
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
    marginBottom: spacing.sm + 2,
  },
  card: {
    marginBottom: spacing.sm + 2,
    padding: spacing.md,
    borderRadius: borderRadius.large,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    marginBottom: spacing.sm + 2,
  },
  infoCol: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  techName: {
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.navy[800],
    flex: 1,
  },
  techSpec: {
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 2,
  },
  zoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  zoneText: {
    fontSize: 11.5,
    color: colors.text.muted,
    flex: 1,
  },
  workloadBox: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.medium,
    padding: spacing.xs + 2,
    marginBottom: spacing.sm,
  },
  workloadLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  workloadLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.text.primary,
  },
  workloadPct: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.border.default,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  viewLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.navy[800],
  },
});
