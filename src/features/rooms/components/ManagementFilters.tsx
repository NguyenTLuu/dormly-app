import type { ManagedNode } from '@/features/rooms/room-management.types';
import { ManagementFilterPanel } from '@/components/manager-management/ManagementListControls';

export default function ManagementFilters({
    blockId,
    floorId,
    blocks,
    floors,
    onBlockChange,
    onFloorChange,
}: {
    blockId: string;
    floorId: string;
    blocks: ManagedNode[];
    floors: ManagedNode[];
    onBlockChange: (id: string) => void;
    onFloorChange: (id: string) => void;
}) {
    const options = (items: ManagedNode[]) => [
        { value: '', label: 'All' },
        ...items.map((item) => ({ value: item.id, label: item.name })),
    ];
    return (
        <ManagementFilterPanel
            textStyle={{ fontSize: 13, lineHeight: 18 }}
            groups={[
                {
                    id: 'building',
                    label: 'Building / Block',
                    icon: 'business-outline',
                    value: blockId,
                    options: options(blocks),
                    onChange: onBlockChange,
                },
                {
                    id: 'floor',
                    label: 'Floor',
                    icon: 'layers-outline',
                    value: floorId,
                    options: options(floors),
                    onChange: onFloorChange,
                },
            ]}
        />
    );
}
