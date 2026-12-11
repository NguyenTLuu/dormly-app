import { transferExecutionLabel } from '@/features/transfers/transfer-review.utils';
import {
    DormlyColors,
    DormlySpacing,
    DormlyRadius,
    DormlyTypography,
} from '@/theme/theme';
import { ManagerTransfer } from '@/features/transfers/manager-transfer.api';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { Text, TouchableOpacity, View } from 'react-native';
import { priorityPalette, statusPalette, formatLabel } from '@/features/requests/request-list-presentation.utils';

export function TransferCard({ item }: { item: ManagerTransfer }) {
    const execution = transferExecutionLabel(item);
    const router = useRouter();
    return (
        <TouchableOpacity
            onPress={() =>
                router.push({
                    pathname: '/operations/details/transfer/[id]',
                    params: { id: item.id },
                })
            }
            accessibilityRole="button"
            accessibilityLabel={`Review room transfer ${item.id.slice(0, 8)}, ${formatLabel(item.status)}${execution ? `, ${execution}` : ''}`}
            activeOpacity={0.75}
            style={{
                borderWidth: 1,
                borderColor: '#DBEAFE',
                borderRadius: DormlyRadius.card,
                backgroundColor: '#FFFFFF',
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
                        fill="#EFF6FF"
                    />
                    <Path d="M77 0H180V23C136 0 121 14 77 0Z" fill="#DBEAFE" />
                </Svg>
                <View className="flex-row items-start gap-dormly-12 p-dormly-16">
                    <View
                        style={{
                            width: 48,
                            height: 48,
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: '#EFF6FF',
                            borderRadius: DormlyRadius.button,
                        }}
                    >
                        <Ionicons
                            name="swap-horizontal-outline"
                            size={26}
                            color="#2563EB"
                            accessible={false}
                        />
                    </View>
                    <View
                        className="min-w-0 flex-1 gap-dormly-4"
                        style={{
                            borderLeftWidth: 1,
                            borderLeftColor: '#DBEAFE',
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
                            <Pill
                                label={formatLabel(item.status)}
                                type="status"
                            />
                        </View>
                        <Text
                            style={[
                                DormlyTypography.caption,
                                { color: '#1D4ED8', fontWeight: '600' },
                            ]}
                        >
                            {item.id.slice(0, 8).toUpperCase()}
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
                    </View>
                </View>
                <View
                    className="flex-row items-center gap-dormly-8 px-dormly-16 py-dormly-8"
                    style={{ backgroundColor: '#EFF6FF' }}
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

function Pill({ label, type }: { label: string; type: 'priority' | 'status' }) {
    const value = label.toUpperCase().replace(/ /g, '_');
    const palette =
        type === 'priority' ? priorityPalette(value) : statusPalette(value);

    return (
        <View
            className="self-start rounded-full px-2.5 py-1 mt-0.5"
            style={{ backgroundColor: palette.background }}
        >
            <Text
                className="text-[10px] font-bold"
                style={{ color: palette.text }}
            >
                {label}
            </Text>
        </View>
    );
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
