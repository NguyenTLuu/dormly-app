import {
    DormlyColors as colors,
    DormlyLayout,
    DormlySpacing,
    DormlyTypography,
} from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { PressableProps, ViewProps } from 'react-native';

interface RowContentProps extends ViewProps {
    title: string;
    value?: string;
    supportingText?: string;
    metadata?: string;
    icon?: ReactNode;
    badge?: ReactNode;
    trailingAction?: ReactNode;
    numeric?: boolean;
    isLast?: boolean;
    titleColor?: string;
}
type NavigationProps = Omit<PressableProps, 'children' | 'onPress' | 'style'>;
export type DataRowProps = RowContentProps &
    (
        | {
              variant: 'navigation';
              onPress: NonNullable<PressableProps['onPress']>;
              navigationProps?: NavigationProps;
          }
        | {
              variant?: 'information' | 'metadata' | 'history';
              onPress?: never;
              navigationProps?: never;
          }
    );

/** Slots contain presentation only; interactive trailing content is a sibling of the row action. */
export default function DataRow({
    title,
    value,
    supportingText,
    metadata,
    icon,
    badge,
    trailingAction,
    numeric = false,
    isLast = false,
    titleColor = colors.text.primary,
    variant = 'information',
    onPress,
    navigationProps,
    style,
    ...props
}: DataRowProps) {
    const [focused, setFocused] = useState(false);
    const muted = variant === 'metadata' || variant === 'history';
    const content = (
        <>
            {icon != null ? (
                <View
                    accessible={false}
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                >
                    {icon}
                </View>
            ) : null}
            <View style={{ flex: 1, minWidth: 0, gap: DormlySpacing[4] }}>
                <Text
                    style={[
                        muted
                            ? DormlyTypography.supporting
                            : DormlyTypography.fieldLabel,
                        { color: titleColor },
                    ]}
                >
                    {title}
                </Text>
                {value !== undefined ? (
                    <Text
                        style={[
                            numeric
                                ? DormlyTypography.numeric
                                : DormlyTypography.body,
                            { color: colors.text.primary },
                        ]}
                    >
                        {value}
                    </Text>
                ) : null}
                {supportingText !== undefined ? (
                    <Text
                        style={[
                            DormlyTypography.supporting,
                            { color: colors.text.secondary },
                        ]}
                    >
                        {supportingText}
                    </Text>
                ) : null}
                {metadata !== undefined ? (
                    <Text
                        style={[
                            DormlyTypography.caption,
                            { color: colors.text.muted },
                        ]}
                    >
                        {metadata}
                    </Text>
                ) : null}
                {badge}
            </View>
            {variant === 'navigation' ? (
                <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={colors.text.secondary}
                    accessible={false}
                />
            ) : null}
        </>
    );
    const rowStyle = {
        flex: 1,
        minWidth: 48,
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        gap: DormlySpacing[12],
        paddingVertical: DormlyLayout.row,
    } as const;
    return (
        <View
            {...props}
            style={[
                {
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: DormlySpacing[12],
                    borderBottomWidth: isLast ? 0 : 1,
                    borderBottomColor: colors.border.decorative,
                },
                style,
            ]}
        >
            {variant === 'navigation' ? (
                <Pressable
                    {...navigationProps}
                    cssInterop={false}
                    accessibilityRole="button"
                    accessibilityLabel={
                        navigationProps?.accessibilityLabel ??
                        [title, value, supportingText, metadata]
                            .filter((text) => text !== undefined)
                            .join(', ')
                    }
                    accessibilityState={{
                        ...navigationProps?.accessibilityState,
                        disabled: Boolean(navigationProps?.disabled),
                    }}
                    onPress={onPress}
                    onFocus={(event) => {
                        setFocused(true);
                        navigationProps?.onFocus?.(event);
                    }}
                    onBlur={(event) => {
                        setFocused(false);
                        navigationProps?.onBlur?.(event);
                    }}
                    style={({ pressed }) => [
                        rowStyle,
                        {
                            backgroundColor: pressed
                                ? colors.surface.subtle
                                : colors.action.ghost,
                            outlineWidth: focused ? 2 : 0,
                            outlineOffset: 2,
                            outlineColor: colors.focus.ring,
                            outlineStyle: 'solid',
                        },
                    ]}
                >
                    {content}
                </Pressable>
            ) : (
                <View style={rowStyle}>{content}</View>
            )}
            {trailingAction != null ? (
                <View style={{ flexShrink: 1, maxWidth: '40%' }}>
                    {trailingAction}
                </View>
            ) : null}
        </View>
    );
}
