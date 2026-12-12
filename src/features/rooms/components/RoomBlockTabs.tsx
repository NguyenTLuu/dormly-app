import { FilterChip } from '@/components/forms/SelectionControls';
import { DormlySpacing } from '@/theme/theme';
import React from 'react';
import { ScrollView } from 'react-native';

interface RoomBlockTabsProps {
    blocks: string[];
    selectedBlock: string;
    onChange: (block: string) => void;
    variant?: 'legacy' | 'everyday';
    disabled?: boolean;
}

export default function RoomBlockTabs({
    blocks,
    selectedBlock,
    onChange,
    variant = 'legacy',
    disabled,
}: RoomBlockTabsProps) {
    if (variant === 'everyday')
        return (
            <ScrollView
                horizontal
                contentContainerStyle={{
                    gap: DormlySpacing[8],
                    padding: DormlySpacing[4],
                }}
            >
                {blocks.map((block) => (
                    <FilterChip
                        key={block}
                        label={block}
                        selected={selectedBlock === block}
                        disabled={disabled}
                        onPress={() => onChange(block)}
                    />
                ))}
            </ScrollView>
        );

    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
        >
            {blocks.map((block) => {
                const active = selectedBlock === block;

                return (
                    <FilterChip
                        key={block}
                        label={block}
                        selected={active}
                        selectedPalette={{
                            fill: '#2563EB',
                            ink: '#FFFFFF',
                            border: '#2563EB',
                        }}
                        onPress={() => onChange(block)}
                    />
                );
            })}
        </ScrollView>
    );
}
