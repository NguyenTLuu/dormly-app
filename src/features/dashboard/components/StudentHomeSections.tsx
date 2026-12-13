import { LabeledButton } from '@/components/ui/ActionButton';
import {
    DormlyColors as colors,
    DormlySpacing,
    DormlyRadius,
    DormlyShadow,
    resolveButtonColors,
    type ButtonColorFamily,
} from '@/theme/theme';
import SemanticBadge from '@/components/ui/SemanticBadge';
import {
    notificationPalette,
    type AppInboxItem,
} from '@/features/notifications/app-notifications.utils';
import NotificationPriorityBadge from '@/features/notifications/components/NotificationPriorityBadge';
import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { Text, TouchableOpacity, Pressable, View } from 'react-native';

export function SectionHeader({
    title,
    icon,
    badge,
    actionLabel,
    href,
}: {
    title: string;
    icon?: keyof typeof Ionicons.glyphMap;
    badge?: number;
    actionLabel?: string;
    href?: '/student/notification';
}) {
    return (
        <View className="flex-row flex-wrap items-center gap-dormly-8">
            <View className="min-w-0 flex-1 flex-row items-center gap-dormly-8">
                {icon && (
                    <View className="h-7 w-7 items-center justify-center rounded-lg bg-dormly-action-secondary">
                        <Ionicons
                            name={icon}
                            size={16}
                            color={colors.action.onSecondary}
                            accessible={false}
                        />
                    </View>
                )}
                <Text
                    accessibilityRole="header"
                    className="min-w-0 shrink text-[14px] leading-5 font-semibold text-dormly-text-primary"
                >
                    {title}
                </Text>
                {badge !== undefined && badge > 0 && (
                    <SemanticBadge
                        label={String(badge)}
                        accessibilityLabel={`${badge} unread notifications`}
                        tone="info"
                        style={{ alignSelf: 'center' }}
                    />
                )}
            </View>
            {actionLabel && href && (
                <Link href={href} asChild>
                    <LabeledButton
                        accessibilityLabel="View all notifications"
                        colorStyle="ghost"
                        colorFamily="blue"
                        size="compact"
                        className="flex-row gap-dormly-4"
                    >
                        {({ label, icon: renderIcon }) => (
                            <>
                                {label({ children: actionLabel })}
                                {renderIcon((color) => (
                                    <Ionicons
                                        name="chevron-forward"
                                        size={14}
                                        color={color}
                                    />
                                ))}
                            </>
                        )}
                    </LabeledButton>
                </Link>
            )}
        </View>
    );
}

export function QuickAction({
    label,
    icon,
    iconTone,
    onPress,
    fullWidth,
}: {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    iconTone: ButtonColorFamily | 'purple';
    onPress: () => void;
    fullWidth: boolean;
}) {
    const iconColors =
        iconTone === 'purple'
            ? { background: '#F3E8FF', iconColor: '#7E22CE' }
            : resolveButtonColors('borderless', iconTone);

    return (
        <Pressable
            cssInterop={false}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={({ pressed }) => ({
                ...DormlyShadow.listItem,
                width: fullWidth ? '100%' : '48.5%',
                minHeight: 62,
                paddingHorizontal: DormlySpacing[8],
                paddingVertical: DormlySpacing[8],
                gap: DormlySpacing[8],
                flexDirection: 'row',
                alignItems: 'center',
                borderRadius: DormlyRadius.card,
                borderWidth: 1,
                borderColor: pressed
                    ? colors.border.neutral
                    : colors.border.decorative,
                backgroundColor: pressed
                    ? colors.surface.subtle
                    : colors.surface.default,
            })}
        >
            <View
                accessible={false}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                className="h-9 w-9 shrink-0 items-center justify-center rounded-[10px]"
                style={{ backgroundColor: iconColors.background }}
            >
                <Ionicons name={icon} size={20} color={iconColors.iconColor} />
            </View>
            <Text className="min-w-0 flex-1 text-[13px] leading-[18px] font-semibold text-dormly-text-primary">
                {label}
            </Text>
            <Ionicons
                name="chevron-forward"
                size={13}
                color={colors.text.muted}
                accessible={false}
            />
        </Pressable>
    );
}

export function NotificationPreview({
    notification,
    unread,
}: {
    notification: AppInboxItem;
    unread: boolean;
}) {
    const priority = notificationPalette(notification.priority);

    return (
        <Link href="/student/notification" asChild>
            <TouchableOpacity
                accessibilityRole="button"
                activeOpacity={0.7}
                className="min-h-[48px] flex-row items-start gap-dormly-8 rounded-dormly-control border p-dormly-8"
                style={{
                    borderColor: unread
                        ? colors.action.secondary
                        : colors.border.decorative,
                    backgroundColor: unread
                        ? colors.status.info
                        : colors.surface.default,
                }}
            >
                <View
                    className="h-9 w-9 rounded-[10px] items-center justify-center"
                    style={{ backgroundColor: priority.badge }}
                >
                    <Ionicons
                        name={priority.icon}
                        size={20}
                        color={priority.color}
                        accessible={false}
                    />
                </View>
                <View className="min-w-0 flex-1 items-start gap-dormly-4">
                    <View className="w-full flex-row items-start gap-dormly-4">
                        {unread && (
                            <View
                                accessible={false}
                                className="mt-1.5 h-2 w-2 rounded-full bg-dormly-action-primary"
                            />
                        )}
                        <Text
                            accessibilityLabel={
                                unread
                                    ? `Unread, ${notification.title}`
                                    : undefined
                            }
                            className="min-w-0 flex-1 text-[13px] leading-[18px] font-semibold text-dormly-text-primary"
                        >
                            {notification.title}
                        </Text>
                    </View>
                    {notification.message ? (
                        <Text
                            numberOfLines={3}
                            className="text-dormly-text-secondary text-[13px] leading-[18px]"
                        >
                            {notification.message}
                        </Text>
                    ) : null}
                    <View className="flex-row flex-wrap items-center gap-dormly-4">
                        <View className="max-w-full flex-row items-center gap-dormly-4">
                            <Ionicons
                                name="time-outline"
                                size={13}
                                color={colors.text.muted}
                                accessible={false}
                            />
                            <Text className="shrink text-dormly-text-muted text-[12px] leading-4">
                                {new Date(
                                    notification.createdAt
                                ).toLocaleString()}
                            </Text>
                        </View>
                        <NotificationPriorityBadge
                            variant="everyday"
                            priority={notification.priority}
                        />
                    </View>
                </View>
                <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={colors.text.muted}
                    accessible={false}
                    style={{ alignSelf: 'center' }}
                />
            </TouchableOpacity>
        </Link>
    );
}
