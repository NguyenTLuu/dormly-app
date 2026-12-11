import { ButtonLabel, LabeledButton } from '@/components/ui/ActionButton';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';


interface ExportActionButtonProps {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    onPress: () => void;
}

export default function ExportActionButton({
    label,
    icon,
    onPress,
}: ExportActionButtonProps) {
    return (
        <LabeledButton size="standard" layoutClassName="flex-1"
            activeOpacity={0.75}
            onPress={onPress}
            className="bg-[#2566E2] items-center justify-center flex-row"
        >
            <Ionicons name={icon} size={18} color="white" />
            <ButtonLabel className="text-white ml-2">{label}</ButtonLabel>
        </LabeledButton>
    );
}
