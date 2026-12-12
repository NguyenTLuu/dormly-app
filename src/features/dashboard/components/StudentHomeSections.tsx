import {
    DormlyColors as colors,
    DormlyTypography,
    DormlySpacing,
    DormlyRadius,
} from '@/theme/theme';
import SemanticBadge from '@/components/ui/SemanticBadge';
import {
    notificationPalette,
    type AppInboxItem,
} from '@/features/notifications/app-notifications.utils';
import NotificationPriorityBadge from '@/features/notifications/components/NotificationPriorityBadge';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { Text, TouchableOpacity, Pressable, View } from 'react-native';

export function SectionHeader({
    title,
    badge,
    actionLabel,
    href,
}: {
    title: string;
    badge?: number;
    actionLabel?: string;
    href?: '/student/room' | '/student/notification';
}) {
    return (
        <View className="flex-row flex-wrap items-center gap-dormly-8 mb-dormly-12">
            <Text
                accessibilityRole="header"
                style={[
                    DormlyTypography.section,
                    { flex: 1, color: colors.text.primary },
                ]}
            >
                {title}
            </Text>
            {badge !== undefined && badge > 0 && (
                <SemanticBadge label={String(badge)} tone="info" />
            )}
            {actionLabel && href && (
                <Link href={href} asChild>
                    <TouchableOpacity
                        activeOpacity={0.7}
                        className="min-h-[48px] justify-center"
                    >
                        <Text className="text-dormly-action-primary text-dormly-supporting font-bold">
                            {actionLabel}
                        </Text>
                    </TouchableOpacity>
                </Link>
            )}
        </View>
    );
}

export function QuickAction({
    label,
    icon,
    color,
    backgroundColor,
    onPress,
    material = false,
    wide = false,
}: {
    label: string;
    icon:
        | keyof typeof Ionicons.glyphMap
        | keyof typeof MaterialCommunityIcons.glyphMap;
    color: string;
    backgroundColor: string;
    onPress: () => void;
    material?: boolean;
    wide?: boolean;
}) {
    return (
        <Pressable
            cssInterop={false}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={({ pressed }) => ({
                width: wide ? '48%' : '31%',
                minHeight: 112,
                padding: DormlySpacing[12],
                alignItems: 'center',
                borderRadius: DormlyRadius.card,
                backgroundColor: pressed
                    ? colors.action.secondary
                    : colors.surface.default,
            })}
        >
            {({ pressed }) => (
                <>
                    <View
                        accessible={false}
                        accessibilityElementsHidden
                        importantForAccessibility="no-hide-descendants"
                        className="w-[48px] h-[48px] rounded-dormly-card items-center justify-center"
                        style={{
                            backgroundColor:
                                pressed &&
                                backgroundColor === colors.action.secondary
                                    ? colors.action.secondaryPressed
                                    : backgroundColor,
                        }}
                    >
                        {material ? (
                            <MaterialCommunityIcons
                                name={
                                    icon as keyof typeof MaterialCommunityIcons.glyphMap
                                }
                                size={22}
                                color={color}
                            />
                        ) : (
                            <Ionicons
                                name={icon as keyof typeof Ionicons.glyphMap}
                                size={21}
                                color={color}
                            />
                        )}
                    </View>
                    <Text className="text-dormly-text-secondary text-dormly-caption font-bold text-center mt-dormly-8">
                        {label}
                    </Text>
                </>
            )}
        </Pressable>
    );
}

export function NotificationPreview({
    notification,
    isLast,
}: {
    notification: AppInboxItem;
    isLast: boolean;
}) {
    const priority = notificationPalette(notification.priority);

    return (
        <Link href="/student/notification" asChild>
            <TouchableOpacity
                activeOpacity={0.7}
                className={`flex-row items-center py-dormly-16 ${
                    isLast ? '' : 'border-b border-dormly-border-decorative'
                }`}
            >
                <View
                    className="w-[48px] h-[48px] rounded-dormly-card items-center justify-center"
                    style={{ backgroundColor: priority.badge }}
                >
                    <Ionicons
                        name={priority.icon}
                        size={20}
                        color={priority.color}
                    />
                </View>
                <View className="ml-dormly-12 min-w-0 flex-1">
                    <NotificationPriorityBadge
                        variant="everyday"
                        priority={notification.priority}
                    />
                    <Text className="text-dormly-text-primary text-dormly-supporting font-bold">
                        {notification.title}
                    </Text>
                    <Text
                        numberOfLines={3}
                        className="text-dormly-text-secondary text-dormly-supporting font-medium mt-dormly-4"
                    >
                        {notification.message}
                    </Text>
                    <Text className="text-dormly-text-muted text-dormly-caption font-semibold mt-dormly-8">
                        {new Date(notification.createdAt).toLocaleString()}
                    </Text>
                </View>
                <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={colors.border.control}
                />
            </TouchableOpacity>
        </Link>
    );
}
