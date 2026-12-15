import DomainStatusBadge from '@/components/data-display/DomainStatusBadge';
import {
    DormlyColors as colors,
    DormlySpacing,
    DormlyTypography,
} from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

export default function TicketCardContent({
    item,
    categoryLabel,
    children,
}: {
    item: { title: string; code: string; status: string; priority: string };
    categoryLabel: string;
    children: ReactNode;
}) {
    return (
        <>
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
                        {item.code} · {categoryLabel}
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
                {children}
            </View>
        </>
    );
}
