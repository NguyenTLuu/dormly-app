import { transferExecutionLabel } from '@/features/transfers/transfer-review.utils';
import type { StudentTransfer } from '@/features/transfers/transfer.types';
import DomainStatusBadge, { domainBadgeDisplay } from '@/components/data-display/DomainStatusBadge';
import {
    DormlyColors,
    DormlySpacing,
    DormlyRadius,
    DormlyTypography,
} from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import type { ReactNode } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

const requestedDate = new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
});

type TransferCardItem = Pick<StudentTransfer, 'id' | 'reason' | 'status' | 'createdAt' | 'executionStatus'>;

export default function TransferRequestCard({ item, onPress, accessibilityLabel, statusBadge, reviewNote }: {
    item: TransferCardItem;
    onPress: () => void;
    accessibilityLabel?: string;
    statusBadge?: ReactNode;
    reviewNote?: string | null;
}) {
    const execution = transferExecutionLabel(item);
    const code = item.id.slice(0, 8);
    const status = domainBadgeDisplay('transfer', item.status).label;
    return (
        <TouchableOpacity
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? `Open room transfer ${code}, ${status}, ${item.reason}${execution ? `, ${execution}` : ''}`}
            activeOpacity={0.75}
            style={{
                borderWidth: 1,
                borderColor: DormlyColors.action.secondary,
                borderRadius: DormlyRadius.card,
                backgroundColor: DormlyColors.surface.default,
                boxShadow: '0px 2px 8px rgba(29, 78, 216, 0.08)',
            }}
        >
            <View
                style={{ overflow: 'hidden', borderRadius: DormlyRadius.card }}
            >
                <Svg
                    pointerEvents="none"
                    accessible={false}
                    style={{ position: 'absolute', right: 0, top: 0 }}
                    width={180}
                    height={44}
                    viewBox="0 0 180 44"
                >
                    <Path
                        d="M0 0H180V39C138 7 109 28 72 12C50 3 29 0 0 0Z"
                        fill={DormlyColors.status.info}
                    />
                    <Path d="M77 0H180V23C136 0 121 14 77 0Z" fill={DormlyColors.action.secondary} />
                </Svg>
                <View className="flex-row items-start gap-dormly-12 p-dormly-16">
                    <View
                        style={{
                            width: 48,
                            height: 48,
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: DormlyColors.status.info,
                            borderRadius: DormlyRadius.button,
                        }}
                    >
                        <Ionicons
                            name="swap-horizontal-outline"
                            size={26}
                            color={DormlyColors.action.primary}
                            accessible={false}
                        />
                    </View>
                    <View
                        className="min-w-0 flex-1 gap-dormly-4"
                        style={{
                            borderLeftWidth: 1,
                            borderLeftColor: DormlyColors.action.secondary,
                            paddingLeft: DormlySpacing[12],
                        }}
                    >
                        <View className="flex-row flex-wrap items-start justify-between gap-dormly-8">
                            <Text
                                style={[
                                    DormlyTypography.body,
                                    {
                                        color: DormlyColors.text.primary,
                                        fontWeight: '700',
                                        flexGrow: 1,
                                        flexShrink: 1,
                                    },
                                ]}
                            >
                                Room transfer request
                            </Text>
                            {statusBadge ?? <DomainStatusBadge domain="transfer" value={item.status} />}
                        </View>
                        <Text
                            style={[
                                DormlyTypography.caption,
                                { color: DormlyColors.action.onSecondary, fontWeight: '600' },
                            ]}
                        >
                            {code.toUpperCase()}
                        </Text>
                        <Text
                            style={[
                                DormlyTypography.supporting,
                                { color: DormlyColors.text.secondary },
                            ]}
                        >
                            {item.reason}
                        </Text>
                        {execution ? (
                            <Text className="text-dormly-supporting text-dormly-text-secondary">
                                {execution}
                            </Text>
                        ) : null}
                        {reviewNote ? (
                            <Text className="text-dormly-supporting text-dormly-text-secondary" numberOfLines={2}>
                                {reviewNote}
                            </Text>
                        ) : null}
                    </View>
                </View>
                <View
                    className="flex-row items-center gap-dormly-8 px-dormly-16 py-dormly-8"
                    style={{ backgroundColor: DormlyColors.status.info }}
                >
                    <Ionicons
                        name="calendar-outline"
                        size={16}
                        color={DormlyColors.text.secondary}
                        accessible={false}
                    />
                    <Text
                        style={[
                            DormlyTypography.caption,
                            {
                                color: DormlyColors.text.secondary,
                                flexShrink: 1,
                            },
                        ]}
                    >
                        Requested {formatDate(item.createdAt)}
                    </Text>
                </View>
            </View>
        </TouchableOpacity>
    );
}

function formatDate(value?: string | null) {
    const time = value ? Date.parse(value) : NaN;
    return Number.isFinite(time)
        ? requestedDate.format(time)
        : 'No date';
}
