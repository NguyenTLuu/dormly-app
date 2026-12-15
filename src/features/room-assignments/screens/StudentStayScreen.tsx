import { roomAssignmentKeys } from '@/features/room-assignments/room-assignments.keys';
import { LabeledButton } from '@/components/ui/ActionButton';
import {
    getMyCurrentStay,
    getMyStayHistory,
    getStayLocations,
} from '@/features/room-assignments/student-stay.api';
import FeatureInfo from '@/components/feedback/FeatureInfo';
import ServicePage, {
    ServiceState,
} from '@/features/account/components/ServicePage';
import { useStudentServiceQuery } from '@/features/account/hooks/useStudentServiceQuery';
import type { BuildingNode, CurrentRoomAssignment } from '@/features/rooms/room.types';
import { contractLink, formatStayDateTime, stayLocation, stayStatus } from '@/features/room-assignments/student-stay.utils';
import { newestFirst } from '@/features/account/student-services.utils';
import { DormlyColors as colors } from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Linking, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { toast } from 'sonner-native';

export default function StudentStayScreen() {
    const current = useStudentServiceQuery(roomAssignmentKeys.stayCurrent, getMyCurrentStay);
    const history = useStudentServiceQuery(roomAssignmentKeys.stayHistory, getMyStayHistory);
    const locations = useStudentServiceQuery(
        roomAssignmentKeys.stayLocations,
        getStayLocations
    );
    const refresh = () => {
        void current.refetch();
        void history.refetch();
        void locations.refetch();
    };
    const previous = [...(history.data ?? [])]
        .filter(
            (item) => item.roomAssignmentId !== current.data?.roomAssignmentId
        )
        .sort((a, b) => newestFirst(a.startDate, b.startDate));
    return (
        <ServicePage
            title="Stay & contract"
            subtitle="Your accommodation records and contract links"
            refreshing={
                current.isRefetching ||
                history.isRefetching ||
                locations.isRefetching
            }
            onRefresh={refresh}
        >
            <FeatureInfo>
                View your current stay and previous or scheduled assignments.
                Contract links are supplied by dormitory management. Contact the
                office if a record or contract is missing.
            </FeatureInfo>
            {locations.isError ? (
                <ServiceState
                    title="Room names could not be refreshed"
                    message="Your stay dates and contract links remain available below."
                    retry={() => void locations.refetch()}
                />
            ) : null}
            <Text accessibilityRole="header" style={type.section} className="font-semibold text-dormly-text-primary">
                Current stay
            </Text>
            {current.isLoading ? (
                <ServiceState loading title="Loading your current stay..." />
            ) : null}
            {current.isError ? (
                <ServiceState
                    title="Could not refresh your current stay"
                    retry={() => void current.refetch()}
                />
            ) : null}
            {current.data ? (
                <StayCard stay={current.data} nodes={locations.data ?? []} />
            ) : current.data === null ? (
                <ServiceState
                    title="No current room assignment"
                    message="You can still review your stay history below. Contact management if you expect an active assignment."
                />
            ) : null}
            <Text accessibilityRole="header" style={type.section} className="font-semibold text-dormly-text-primary">
                Other stay records
            </Text>
            {history.isLoading ? (
                <ServiceState loading title="Loading stay history..." />
            ) : null}
            {history.isError ? (
                <ServiceState
                    title="Could not refresh stay history"
                    retry={() => void history.refetch()}
                />
            ) : null}
            {previous.map((stay) => (
                <StayCard
                    key={stay.roomAssignmentId}
                    stay={stay}
                    nodes={locations.data ?? []}
                />
            ))}
            {!history.isLoading && !history.isError && previous.length === 0 ? (
                <ServiceState
                    title="No other stays recorded"
                    message="Earlier and scheduled stays will appear here when available."
                />
            ) : null}
        </ServicePage>
    );
}

