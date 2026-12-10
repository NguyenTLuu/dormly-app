import {
    DormlyColors as colors,
    DormlyTypography as type,
} from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import {
    Text,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from 'react-native';

const palettes = {
    info: {
        background: colors.action.secondary,
        foreground: colors.action.onSecondary,
    },
    warning: {
        background: colors.status.warning,
        foreground: colors.status.onWarning,
    },
    danger: {
        background: colors.status.danger,
        foreground: colors.status.onDanger,
    },
};

export default function NotificationOptionGroup<T extends string>({
    label,
    options,
    selected,
    onChange,
    disabled,
    multiple = false,
}: {
    label: string;
    options: readonly {
        value: T;
        label: string;
        tone?: keyof typeof palettes;
    }[];
    selected: readonly T[];
    onChange: (value: T) => void;
    disabled: boolean;
    multiple?: boolean;
}) {
    const { width, fontScale } = useWindowDimensions();
    const stack = width < 360 || fontScale > 1.3;
    return (
        <View style={{ gap: 8 }}>
            <Text style={[type.fieldLabel, { color: colors.text.primary }]}>
                {label}
            </Text>
            <View style={{ flexDirection: stack ? 'column' : 'row', gap: 8 }}>
                {options.map((option) => {
                    const active = selected.includes(option.value);
                    const palette = palettes[option.tone ?? 'info'];
                    return (
                        <TouchableOpacity
                            key={option.value}
                            accessibilityRole={multiple ? 'checkbox' : 'radio'}
                            accessibilityLabel={`${label}: ${option.label}`}
                            accessibilityState={{ checked: active, disabled }}
                            disabled={disabled}
                            onPress={() => onChange(option.value)}
                            activeOpacity={0.7}
                            style={{
                                flex: stack ? undefined : 1,
                                minWidth: 0,
                                minHeight: 48,
                                padding: 8,
                                flexDirection: 'row',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 8,
                                borderWidth: 1,
                                borderRadius: 12,
                                borderColor: active
                                    ? palette.foreground
                                    : colors.border.decorative,
                                backgroundColor: active
                                    ? palette.background
                                    : colors.surface.default,
                                opacity: disabled ? 0.6 : 1,
                            }}
                        >
                            {multiple ? (
                                <Ionicons
                                    name={
                                        active ? 'checkbox' : 'square-outline'
                                    }
                                    size={18}
                                    color={
                                        active
                                            ? palette.foreground
                                            : colors.text.muted
                                    }
                                    accessible={false}
                                />
                            ) : null}
                            <Text
                                style={[
                                    type.caption,
                                    {
                                        flexShrink: 1,
                                        textAlign: 'center',
                                        color: active
                                            ? palette.foreground
                                            : colors.text.secondary,
                                        fontWeight: active ? '600' : '500',
                                    },
                                ]}
                            >
                                {option.label}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );
}
