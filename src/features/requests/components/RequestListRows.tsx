import type { ManagerTicket } from '@/features/tickets/manager-ticket.api';
import type { ManagerTransfer } from '@/features/transfers/manager-transfer.api';
import DomainStatusBadge, {
    domainBadgeDisplay,
} from '@/components/data-display/DomainStatusBadge';
import {
    DormlyColors as colors,
    DormlyRadius,
    DormlySpacing,
    DormlyTypography,
} from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

/** Domain content stays separate; this wrapper owns only the navigation surface. */
function RequestRow({
    label,
    onPress,
    isLast,
    children,
    tone = 'blue',
}: {
    label: string;
    onPress: () => void;
    isLast: boolean;
    children: ReactNode;
    tone?: 'blue' | 'orange';
}) {
    const [focused, setFocused] = useState(false);
    return (
        <Pressable
            cssInterop={false}
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={onPress}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={({ pressed }) => ({
                minHeight: 48,
                overflow: 'hidden',
                borderRadius: DormlyRadius.card,
                padding: DormlySpacing[16],
                gap: DormlySpacing[8],
                backgroundColor: pressed
                    ? tone === 'orange'
                        ? '#FFF7ED'
                        : colors.action.secondary
                    : colors.surface.default,
                borderBottomWidth: isLast ? 0 : 1,
                borderBottomColor: colors.border.decorative,
                outlineWidth: focused ? 2 : 0,
                outlineOffset: -2,
                outlineColor: colors.focus.ring,
                outlineStyle: 'solid',
            })}
        >
            {children}
        </Pressable>
    );
}

export function TicketRequestRow({
    item,
    isLast,
}: {
    item: ManagerTicket;
    isLast: boolean;
}) {
    const router = useRouter();
    return (
        <RequestRow
            tone="orange"
            isLast={isLast}
            label={`Open ticket ${item.code}, ${item.title}, ${domainBadgeDisplay('ticket', item.status).label}, priority ${domainBadgeDisplay('ticketPriority', item.priority).label}, ${formatLabel(item.category)}, Reporter: ${item.reporterName || 'Dorm resident'}, ${formatDate(item.createdAt)}`}
            onPress={() =>
                router.push({
                    pathname: '/operations/ticket/[id]',
                    params: { id: item.id },
                })
            }
        >
            <Svg
                pointerEvents="none"
                accessible={false}
                style={{ position: 'absolute', top: 0, bottom: 0, left: 0 }}
                width={88}
                height="100%"
                viewBox="0 0 88 160"
                preserveAspectRatio="none"
            >
                <Path
                    d="M0 0H88C65 31 93 82 45 103C22 113 9 133 0 160Z"
                    fill="#FFF7ED"
                />
                <Path
                    d="M0 100C27 78 70 107 78 48C85 104 37 108 0 151Z"
                    fill="#FFEDD5"
                />
                <Path
                    d="M0 126C27 101 55 115 68 92C57 123 20 130 0 160Z"
                    fill="#FED7AA"
                />
            </Svg>
            <View className="flex-row items-start gap-dormly-16">
                <View
                    style={{
                        width: 48,
                        minHeight: 48,
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <Ionicons
                        name="ticket-outline"
                        size={28}
                        color="#C2410C"
                        accessible={false}
                    />
                </View>
                <View className="min-w-0 flex-1 gap-dormly-4">
                    <View className="flex-row items-start gap-dormly-8">
                        <Text
                            style={[
                                DormlyTypography.body,
                                {
                                    color: colors.text.primary,
                                    fontWeight: '700',
                                    flex: 1,
                                    minWidth: 0,
                                },
                            ]}
                        >
                            {item.title}
                        </Text>
                        <Ionicons
                            name="chevron-forward"
                            size={20}
                            color={colors.text.secondary}
                            accessible={false}
                        />
                    </View>
                    <Text
                        style={[
                            DormlyTypography.caption,
                            { color: '#9A3412', fontWeight: '600' },
                        ]}
                    >
                        {item.code} · {formatLabel(item.category)}
                    </Text>
                    <View className="flex-row flex-wrap gap-dormly-8">
                        <DomainStatusBadge
                            domain="ticket"
                            value={item.status}
                        />
                        <DomainStatusBadge
                            domain="ticketPriority"
                            value={item.priority}
                        />
                    </View>
                </View>
            </View>
            <View
                style={{
                    marginLeft: 64,
                    borderTopWidth: 1,
                    borderTopColor: colors.border.decorative,
                    paddingTop: DormlySpacing[8],
                }}
                className="flex-row flex-wrap items-start justify-between gap-dormly-8"
            >
                <Text
                    style={[
                        DormlyTypography.caption,
                        { color: colors.text.secondary, flexShrink: 1 },
                    ]}
                >
                    Reporter: {item.reporterName || 'Dorm resident'}
                </Text>
                <Text
                    style={[
                        DormlyTypography.caption,
                        { color: colors.text.muted },
                    ]}
                >
                    {formatDate(item.createdAt)}
                </Text>
            </View>
        </RequestRow>
    );
}

export function TransferRequestRow({
    item,
    isLast,
}: {
    item: ManagerTransfer;
    isLast: boolean;
}) {
    const router = useRouter();
    return (
        <RequestRow
            isLast={isLast}
            label={`Review room transfer ${item.id.slice(0, 8)}, ${domainBadgeDisplay('transfer', item.status).label}, ${item.reason}, Requested ${formatDate(item.createdAt)}`}
            onPress={() =>
                router.push({
                    pathname: '/operations/details/transfer/[id]',
                    params: { id: item.id },
                })
            }
        >
            <View className="flex-row items-start gap-dormly-8">
                <Text
                    style={[
                        DormlyTypography.body,
                        {
                            color: colors.text.primary,
                            fontWeight: '600',
                            flex: 1,
                            minWidth: 0,
                        },
                    ]}
                >
                    Room transfer request
                </Text>
                <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={colors.text.secondary}
                    accessible={false}
                />
            </View>
            <View className="flex-row flex-wrap items-center justify-between gap-dormly-8">
                <Text
                    style={[
                        DormlyTypography.caption,
                        { color: colors.action.onSecondary },
                    ]}
                >
                    {item.id.slice(0, 8).toUpperCase()}
                </Text>
                <DomainStatusBadge domain="transfer" value={item.status} />
            </View>
            <Text
                style={[
                    DormlyTypography.supporting,
                    { color: colors.text.secondary },
                ]}
            >
                {item.reason}
            </Text>
            <Text
                style={[DormlyTypography.caption, { color: colors.text.muted }]}
            >
                Requested {formatDate(item.createdAt)}
            </Text>
        </RequestRow>
    );
}
export function formatLabel(value: string) {
    return value
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}
function formatDate(value?: string | null) {
    return value
        ? new Intl.DateTimeFormat('en', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
          }).format(new Date(value))
        : 'No date';
}
