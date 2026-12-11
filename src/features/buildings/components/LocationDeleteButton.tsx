import { ButtonLabel, LabeledButton } from '@/components/ui/ActionButton';
import { DormlyColors as colors, DormlySpacing } from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import type { StyleProp, ViewStyle } from 'react-native';

export default function LocationDeleteButton({
    label,
    disabled,
    onPress,
    style,
}: {
    label: string;
    disabled: boolean;
    onPress: () => void;
    style?: StyleProp<ViewStyle>;
}) {
    const foreground = disabled ? colors.text.muted : colors.action.destructive;
    return (
        <LabeledButton
            size="form"
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={onPress}
            activeOpacity={0.7}
            style={[
                {
                    flexDirection: 'row',
                    gap: DormlySpacing[8],
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: disabled
                        ? colors.surface.subtle
                        : colors.status.danger,
                },
                style,
            ]}
        >
            <Ionicons
                name="trash-outline"
                size={18}
                color={foreground}
                accessible={false}
            />
            <ButtonLabel style={{ color: foreground }}>{label}</ButtonLabel>
        </LabeledButton>
    );
}
