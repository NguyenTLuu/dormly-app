import type { BadgeTone } from '@/components/ui/SemanticBadge';
import type { IncidentStatus } from './incident.types';

export const incidentService = {
    ELECTRICITY: { label: 'Electricity', icon: 'flash-outline' },
    WATER: { label: 'Water', icon: 'water-outline' },
    WIFI: { label: 'Wi-Fi', icon: 'wifi-outline' },
} as const;

export const incidentStatusTone: Record<IncidentStatus, BadgeTone> = {
    INVESTIGATING: 'warning',
    IN_PROGRESS: 'info',
    RESTORED: 'success',
    CANCELLED: 'neutral',
};
