import { incidentKeys } from '@/features/incidents/incidents.keys';
import { queryScope } from '@/providers/queryScope';
import { getIncidentOwners } from '@/features/incidents/incident.api';
import { getStayLocations } from '@/features/room-assignments/student-stay.api';
import { useAuth } from '@/providers/AuthProvider';
import ActionButton from '@/components/ui/ActionButton';
import AsyncState from '@/components/feedback/AsyncState';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import SectionCard from '@/components/ui/SectionCard';
import ManagerHeader from '@/components/layout/header/ManagerHeader';
import { ManagementChoice } from '@/components/forms/ManagementFormControls';
import { stayLocation } from '@/features/room-assignments/student-stay.utils';
import { ticketLabel, ticketTime } from '@/features/tickets/student-tickets.utils';
import type {
    IncidentArea,
    IncidentSummary,
    PublicIncidentUpdate,
} from '@/features/incidents/incident.types';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { RefreshControl, Text, View } from 'react-native';

export const nextIncidentPage = (page: { number: number; last: boolean }) =>
    page.last ? undefined : page.number + 1;
export const incidentOptions = (values: readonly string[]) =>
    values.map((value) => ({
        value,
        label: value === 'WIFI' ? 'Wi-Fi' : ticketLabel(value),
    }));
export const areaName = (area: IncidentArea) =>
    area.path.length ? area.path.join(' / ') : area.name;

export const incidentControlText = { fontSize: 13, lineHeight: 18 };
export const incidentButtonStyle = {
    minHeight: 48,
    paddingVertical: 6,
    paddingHorizontal: 12,
};
export const incidentInputStyle = {
    ...incidentControlText,
    minHeight: 48,
    paddingVertical: 6,
};

export function useIncidentReferences(needOwners = true) {
    const { session } = useAuth();
    const scope = queryScope(session);
    const areas = useQuery({
        queryKey: incidentKeys.areas(scope),
        queryFn: getStayLocations,
        enabled: Boolean(session),
    });
    const owners = useQuery({
        queryKey: incidentKeys.owners(scope),
        queryFn: getIncidentOwners,
        enabled: Boolean(session) && needOwners,
    });
    return {
        areas: (areas.data ?? []).map((node) => {
            const item = stayLocation(node.id, areas.data ?? []);
            return {
                value: node.id,
                label: [item.location, item.room].filter(Boolean).join(' / '),
            };
        }),
        owners: (owners.data ?? []).map((owner) => ({
            value: owner.id,
            label: owner.fullName,
        })),
        loading: areas.isLoading || owners.isLoading,
        error: areas.isError || (needOwners && owners.isError),
        refresh: () => {
            void areas.refetch();
            if (needOwners) void owners.refetch();
        },
    };
}

export function IncidentPage({
    title,
    subtitle,
    rightAction,
    refreshing = false,
    refresh,
    children,
}: PropsWithChildren<{
    title: string;
    subtitle?: string;
    rightAction?: React.ReactNode;
    refreshing?: boolean;
    refresh?: () => void;
}>) {
    const router = useRouter();
    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <ManagerHeader
                        title={title}
                        subtitle={subtitle}
                        rightAction={rightAction}
                        onBack={() => {
                            if (router.canGoBack()) router.back();
                            else router.replace('/operations/dashboard');
                        }}
                    />
                </HeaderChrome>
                <HeaderScrollView
                    keyboardAware
                    contentContainerStyle={{
                        padding: 16,
                        gap: 12,
                        paddingBottom: 40,
                    }}
                    refreshControl={
                        refresh ? (
                            <RefreshControl
                                refreshing={refreshing}
                                onRefresh={refresh}
                            />
                        ) : undefined
                    }
                >
                    {children}
                </HeaderScrollView>
            </View>
        </ScrollHeaderScope>
    );
}

