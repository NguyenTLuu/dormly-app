import React from 'react';
import { View, Text, type ViewProps } from 'react-native';
import DataRow from './DataRow';

interface InfoRowProps extends ViewProps {
    label: string;
    value: string;
    children: React.ReactNode;
    isLast?: boolean;
    variant?: 'legacy' | 'everyday';
    supportingText?: string;
    metadata?: string;
    numeric?: boolean;
}

export default function InfoRow({
    label,
    value,
    children,
    isLast = false,
    variant = 'legacy',
    supportingText,
    metadata,
    numeric,
    className,
    ...props
}: InfoRowProps) {
    if (variant === 'everyday') {
        return <DataRow {...props} className={className} title={label} value={value} icon={children}
            supportingText={supportingText} metadata={metadata} numeric={numeric} isLast={isLast} />;
    }
    return (
        <View
            {...props}
            className={`flex-row items-center py-3.5 ${!isLast ? 'border-b border-gray-100' : ''}${className ? ` ${className}` : ''}`}
        >
            <View className="w-8 items-start justify-center">{children}</View>

            <Text className="text-[#64748B] text-sm font-medium">{label}</Text>

            <Text
                className="flex-1 text-[#1E293B] text-sm font-medium text-right ml-4"
                numberOfLines={1}
                ellipsizeMode="tail"
            >
                {value}
            </Text>
        </View>
    );
}
