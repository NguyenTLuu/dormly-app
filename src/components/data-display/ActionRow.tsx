import React from 'react';
import { TouchableOpacity, View, Text, type TouchableOpacityProps, type ViewProps } from 'react-native';
import { Entypo } from '@expo/vector-icons';
import DataRow from './DataRow';
import { DormlyColors } from '@/theme/theme';

interface ActionRowProps extends Omit<TouchableOpacityProps, 'children' | 'onPress' | 'style'> {
    style?: ViewProps['style'];
    label: string;
    textColor?: string;
    chevronColor?: string;
    children?: React.ReactNode;
    rightElement?: React.ReactNode;
    onPress?: () => void;
    isDestructive?: boolean;
    isLast?: boolean;
    variant?: 'legacy' | 'everyday';
    supportingText?: string;
}

export default function ActionRow({
    label,
    textColor,
    chevronColor,
    children,
    rightElement,
    onPress,
    isDestructive = false,
    isLast = false,
    variant = 'legacy',
    supportingText,
    style,
    className,
    ...props
}: ActionRowProps) {
    if (variant === 'everyday') {
        const content = { title: label, supportingText, icon: children, trailingAction: rightElement, isLast, style, className,
            titleColor: textColor ?? (isDestructive ? DormlyColors.action.destructive : undefined) };
        return onPress ? <DataRow {...content} variant="navigation" onPress={onPress} navigationProps={props} />
            : <DataRow {...props} {...content} />;
    }
    const visibleChevronColor = chevronColor ?? textColor ?? (isDestructive ? '#EF4444' : '#94A3B8');
    return (
        <TouchableOpacity
            {...props}
            activeOpacity={0.7}
            onPress={onPress}
            style={style}
            className={`flex-row items-center  ${!isLast ? 'border-b border-gray-100 py-3.5' : 'pt-3.5 pb-2'}${className ? ` ${className}` : ''}`}
        >
            {children && (
                <View className="w-8 items-start justify-center">
                    {children}
                </View>
            )}

            <Text
                className={`flex-1 text-sm font-bold`}
                style={{
                    color: textColor ?? (isDestructive ? '#EF4444' : '#1E293B'),
                }}
            >
                {label}
            </Text>

            {rightElement && <View className="mr-2">{rightElement}</View>}

            <Entypo name="chevron-right" size={20} color={visibleChevronColor} />
        </TouchableOpacity>
    );
}