export function IncidentState({
    loading,
    error,
    empty,
    retry,
}: {
    loading?: boolean;
    error?: boolean;
    empty?: string;
    retry?: () => void;
}) {
    if (loading) return <AsyncState kind="loading" title="Loading…" />;
    if (error)
        return (
            <AsyncState
                kind="error"
                title="Could not load this information"
                action={
                    retry ? { label: 'Try again', onPress: retry } : undefined
                }
            />
        );
    return empty ? <AsyncState kind="empty" title={empty} /> : null;
}

export function IncidentSummaryCard({
    item,
    onOpen,
    affectsMyRoom,
}: {
    item: IncidentSummary;
    onOpen?: () => void;
    affectsMyRoom?: boolean;
}) {
    return (
        <SectionCard variant="grouped">
            <View className="gap-2">
                <Text className="text-base font-bold text-slate-900">
                    {item.title}
                </Text>
                <Text className="text-sm text-slate-600">
                    {item.code} ·{' '}
                    {item.type === 'WIFI' ? 'Wi-Fi' : ticketLabel(item.type)} ·{' '}
                    {ticketLabel(item.status)}
                </Text>
                {affectsMyRoom ? (
                    <Text className="text-sm font-semibold text-blue-800">
                        Affects your room
                    </Text>
                ) : null}
                {item.areas.length ? (
                    <Text className="text-sm text-slate-600">
                        {item.areas.map(areaName).join(' · ')}
                    </Text>
                ) : null}
                {item.nextUpdateDueAt ? (
                    <Text
                        className={
                            item.updateOverdue
                                ? 'text-sm text-amber-800'
                                : 'text-sm text-slate-600'
                        }
                    >
                        {item.updateOverdue ? 'Update overdue' : 'Next update'}{' '}
                        · {ticketTime(item.nextUpdateDueAt)}
                    </Text>
                ) : null}
                {item.estimatedRestoreAt ? (
                    <Text className="text-sm text-slate-600">
                        Estimated restoration ·{' '}
                        {ticketTime(item.estimatedRestoreAt)}
                    </Text>
                ) : null}
                {onOpen ? (
                    <ActionButton
                        size="compact"
                        label="View incident"
                        colorStyle="outline"
                        colorFamily="blue"
                        onPress={onOpen}
                    />
                ) : null}
            </View>
        </SectionCard>
    );
}

export function IncidentTimelineRow({
    item,
    note,
}: {
    item: PublicIncidentUpdate;
    note?: string;
}) {
    return (
        <SectionCard variant="grouped">
            <Text className="font-semibold text-slate-900">
                {ticketLabel(item.kind)}
                {item.toStatus ? ' · ' + ticketLabel(item.toStatus) : ''}
            </Text>
            <Text className="text-xs text-slate-600">
                {ticketTime(item.occurredAt)}
                {note ? ' · ' + note : ''}
            </Text>
            <Text selectable className="mt-2 text-sm text-slate-800">
                {item.message}
            </Text>
        </SectionCard>
    );
}

export function IncidentMultiChoice({
    label,
    options,
    values,
    onChange,
    disabled,
    compact,
}: {
    label: string;
    options: { value: string; label: string }[];
    values: string[];
    onChange: (values: string[]) => void;
    disabled?: boolean;
    compact?: boolean;
}) {
    return (
        <View className="gap-2">
            <ManagementChoice
                focusAppearance="border"
                variant="everyday"
                compact={compact}
                textStyle={compact ? incidentControlText : undefined}
                label={label}
                value=""
                disabled={disabled || values.length >= 50}
                options={options.filter(
                    (option) => !values.includes(option.value)
                )}
                onChange={(value) => onChange([...values, value])}
            />
            {values.map((value) => (
                <ActionButton
                    size="compact"
                    key={value}
                    variant="outline"
                    style={compact ? incidentButtonStyle : undefined}
                    textStyle={compact ? incidentControlText : undefined}
                    label={
                        'Remove ' +
                        (options.find((option) => option.value === value)
                            ?.label ?? value)
                    }
                    disabled={disabled}
                    onPress={() =>
                        onChange(values.filter((id) => id !== value))
                    }
                />
            ))}
        </View>
    );
}
