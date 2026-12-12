import { roomAssignmentKeys } from '@/features/room-assignments/room-assignments.keys';
import { transferKeys } from '@/features/transfers/transfers.keys';
import { LabeledButton } from '@/components/ui/ActionButton';
import { getMyTransfer } from '@/features/transfers/transfer.api';
import { getStayLocations } from '@/features/room-assignments/student-stay.api';
import { useAuth } from '@/providers/AuthProvider';
import FeatureInfo from '@/components/feedback/FeatureInfo';
import ServicePage, {
    ServiceState,
} from '@/features/account/components/ServicePage';
import { useStudentServiceQuery } from '@/features/account/hooks/useStudentServiceQuery';
import { serviceTime } from '@/features/account/student-services.utils';
import { stayLocation } from '@/features/room-assignments/student-stay.utils';
import { transferExecutionLabel } from '@/features/transfers/transfer-review.utils';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { TransferBadge } from './MyTransfersScreen';

export default function StudentTransferDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const { session } = useAuth();
    const router = useRouter();
    const query = useStudentServiceQuery(transferKeys.studentDetail(id), () =>
        getMyTransfer(id, session!.userId)
    );
    const locations = useStudentServiceQuery(
        roomAssignmentKeys.stayLocations,
        getStayLocations
    );
    const item = query.data;
    const execution = item && transferExecutionLabel(item);
    const destination = item?.toRoomId && locations.data
        ? stayLocation(item.toRoomId, locations.data)
        : null;
    const room = item?.fromRoomId
        ? stayLocation(item.fromRoomId, locations.data ?? [])
        : null;
    return (
        <ServicePage
            title="Transfer request"
            subtitle="Request details and management review"
            refreshing={query.isRefetching}
            onRefresh={() => {
                void query.refetch();
                void locations.refetch();
            }}
        >
            {query.isLoading ? (
                <ServiceState loading title="Loading transfer request..." />
            ) : null}
            {query.isError ? (
                <ServiceState
                    title="Could not refresh request"
                    retry={() => void query.refetch()}
                />
            ) : null}
            {item === null ? (
                <ServiceState
                    title="Request unavailable"
                    message="This request was removed or does not belong to your account. Return to My transfers to choose another request."
                />
            ) : null}
            {item ? (
                <View className="bg-white border border-slate-200 rounded-2xl p-4 gap-4 shadow-dormly-card">
                    <TransferBadge status={item.status} />
                    <Text className="text-slate-800 text-lg font-bold">
                        Your reason
                    </Text>
                    <Text selectable className="text-slate-700 leading-6">
                        {item.reason}
                    </Text>
                    <Text className="text-slate-600">
                        Submitted: {serviceTime(item.createdAt)}
                    </Text>
                    <Text className="text-slate-600">
                        Origin room: {room?.room || 'Not recorded'}
                    </Text>
                    {room?.location ? (
                        <Text className="text-slate-600">{room.location}</Text>
                    ) : null}
                    {locations.isError ? (
                        <Text className="text-slate-500 text-xs">
                            Room names are unavailable. Request details are
                            still shown.
                        </Text>
                    ) : null}
                    {item.status === 'PENDING' ? (
                        <FeatureInfo>
                            Management has not completed review of this request.
                        </FeatureInfo>
                    ) : (
                        <>
                            <Text className="text-slate-800 font-bold">
                                Review result
                            </Text>
                            <Text className="text-slate-600">
                                Reviewed: {serviceTime(item.reviewedAt)}
                            </Text>
                            <Text className="text-slate-600">
                                Reviewed by: {item.reviewedBy || 'Not recorded'}
                            </Text>
                            <Text
                                selectable
                                className="text-slate-700 leading-6"
                            >
                                {item.reviewNote || 'No review note provided.'}
                            </Text>
                            {execution ? (
                                <>
                                    <FeatureInfo>{execution}</FeatureInfo>
                                    {item.toRoomId ? (
                                        <Text className="text-slate-600">
                                            Destination: {destination
                                                ? [destination.location, destination.room].filter(Boolean).join(' / ')
                                                : 'Room name unavailable'}
                                        </Text>
                                    ) : null}
                                    {item.executedAt ? (
                                        <Text className="text-slate-600">
                                            Last attempt: {serviceTime(item.executedAt)}
                                        </Text>
                                    ) : null}
                                    {item.executionStatus === 'FAILED' && item.failureReason ? (
                                        <Text selectable className="text-slate-700">
                                            {item.failureReason}
                                        </Text>
                                    ) : null}
                                </>
                            ) : null}
                        </>
                    )}
                    <Text selectable className="text-slate-500 text-xs">
                        Reference: {item.id}
                    </Text>
                </View>
            ) : null}
            <LabeledButton
                colorStyle="outline"
                colorFamily="blue"
                size="compact"
                accessibilityRole="button"
                onPress={() => router.push('/student/room')}
                className="items-center"
            >
                {({ label: renderLabel }) => (
                    <>{renderLabel({ children: <>View current room</> })}</>
                )}
            </LabeledButton>
        </ServicePage>
    );
}
