import React from 'react';
import { View, ViewProps } from 'react-native';
import { DormlyShadow } from '@/constants/theme';

interface SectionCardProps extends ViewProps {
    children: React.ReactNode;
    variant?: 'legacy' | 'section' | 'grouped' | 'elevated';
}

const surfaces = {
    legacy: 'bg-white rounded-2xl p-4 border-gray-900',
    section: 'gap-dormly-section',
    grouped: 'bg-dormly-surface-default rounded-dormly-grouped-surface p-dormly-card',
    elevated: 'bg-dormly-surface-default rounded-dormly-card p-dormly-card',
};

export default function SectionCard({
    children,
    className,
    style,
    variant = 'legacy',
    ...props
}: SectionCardProps) {
    return (
        <View
            className={`${surfaces[variant]} ${className || ''}`}
            style={variant === 'section' ? style : [DormlyShadow.listItem, style]}
            {...props}
        >
            {children}
        </View>
    );
}
