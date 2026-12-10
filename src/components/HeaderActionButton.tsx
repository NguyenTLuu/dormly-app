import { DormlyButton } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import {
    Text,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from 'react-native';
import type { TouchableOpacityProps } from 'react-native';

interface HeaderActionButtonProps {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    onPress: TouchableOpacityProps['onPress'];
    accessibilityLabel?: string;
    disabled?: boolean;
    allowWideLabel?: boolean;
}

export default function HeaderActionButton({
    label,
    icon,
    onPress,
    accessibilityLabel = label,
    disabled = false,
    allowWideLabel = false,
}: HeaderActionButtonProps) {
    const { width, fontScale } = useWindowDimensions();
    const visualHeight = 36;
    const touchInset = (DormlyButton.target - visualHeight) / 2;

    return (
        <View
            style={{
                alignSelf: 'flex-end',
                justifyContent: 'center',
                minHeight: DormlyButton.target,
            }}
        >
            <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={accessibilityLabel}
                accessibilityState={{ disabled }}
                disabled={disabled}
                activeOpacity={0.75}
                onPress={onPress}
                hitSlop={{
                    top: touchInset,
                    bottom: touchInset,
                    left: 0,
                    right: 0,
                }}
                style={{
                    minHeight: visualHeight,
                    minWidth: 72,
                    maxWidth:
                        fontScale > 1 || allowWideLabel
                            ? Math.max(72, width - 64)
                            : 100,
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: 'rgba(255, 255, 255, 0.35)',
                    backgroundColor: 'transparent',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    opacity: disabled ? 0.5 : 1,
                }}
            >
                <Ionicons
                    name={icon}
                    size={16}
                    color="white"
                    accessible={false}
                />
                <Text
                    style={[
                        DormlyButton.label,
                        {
                            color: 'white',
                            flexShrink: 1,
                            textAlign: 'center',
                            includeFontPadding: false,
                        },
                    ]}
                >
                    {label}
                </Text>
            </TouchableOpacity>
        </View>
    );
}
