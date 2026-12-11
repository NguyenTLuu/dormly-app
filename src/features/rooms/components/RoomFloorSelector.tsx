import { FilterChip } from '@/components/forms/SelectionControls';
import React from 'react';
import { View } from 'react-native';

interface RoomFloorSelectorProps {
    floors: string[];
    selectedFloor: string;
    onChange: (floor: string) => void;
}

export default function RoomFloorSelector({
    floors,
    selectedFloor,
    onChange,
}: RoomFloorSelectorProps) {
    return (
        <View className="bg-white rounded-2xl p-1.5 border border-gray-100 flex-row flex-wrap gap-[8px]">
            {floors.map((floor) => {
                const active = selectedFloor === floor;
                const label = floor === 'All' ? 'All floors' : floor;

                return (
                    <FilterChip
                        key={floor}
                        label={label}
                        selected={active}
                        selectedPalette={{
                            fill: '#EDE9FE',
                            ink: '#6B21A8',
                            border: '#D8B4FE',
                        }}
                        onPress={() => onChange(floor)}
                    />
                );
            })}
        </View>
    );
}
