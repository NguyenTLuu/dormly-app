import {
    DormlyColors as colors,
    DormlySpacing,
    DormlyTypography,
} from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { Text, View, type ViewProps } from 'react-native';

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
export interface SemanticBadgeProps extends ViewProps {
    label: string;
    tone?: BadgeTone;
    icon?: keyof typeof Ionicons.glyphMap;
}
const palette = {
    neutral: [colors.status.neutral, colors.status.onNeutral],
    info: [colors.status.info, colors.status.onInfo],
    success: [colors.status.success, colors.status.onSuccess],
    warning: [colors.status.warning, colors.status.onWarning],
    danger: [colors.status.danger, colors.status.onDanger],
} as const;

/** Display only. No query-state inference or interactive behavior. */
export default function SemanticBadge({
    label,
    tone = 'neutral',
    icon,
    style,
    accessibilityLabel,
    ...props
}: SemanticBadgeProps) {
    const [backgroundColor, color] = palette[tone];
    return (
        <View
            {...props}
            accessible
            accessibilityRole="text"
            accessibilityLabel={accessibilityLabel ?? label}
            style={[
                {
                    alignSelf: 'flex-start',
                    maxWidth: '100%',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: DormlySpacing[4],
                    paddingHorizontal: DormlySpacing[8],
                    paddingVertical: DormlySpacing[4],
                    borderRadius: 9999,
                    backgroundColor,
                },
                style,
            ]}
        >
            {icon ? (
                <Ionicons
                    name={icon}
                    size={16}
                    color={color}
                    accessible={false}
                />
            ) : null}
            <Text style={[DormlyTypography.status, { color, flexShrink: 1 }]}>
                {label}
            </Text>
        </View>
    );
}
