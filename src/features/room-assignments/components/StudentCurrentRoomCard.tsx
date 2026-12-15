import { LabeledButton } from '@/components/ui/ActionButton';
import SectionCard from '@/components/ui/SectionCard';
import { FactDivider } from '@/components/data-display/DetailFacts';
import { useStudentServiceQuery } from '@/features/account/hooks/useStudentServiceQuery';
import { formatVnd } from '@/features/account/student-services.utils';
import { roomBillingTotal } from '@/features/invoices/invoice-billing.utils';
import { localBillingMonth } from '@/features/invoices/invoice-management.utils';
import { invoiceKeys } from '@/features/invoices/invoices.keys';
import { getMyInvoices } from '@/features/invoices/student-invoice.api';
import type { StudentRoomOverview } from '@/features/rooms/room.types';
import { DormlyColors as colors } from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

const styles = StyleSheet.create({
    flexibleContent: {
        flexBasis: 0,
        flexGrow: 1,
        flexShrink: 1,
        minWidth: 0,
    },
    billingColumn: {
        flexGrow: 1.2,
    },
    doorTile: {
        width: 60,
        height: 60,
        flexShrink: 0,
    },
    billingAmount: {
        color: '#087835',
    },
});

export default function StudentCurrentRoomCard({
    room, occupancy, loading, error, onOpenStay,
}: {
    room?: StudentRoomOverview;
    occupancy?: number;
    loading: boolean;
    error: boolean;
    onOpenStay: () => void;
}) {
    const { width, fontScale } = useWindowDimensions();
    const stackHeader = width < 390 || fontScale > 1.3;
    const stackMetrics = width < 360 || fontScale > 1.3;
    const invoices = useStudentServiceQuery(invoiceKeys.studentList, getMyInvoices);
    const assignmentId = room?.hasCurrentRoom ? room.assignmentId : undefined;
    const total = assignmentId && invoices.data
        ? roomBillingTotal(invoices.data, assignmentId, localBillingMonth())
        : null;
    const billing = loading || (assignmentId && invoices.isPending)
        ? 'Loading…'
        : error || (assignmentId && (invoices.isError || !invoices.data))
            ? 'Unavailable'
            : !assignmentId ? (room?.hasCurrentRoom ? 'Unavailable' : 'No current stay')
                : total === null ? 'No invoice yet'
                    : Number.isFinite(total) ? formatVnd(total) : 'Unavailable';
    const hasTotal = Boolean(assignmentId && invoices.isSuccess && !error && !loading && total !== null && Number.isFinite(total));

    return (
        <SectionCard
            variant="elevated"
            className="mx-4 mt-2 gap-dormly-12 border border-dormly-border-decorative"
            style={{ padding: 12 }}
        >
            <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="absolute inset-0 items-end overflow-hidden rounded-dormly-card">
                <Svg width="36%" height={48} viewBox="0 0 150 48" preserveAspectRatio="none">
                    <Defs>
                        <LinearGradient id="roomWave" x1="0%" y1="100%" x2="100%" y2="0%">
                            <Stop offset={0} stopColor={colors.status.info} />
                            <Stop offset={1} stopColor={colors.action.secondary} />
                        </LinearGradient>
                    </Defs>
                    <Path d="M0 0H150V47C96 54 69 9 0 0Z" fill="url(#roomWave)" />
                </Svg>
            </View>
            <View className={`gap-dormly-12 ${stackHeader ? '' : 'flex-row items-center'}`}>
                <View className="flex-row items-center gap-dormly-8" style={stackHeader ? undefined : styles.flexibleContent}>
                    <View className="items-center justify-center rounded-dormly-card bg-dormly-action-secondary" style={styles.doorTile}>
                        <Image
                            source={require('@/assets/icons/door-icon.png')}
                            style={{ width: 44, height: 44 }}
                            contentFit="contain"
                            accessible={false}
                        />
                    </View>
                    <FactDivider stacked={false} style={{ marginVertical: 4 }} />
                    <View className="items-start gap-dormly-4" style={styles.flexibleContent}>
                        <View className="rounded-full bg-dormly-action-secondary px-dormly-8 py-dormly-4">
                            <Text className="text-[12px] leading-[16px] font-semibold text-dormly-action-on-secondary">
                                Current Room
                            </Text>
                        </View>
                        <Text selectable accessibilityRole="header" className="text-[16px] leading-[22px] font-bold text-dormly-text-primary">
                            {room?.roomName ?? (loading ? 'Loading…' : error ? 'Room unavailable' : 'No room assigned')}
                        </Text>
                        <Text selectable className="text-[12px] leading-[16px] font-medium text-dormly-text-secondary">
                            Floor {room?.floor ?? '–'} · Block {room?.block ?? '–'}
                        </Text>
                    </View>
                </View>
                <LabeledButton
                    size="standard"
                    colorStyle="outline"
                    colorFamily="blue"
                    accessibilityLabel="Stay & contract"
                    onPress={onOpenStay}
                    style={{ alignSelf: stackHeader ? 'flex-end' : 'center', maxWidth: '100%' }}
                    className="flex-row items-center gap-dormly-8"
                >
                    {({ label, icon }) => (
                        <>
                            {icon((color) => <Ionicons name="document-text-outline" size={18} color={color} />)}
                            {label({ children: 'Stay & contract', style: { flexShrink: 1 } })}
                        </>
                    )}
                </LabeledButton>
            </View>
            <FactDivider stacked />
            <View className={`gap-dormly-12 ${stackMetrics ? '' : 'flex-row'}`}>
                <View className="flex-row items-center gap-dormly-8" style={stackMetrics ? undefined : styles.flexibleContent}>
                    <View className="h-[36px] w-[36px] shrink-0 items-center justify-center rounded-dormly-control bg-dormly-status-info">
                        <Ionicons name="people" size={20} color={colors.action.primary} accessible={false} />
                    </View>
                    <View className="gap-dormly-4" style={styles.flexibleContent}>
                        <Text className="text-[13px] leading-[18px] font-semibold text-dormly-text-secondary">Occupancy</Text>
                        <Text selectable className="text-[18px] leading-[24px] font-bold tabular-nums text-dormly-text-secondary">
                            <Text className="text-dormly-action-primary">{occupancy ?? '–'}</Text> / {room?.capacity ?? '–'}
                        </Text>
                    </View>
                </View>
                <FactDivider stacked={stackMetrics} />
                <View
                    className="flex-row items-center gap-dormly-8"
                    style={stackMetrics ? undefined : [styles.flexibleContent, styles.billingColumn]}
                >
                    <View className="h-[36px] w-[36px] shrink-0 items-center justify-center rounded-dormly-control bg-dormly-status-success">
                        <Ionicons name="logo-usd" size={20} color="#559A37" accessible={false} />
                    </View>
                    <View className="gap-dormly-4" style={styles.flexibleContent}>
                        <Text className="text-[13px] leading-[18px] text-dormly-text-secondary">
                            <Text className="font-semibold">Billing</Text> (this period)
                        </Text>
                        <Text
                            selectable
                            className={hasTotal ? 'text-[18px] leading-[24px] font-bold tabular-nums' : 'text-[12px] leading-[16px] font-medium text-dormly-text-secondary'}
                            style={hasTotal ? styles.billingAmount : undefined}
                        >
                            {billing}
                        </Text>
                    </View>
                </View>
            </View>
        </SectionCard>
    );
}
