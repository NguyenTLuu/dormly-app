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
import { contractLink, stayLocation, stayStatus } from '@/features/room-assignments/student-stay.utils';
import { newestFirst, serviceTime } from '@/features/account/student-services.utils';
import { useState } from 'react';
import { Linking, Text, View } from 'react-native';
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
            <Text className="text-slate-800 text-lg font-bold">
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
            <Text className="text-slate-800 text-lg font-bold">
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
        <View className="bg-white border border-slate-200 rounded-2xl p-4 gap-3 shadow-dormly-card">
            <View className="flex-row gap-2 items-start">
                <Text className="text-slate-800 text-lg font-bold flex-1">
                    {room.room}
                </Text>
                <Text
                    className={`rounded-full px-3 py-1 text-xs font-bold ${status === 'Current' ? 'bg-green-100 text-green-800' : status === 'Scheduled' ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-600'}`}
                >
                    {status}
                </Text>
            </View>
            {room.location ? (
                <Text className="text-slate-600">{room.location}</Text>
            ) : null}
            <Text className="text-slate-700">
                Start: {serviceTime(stay.startDate)}
            </Text>
            <Text className="text-slate-700">
                End:{' '}
                {stay.endDate
                    ? serviceTime(stay.endDate)
                    : 'No end date recorded'}
            </Text>
            {stay.assignedBy ? (
                <Text className="text-slate-600 text-sm">
                    Assigned by: {stay.assignedBy}
                </Text>
            ) : null}
            {stay.notes ? (
                <>
                    <Text className="text-slate-800 font-bold">Notes</Text>
                    <Text selectable className="text-slate-600 leading-6">
                        {stay.notes}
                    </Text>
                </>
            ) : null}
            <Text className="text-slate-800 font-bold">Contract</Text>
            {url ? (
                <>
                    <Text
                        selectable
                        className="text-blue-700 text-xs leading-5"
                    >
                        {url}
                    </Text>
                    <LabeledButton
                        colorStyle="outline"
                        colorFamily="blue"
                        size="compact"
                        accessibilityRole="button"
                        disabled={opening}
                        onPress={() => void open()}
                        className="items-center"
                    >
                        {({ label: renderLabel }) => (
                            <>
                                {renderLabel({
                                    children: opening ? 'Opening...' : 'Open contract link',
                                })}
                            </>
                        )}
                    </LabeledButton>
                    <Text className="text-slate-500 text-xs">
                        Opens outside the app. The document provider may require
                        you to sign in.
                    </Text>
                </>
            ) : (
                <Text className="text-slate-600 leading-5">
                    {stay.contractUrl?.trim()
                        ? 'The stored contract link cannot be opened. Ask management for a valid document link.'
                        : 'No contract link has been provided for this stay.'}
                </Text>
            )}
            <Text selectable className="text-slate-500 text-xs">
                Assignment reference: {stay.roomAssignmentId}
            </Text>
        </View>
    );
}
