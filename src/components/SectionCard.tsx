import React from 'react';
import { View, ViewProps } from 'react-native';
import { DormlyColors } from '@/constants/theme';

interface SectionCardProps extends ViewProps {
    children: React.ReactNode;
    variant?: 'legacy' | 'section' | 'grouped' | 'elevated';
}

const surfaces = {
    legacy: 'bg-white rounded-2xl p-4 border-gray-900 shadow-xl',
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
            style={variant === 'elevated' ? [
                // Opt-in elevation only; ordinary groups have no shadow.
                { boxShadow: [{ offsetX: 0, offsetY: 2, blurRadius: 8, color: DormlyColors.border.decorative }] },
                style,
            ] : style}
            {...props}
        >
            {children}
        </View>
    );
}
