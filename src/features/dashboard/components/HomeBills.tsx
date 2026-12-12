import { LabeledButton } from '@/components/ui/ActionButton';
import { DormlyColors as colors, DormlyTypography } from '@/theme/theme';
import SectionCard from '@/components/ui/SectionCard';
import SemanticBadge from '@/components/ui/SemanticBadge';
import type { StudentInvoice } from '@/features/invoices/student-invoice.types';
import { homeInvoiceSummary } from '@/features/dashboard/student-home.utils';
import { formatVnd, serviceLabel } from '@/features/account/student-services.utils';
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
    return (
        <View className="gap-dormly-12">
            <View className="flex-row flex-wrap items-center justify-between gap-dormly-8">
                <Text
                    accessibilityRole="header"
                    className="text-dormly-section font-bold text-dormly-text-primary"
                >
                    Bills & deadlines
                </Text>
                <LabeledButton
                    colorStyle="ghost"
                    colorFamily="blue"
                    size="compact"
                    accessibilityRole="button"
                    onPress={() => router.push('/student/services/invoices')}
                    className="justify-center"
                >
                    {({ label: renderLabel }) => (
                        <>
                            {renderLabel({
                                className: 'text-dormly-supporting',
                                children: <>View all</>,
                            })}
                        </>
                    )}
                </LabeledButton>
            </View>
            <SectionCard
                variant="grouped"
                style={{ padding: 0, overflow: 'hidden' }}
            >
                {query.isError || query.isPending || !summary ? (
                    <View className="px-dormly-screen">
                        <HomeQueryFeedback
                            variant="everyday"
                            error={query.isError}
                            label="invoices"
                            retry={query.refetch}
                        />
                    </View>
                ) : next ? (
                    <>
                        <View className="flex-row flex-wrap items-center justify-between gap-dormly-12 bg-dormly-status-info px-dormly-screen py-dormly-16">
                            <View className="flex-row items-center gap-dormly-8">
                                <Ionicons
                                    name="receipt-outline"
                                    size={20}
                                    color={colors.action.primary}
                                />
                                <Text className="text-dormly-supporting font-semibold text-dormly-status-on-info">
                                    {summary.count} unpaid
                                </Text>
                            </View>
                            <Text
                                style={[
                                    DormlyTypography.numeric,
                                    {
                                        color: colors.text.primary,
                                        flexShrink: 1,
                                    },
                                ]}
                            >
                                {formatVnd(summary.total)}
                            </Text>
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
                            className="gap-dormly-12 p-dormly-card"
                        >
                            <View className="flex-row flex-wrap items-center justify-between gap-dormly-8">
                                <Text className="min-w-0 flex-1 text-dormly-body font-bold text-dormly-text-primary">
                                    {serviceLabel(next.feeCategory)}
                                </Text>
                                <SemanticBadge
                                    label={
                                        invoiceStatus(next, now) === 'OVERDUE'
                                            ? 'Overdue'
                                            : 'Unpaid'
                                    }
                                    tone={
                                        invoiceStatus(next, now) === 'OVERDUE'
                                            ? 'danger'
                                            : 'warning'
                                    }
                                />
                            </View>
                            <View className="flex-row flex-wrap items-center justify-between gap-dormly-8">
                                <Text className="text-dormly-supporting text-dormly-text-secondary">
                                    {next.dueDate &&
                                    Number.isFinite(Date.parse(next.dueDate))
                                        ? `Due ${new Date(next.dueDate).toLocaleDateString()}`
                                        : 'Due date not provided'}
                                </Text>
                                <Text
                                    style={{ flexShrink: 1, maxWidth: '100%' }}
                                    className="text-dormly-supporting font-semibold text-dormly-text-primary"
                                >
                                    {formatVnd(next.amount)}
                                </Text>
                            </View>
                            <View className="flex-row items-center justify-between border-t border-dormly-border-decorative pt-dormly-12">
                                <Text className="text-dormly-supporting font-semibold text-dormly-action-on-secondary">
                                    View invoice
                                </Text>
                                <Ionicons
                                    name="arrow-forward"
                                    size={19}
                                    color={colors.action.primary}
                                />
                            </View>
                        </TouchableOpacity>
                        {summary.overdue > 0 && (
                            <Text className="px-dormly-screen pb-4 text-dormly-caption text-dormly-status-on-danger">
                                {summary.overdue} overdue{' '}
                                {summary.overdue === 1 ? 'invoice' : 'invoices'}
                            </Text>
                        )}
                    </>
                ) : (
                    <View className="flex-row items-center gap-dormly-12 p-dormly-card">
                        <View className="h-[48px] w-[48px] items-center justify-center rounded-full bg-emerald-50">
                            <Ionicons
                                name="checkmark-done-outline"
                                size={23}
                                color={colors.status.onSuccess}
                            />
                        </View>
                        <View className="flex-1 gap-dormly-4">
                            <Text className="text-dormly-body font-semibold text-dormly-text-primary">
                                Nothing due
                            </Text>
                            <Text className="text-dormly-supporting text-dormly-text-secondary">
                                No unpaid invoices right now.
                            </Text>
                        </View>
                    </View>
                )}
            </SectionCard>
        </View>
    );
}
