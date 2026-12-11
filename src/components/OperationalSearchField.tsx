import { Ionicons } from '@expo/vector-icons';
import { DormlyInput } from '@/theme/theme';
import type { ComponentProps, ReactNode } from 'react';
import { TextInput, View } from 'react-native';

export default function OperationalSearchField({
    accent = '#2563EB',
    trailing,
    placeholder,
    style,
    ...props
}: ComponentProps<typeof TextInput> & {
    accent?: string;
    trailing?: ReactNode;
}) {
    return (
        <View className="flex-row items-center border border-slate-200 bg-white dormly-input-icon-row" style={DormlyInput.frame}>
            <Ionicons
                name="search-outline"
                size={DormlyInput.iconSize}
                color={accent}
                accessible={false}
            />
            <TextInput
                accessibilityLabel={placeholder}
                placeholder={placeholder}
                placeholderTextColor="#94A3B8"
                {...props}
                style={[style, DormlyInput.text]}
                className="min-w-0 flex-1 text-[#1E293B]"
            />
            {trailing}
        </View>
    );
}