function StayCard({
    stay,
    nodes,
}: {
    stay: CurrentRoomAssignment;
    nodes: BuildingNode[];
}) {
    const [opening, setOpening] = useState(false);
    const room = stayLocation(stay.roomNodeId, nodes);
    const url = contractLink(stay.contractUrl);
    const status = stayStatus(stay);
    const { width, fontScale } = useWindowDimensions();
    const stacked = width < 360 || fontScale > 1.3;
    const badge = status === 'Current'
        ? { background: colors.status.success, foreground: colors.status.onSuccess }
        : status === 'Scheduled'
            ? { background: colors.status.info, foreground: colors.status.onInfo }
            : { background: colors.status.neutral, foreground: colors.status.onNeutral };
    const facts = [
        { label: 'Start', icon: 'calendar-outline', value: formatStayDateTime(stay.startDate) },
        { label: 'End', icon: 'calendar-clear-outline', value: stay.endDate ? formatStayDateTime(stay.endDate) : 'No end date recorded' },
        ...(stay.assignedBy ? [{ label: 'Assigned by', icon: 'person-outline', value: stay.assignedBy } as const] : []),
    ] as const;
    const open = async () => {
        if (!url || opening) return;
        setOpening(true);
        try {
            await Linking.openURL(url);
        } catch {
            toast.error('Could not open contract', {
                description:
                    'The link may be expired or require sign-in. Contact management if it remains unavailable.',
            });
        } finally {
            setOpening(false);
        }
    };
    return (
        <View className="gap-dormly-12 rounded-dormly-16 border border-dormly-border-decorative bg-white p-dormly-12 shadow-dormly-card">
            <View
                pointerEvents="none"
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                className="absolute inset-0 items-end overflow-hidden rounded-dormly-16"
            >
                <Svg width="36%" height={56} viewBox="0 0 140 56" preserveAspectRatio="none">
                    <Path d="M0 0H140V56C76 56 56 22 0 0Z" fill={colors.action.secondary} opacity={0.65} />
                </Svg>
            </View>
            <View className={`gap-dormly-8 ${stacked ? 'items-start' : 'flex-row items-center'}`}>
                <View className={`flex-row items-center gap-dormly-8 ${stacked ? 'w-full' : 'min-w-0 flex-1'}`}>
                    <StayIcon name="bed-outline" prominent />
                    <View className="min-w-0 flex-1 items-start gap-dormly-4 border-l border-dormly-border-decorative pl-dormly-8">
                        <Text accessibilityRole="header" style={type.title} className="font-bold text-dormly-text-primary">
                            {room.room}
                        </Text>
                        {room.location ? (
                            <Text style={type.caption} className="rounded-[8px] bg-dormly-status-info px-dormly-8 py-dormly-4 font-medium text-dormly-text-secondary">
                                {room.location}
                            </Text>
                        ) : null}
                    </View>
                </View>
                <View className={`shrink flex-row items-center gap-dormly-4 rounded-[8px] px-dormly-8 py-dormly-4 ${stacked ? 'max-w-full' : 'max-w-[40%]'}`} style={{ backgroundColor: badge.background }}>
                    <View accessible={false} className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: badge.foreground }} />
                    <Text className="shrink font-semibold" style={[type.caption, { color: badge.foreground }]}>
                        {status}
                    </Text>
                </View>
            </View>
            <View className="border-t border-dormly-border-decorative pt-dormly-4">
                {facts.map(({ label, icon, value }, index) => (
                    <View key={label} className="flex-row items-center gap-dormly-8">
                        <StayIcon name={icon} />
                        <View className={`min-h-[40px] min-w-0 flex-1 py-dormly-8 ${index > 0 ? 'border-t border-dormly-border-decorative' : ''} ${stacked ? 'gap-dormly-4' : 'flex-row items-center gap-dormly-8'}`}>
                            <Text style={type.body} className={`text-dormly-text-secondary ${stacked ? '' : 'w-1/3'}`}>
                                {label}
                            </Text>
                            <Text style={type.body} selectable={label === 'Assigned by'} className={`font-semibold text-dormly-text-primary ${stacked ? '' : 'min-w-0 flex-1'}`}>
                                {value}
                            </Text>
                        </View>
                    </View>
                ))}
            </View>
            {stay.notes ? (
                <View className="gap-dormly-4">
                    <Text style={type.section} className="font-semibold text-dormly-text-primary">Notes</Text>
                    <Text selectable style={type.body} className="text-dormly-text-secondary">
                        {stay.notes}
                    </Text>
                </View>
            ) : null}
            <View className="flex-row items-start gap-dormly-8 rounded-dormly-12 bg-dormly-status-info p-dormly-12">
                <StayIcon name="document-text-outline" prominent />
                <View className="min-w-0 flex-1 gap-dormly-4 border-l border-dormly-action-secondary pl-dormly-8">
                    <Text accessibilityRole="header" style={type.section} className="font-semibold text-dormly-text-primary">
                        Contract
                    </Text>
                    {url ? (
                        <>
                            <Text selectable style={type.caption} className="text-dormly-action-primary">
                                {url}
                            </Text>
                            <LabeledButton
                                colorStyle="ghost"
                                colorFamily="blue"
                                size="standard"
                                accessibilityRole="button"
                                disabled={opening}
                                onPress={() => void open()}
                                style={{ alignSelf: 'flex-start', maxWidth: '100%' }}
                            >
                                {({ label }) => label({ children: opening ? 'Opening...' : 'Open contract link' })}
                            </LabeledButton>
                            <Text style={type.caption} className="text-dormly-text-secondary">
                                Opens outside the app. The document provider may require you to sign in.
                            </Text>
                        </>
                    ) : (
                        <Text style={type.body} className="text-dormly-text-secondary">
                            {stay.contractUrl?.trim()
                                ? 'The stored contract link cannot be opened. Ask management for a valid document link.'
                                : 'No contract link has been provided for this stay.'}
                        </Text>
                    )}
                </View>
            </View>
            <Text selectable style={type.caption} className="font-medium text-dormly-text-secondary">
                Assignment reference: {stay.roomAssignmentId}
            </Text>
        </View>
    );
}

function StayIcon({ name, prominent = false }: {
    name: keyof typeof Ionicons.glyphMap;
    prominent?: boolean;
}) {
    return (
        <View className={`shrink-0 items-center justify-center ${prominent ? 'h-[36px] w-[36px] rounded-dormly-12 bg-dormly-action-secondary' : 'h-[28px] w-[28px] rounded-[8px] bg-dormly-status-info'}`}>
            <Ionicons name={name} size={prominent ? 22 : 18} color={colors.action.primary} accessible={false} />
        </View>
    );
}

const type = StyleSheet.create({
    title: { fontSize: 16, lineHeight: 22 },
    section: { fontSize: 14, lineHeight: 20 },
    body: { fontSize: 13, lineHeight: 18 },
    caption: { fontSize: 12, lineHeight: 16 },
});
