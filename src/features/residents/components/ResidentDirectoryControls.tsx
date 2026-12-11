import { DormlyColors } from '@/theme/theme';
import ListRefreshButton from '@/components/manager-management/ListRefreshButton';
import { ManagementListTabs } from '@/components/manager-management/ManagementListControls';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Text, View } from 'react-native';

export type ResidentTab = 'accounts' | 'documents';

export function ResidentTabs({
    value,
    onChange,
}: {
    value: ResidentTab;
    onChange: (value: ResidentTab) => void;
}) {
    return (
        <ManagementListTabs
            value={value}
            onChange={onChange}
            options={[
                {
                    value: 'accounts',
                    label: 'Accounts',
                    icon: 'people-outline',
                },
                {
                    value: 'documents',
                    label: 'Documents',
                    tone: 'purple',
                    icon: 'document-text-outline',
                },
            ]}
        />
    );
}

export function SectionTitle({
    label,
    onRefresh,
    busy,
    tone = 'blue',
}: {
    label: string;
    onRefresh: () => void;
    busy: boolean;
    tone?: 'blue' | 'purple';
}) {
    return (
        <View className="flex-row items-center justify-between gap-2 py-2">
            <Text className="text-[#1E293B] text-lg font-bold flex-1">
                {label}
            </Text>
            <ListRefreshButton onPress={onRefresh} busy={busy} tone={tone} />
        </View>
    );
}

export function Loading({ color = DormlyColors.loading.indicator }: { color?: string }) {
    return <ActivityIndicator color={color} className="mt-6" />;
}

export function LoadError({ label }: { label: string }) {
    return (
        <View className="bg-red-50 border border-red-100 rounded-2xl p-4">
            <Text className="text-red-700 text-sm font-semibold">{label}</Text>
        </View>
    );
}

export function EmptyState({
    label,
    icon,
}: {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
}) {
    return (
        <View className="bg-white rounded-2xl border border-dashed border-slate-300 p-7 items-center">
            <Ionicons name={icon} size={32} color="#94A3B8" />
            <Text className="text-[#64748B] text-sm font-semibold mt-2">
                {label}
            </Text>
        </View>
    );
}
