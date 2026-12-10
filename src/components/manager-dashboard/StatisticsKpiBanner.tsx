import {
    DormlyColors as colors,
    DormlyTypography as type,
} from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

/** Shared KPI banner using the user-specified Ticket Statistics visual. */
export default function StatisticsKpiBanner({
    value,
    label,
    icon,
    gradientId,
}: {
    value: number;
    label: string;
    icon: ComponentProps<typeof Ionicons>['name'];
    gradientId: string;
}) {
    return (
        <View
            accessible
            accessibilityLabel={`${value} ${label.toLowerCase()}`}
            style={{
                width: '100%',
                minHeight: 60,
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 10,
                overflow: 'hidden',
                position: 'relative',
                backgroundColor: '#3268B7',
                justifyContent: 'center',
            }}
        >
            <Svg
                pointerEvents="none"
                accessible={false}
                width="100%"
                height="100%"
                style={{ position: 'absolute', top: 0, left: 0 }}
            >
                <Defs>
                    <LinearGradient
                        id={gradientId}
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="0%"
                    >
                        <Stop offset={0} stopColor="#3268B7" />
                        <Stop offset={1} stopColor="#376CB9" />
                    </LinearGradient>
                </Defs>
                <Rect width="100%" height="100%" fill={`url(#${gradientId})`} />
            </Svg>
            <Svg
                width="45%"
                height="100%"
                viewBox="0 0 160 60"
                preserveAspectRatio="none"
                pointerEvents="none"
                accessible={false}
                style={{ position: 'absolute', right: 0, bottom: 0 }}
            >
                <Path
                    d="M0 60 C30 60 34 31 66 38 C98 48 112 8 160 32 L160 60 Z"
                    fill={colors.action.onPrimary}
                    fillOpacity={0.12}
                />
            </Svg>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons
                    name={icon}
                    size={24}
                    color={colors.action.onPrimary}
                    accessible={false}
                />
                <View
                    accessible={false}
                    style={{
                        width: 1,
                        height: 30,
                        backgroundColor: 'rgba(255, 255, 255, 0.5)',
                        marginHorizontal: 12,
                    }}
                />
                <Text
                    style={[
                        type.detailTitle,
                        {
                            fontSize: 28,
                            lineHeight: 34,
                            fontWeight: '700',
                            color: colors.action.onPrimary,
                            fontVariant: ['tabular-nums'],
                            flexShrink: 1,
                        },
                    ]}
                >
                    {value}
                </Text>
                <Text
                    style={[
                        type.supporting,
                        {
                            fontSize: 14,
                            lineHeight: 20,
                            fontWeight: '500',
                            color: colors.action.onPrimary,
                            marginLeft: 10,
                            flexShrink: 1,
                        },
                    ]}
                >
                    {label}
                </Text>
            </View>
        </View>
    );
}
