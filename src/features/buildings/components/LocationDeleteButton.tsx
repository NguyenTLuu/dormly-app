import { LabeledButton } from '@/components/ui/ActionButton';
import { DormlySpacing } from '@/theme/theme';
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
    return (
        <LabeledButton
            size="form"
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={onPress}
            colorStyle="saturated"
            colorFamily="red"
            style={[
                {
                    flexDirection: 'row',
                    gap: DormlySpacing[8],
                    alignItems: 'center',
                    justifyContent: 'center',
                },
                style,
            ]}
        >
            {({ label: renderLabel, icon: renderIcon }) => (
                <>
                    {renderIcon((color) => (
                        <Ionicons
                            name="trash-outline"
                            size={18}
                            color={color}
                            accessible={false}
                        />
                    ))}
                    {renderLabel({ children: label })}
                </>
            )}
        </LabeledButton>
    );
}
