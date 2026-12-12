import { DormlyShadow, DormlyColors as colors, DormlyTypography } from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { useState, type ComponentProps, type PropsWithChildren } from 'react';
import {
    Keyboard,
    Text,
    TouchableOpacity,
    View,
    type StyleProp,
    type ViewStyle,
} from 'react-native';

type IconName = ComponentProps<typeof Ionicons>['name'];
const surface: ViewStyle = {
    backgroundColor: colors.surface.default,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.status.info,
    marginBottom: 12,
    boxShadow: DormlyShadow.listItem.boxShadow,
};

/** Collapsing hides content without destroying uploads, previews or draft inputs. */
export function DetailAccordion({
    title,
    icon,
    expanded: controlled,
    onExpandedChange,
    children,
}: PropsWithChildren<{
    title: string;
    icon: IconName;
    expanded?: boolean;
    onExpandedChange?: (expanded: boolean) => void;
}>) {
    const [open, setOpen] = useState(false);
    const expanded = controlled ?? open;
    return (
        <View style={surface}>
            <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={title}
                accessibilityState={{ expanded }}
                activeOpacity={0.7}
                onPress={() => {
                    if (expanded) Keyboard.dismiss();
                    if (controlled === undefined) setOpen(!expanded);
                    onExpandedChange?.(!expanded);
                }}
                style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    minHeight: 48,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                }}
            >
                <View
                    style={{
                        width: 28,
                        height: 28,
                        borderRadius: 14,
                        backgroundColor: colors.status.info,
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <Ionicons
                        name={icon}
                        size={18}
                        color={colors.action.primary}
                        accessible={false}
                    />
                </View>
                <Text
                    style={[
                        DormlyTypography.supporting,
                        {
                            flex: 1,
                            minWidth: 0,
                            color: colors.text.primary,
                            fontWeight: '600',
                        },
                    ]}
                >
                    {title}
                </Text>
                <Ionicons
                    name={expanded ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color={colors.text.muted}
                    accessible={false}
                />
            </TouchableOpacity>
            <View
                pointerEvents={expanded ? 'auto' : 'none'}
                accessibilityElementsHidden={!expanded}
                importantForAccessibility={
                    expanded ? 'auto' : 'no-hide-descendants'
                }
                style={{
                    display: expanded ? 'flex' : 'none',
                    padding: 12,
                    paddingTop: 4,
                    gap: 12,
                }}
            >
                {children}
            </View>
        </View>
    );
}

export function DetailTextBlock({
    title,
    icon,
    text,
    style,
    highlightIcon = false,
}: {
    title: string;
    icon: IconName;
    text: string;
    style?: StyleProp<ViewStyle>;
    highlightIcon?: boolean;
}) {
    return (
        <View style={[surface, { padding: 12, gap: 8 }, style]}>
            <View className="flex-row items-center gap-dormly-8">
                <View
                    style={
                        highlightIcon
                            ? {
                                  width: 28,
                                  height: 28,
                                  borderRadius: 14,
                                  backgroundColor: colors.status.info,
                                  alignItems: 'center',
                                  justifyContent: 'center',
                              }
                            : undefined
                    }
                >
                    <Ionicons
                        name={icon}
                        size={18}
                        color={
                            highlightIcon
                                ? colors.action.primary
                                : colors.text.secondary
                        }
                        accessible={false}
                    />
                </View>
                <Text
                    style={[
                        DormlyTypography.supporting,
                        {
                            color: colors.text.primary,
                            fontWeight: '600',
                            flex: 1,
                        },
                    ]}
                >
                    {title}
                </Text>
            </View>
            <View
                style={{
                    backgroundColor: colors.surface.subtle,
                    borderRadius: 12,
                    padding: 10,
                }}
            >
                <Text
                    selectable
                    style={[
                        DormlyTypography.supporting,
                        { color: colors.text.secondary },
                    ]}
                >
                    {text}
                </Text>
            </View>
        </View>
    );
}
