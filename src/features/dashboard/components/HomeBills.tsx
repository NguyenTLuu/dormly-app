import ActionButton from '@/components/ui/ActionButton';
import { DormlyColors as colors, DormlyTypography } from '@/theme/theme';
import SectionCard from '@/components/ui/SectionCard';
import SemanticBadge from '@/components/ui/SemanticBadge';
import type { StudentInvoice } from '@/features/invoices/student-invoice.types';
import { homeInvoiceSummary } from '@/features/dashboard/student-home.utils';
import {
    formatVnd,
    serviceLabel,
} from '@/features/account/student-services.utils';
import { invoiceStatus } from '@/features/invoices/invoice-billing.utils';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Text, TouchableOpacity, View } from 'react-native';
import HomeQueryFeedback, { type HomeQuery } from './HomeQueryFeedback';

export default function HomeBills({
    query,
    now,
}: {
    query: HomeQuery<StudentInvoice[]>;
    now: number;
}) {
    const router = useRouter();
    const summary =
        query.data && !query.isError
            ? homeInvoiceSummary(query.data, now)
            : null;
    const next = summary?.next;
    const hasOverdue = (summary?.overdue ?? 0) > 0;
    const nextIsOverdue = next && invoiceStatus(next, now) === 'OVERDUE';
    const dueDate = next?.dueDate;
    const deadline =
        dueDate && Number.isFinite(Date.parse(dueDate))
            ? `Due ${new Date(dueDate).toLocaleDateString()}`
            : 'Due date not provided';

    return (
        <View className="gap-dormly-8">
            <View className="flex-row flex-wrap items-center justify-between gap-dormly-8">
                <View className="min-w-0 flex-1 flex-row items-center gap-dormly-8">
                    <View className="h-7 w-7 items-center justify-center rounded-lg bg-dormly-action-secondary">
                        <Ionicons
                            name="receipt-outline"
                            size={16}
                            color={colors.action.onSecondary}
                            accessible={false}
                        />
                    </View>
                    <Text
                        accessibilityRole="header"
                        className="min-w-0 flex-1 text-[14px] leading-5 font-semibold text-dormly-text-primary"
                    >
                        Bills & deadlines
                    </Text>
                </View>
                <ActionButton
                    label="View all"
                    accessibilityLabel="View all invoices"
                    colorStyle="ghost"
                    colorFamily="blue"
                    size="compact"
                    onPress={() => router.push('/student/services/invoices')}
                />
            </View>
            <SectionCard
                variant="grouped"
                className="gap-dormly-12"
                style={{ padding: 12 }}
            >
                {query.isError || query.isPending || !summary ? (
                    <HomeQueryFeedback
                        variant="everyday"
                        error={query.isError}
                        label="invoices"
                        retry={query.refetch}
                    />
                ) : next ? (
                    <>
                        <View
                            className="gap-dormly-8 rounded-dormly-control p-dormly-12"
                            style={{
                                backgroundColor: hasOverdue
                                    ? colors.status.danger
                                    : colors.status.info,
                            }}
                        >
                            <View className="flex-row items-start gap-dormly-8">
                                <View className="min-w-0 flex-1 gap-dormly-4">
                                    <Text className="text-[13px] leading-[18px] font-semibold text-dormly-text-secondary">
                                        Total due
                                    </Text>
                                    <Text
                                        style={[
                                            DormlyTypography.numeric,
                                            {
                                                color: hasOverdue
                                                    ? colors.status.onDanger
                                                    : colors.status.onInfo,
                                            },
                                        ]}
                                    >
                                        {formatVnd(summary.total)}
                                    </Text>
                                </View>
                                <View className="h-9 w-9 items-center justify-center rounded-[10px] bg-dormly-surface-default">
                                    <Ionicons
                                        name="wallet-outline"
                                        size={20}
                                        color={
                                            hasOverdue
                                                ? colors.status.onDanger
                                                : colors.status.onInfo
                                        }
                                        accessible={false}
                                    />
                                </View>
                            </View>
                            <View className="flex-row flex-wrap items-center gap-dormly-8">
                                <Text className="shrink text-[12px] leading-4 font-medium text-dormly-text-secondary">
                                    {`${summary.count} unpaid ${summary.count === 1 ? 'invoice' : 'invoices'}`}
                                </Text>
                                {hasOverdue && (
                                    <SemanticBadge
                                        label={`${summary.overdue} overdue`}
                                        tone="danger"
                                        style={{
                                            backgroundColor:
                                                colors.surface.default,
                                        }}
                                    />
                                )}
                            </View>
                        </View>

                        <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityLabel={`View ${serviceLabel(next.feeCategory)} invoice`}
                            onPress={() =>
                                router.push({
                                    pathname: '/student/services/invoices/[id]',
                                    params: { id: next.id },
                                })
                            }
                            activeOpacity={0.7}
                            className="min-h-[48px] gap-dormly-8 rounded-dormly-control border border-dormly-border-decorative p-dormly-12"
                        >
                            <View className="flex-row items-start gap-dormly-8">
                                <View className="min-w-0 flex-1 gap-dormly-4">
                                    <Text className="text-[14px] leading-5 font-semibold text-dormly-text-primary">
                                        {serviceLabel(next.feeCategory)}
                                    </Text>
                                    <Text className="text-[13px] leading-[18px] font-semibold text-dormly-text-primary">
                                        {formatVnd(next.amount)}
                                    </Text>
                                </View>
                                <Ionicons
                                    name="chevron-forward"
                                    size={16}
                                    color={colors.text.muted}
                                    accessible={false}
                                />
                            </View>
                            <View className="flex-row flex-wrap items-center gap-dormly-8 rounded-lg bg-dormly-surface-subtle p-dormly-8">
                                <View className="min-w-0 flex-1 flex-row items-center gap-dormly-4">
                                    <Ionicons
                                        name="calendar-outline"
                                        size={16}
                                        color={colors.text.secondary}
                                        accessible={false}
                                    />
                                    <Text className="min-w-0 flex-1 text-[12px] leading-4 font-medium text-dormly-text-secondary">
                                        {deadline}
                                    </Text>
                                </View>
                                <SemanticBadge
                                    label={nextIsOverdue ? 'Overdue' : 'Unpaid'}
                                    tone={nextIsOverdue ? 'danger' : 'warning'}
                                />
                            </View>
                        </TouchableOpacity>
                    </>
                ) : (
                    <View className="flex-row items-center gap-dormly-8 rounded-dormly-control bg-dormly-status-success p-dormly-12">
                        <View className="h-9 w-9 items-center justify-center rounded-[10px] bg-dormly-surface-default">
                            <Ionicons
                                name="checkmark-circle-outline"
                                size={20}
                                color={colors.status.onSuccess}
                                accessible={false}
                            />
                        </View>
                        <View className="min-w-0 flex-1 gap-dormly-4">
                            <Text className="text-[14px] leading-5 font-semibold text-dormly-status-on-success">
                                Nothing due
                            </Text>
                            <Text className="text-[13px] leading-[18px] text-dormly-text-secondary">
                                No unpaid invoices right now.
                            </Text>
                        </View>
                    </View>
                )}
            </SectionCard>
        </View>
    );
}
