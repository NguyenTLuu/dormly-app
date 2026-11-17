import { getMyTransfer } from '@/api/transferApi';
import { getStayLocations } from '@/api/studentStayApi';
import { useAuth } from '@/auth/AuthContext';
import FeatureInfo from '@/components/FeatureInfo';
import ServicePage, {
    ServiceState,
} from '@/components/student-services/ServicePage';
import { useStudentServiceQuery } from '@/hooks/useStudentServiceQuery';
import { serviceTime } from '@/utils/student-services';
import { stayLocation } from '@/utils/student-stay';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text, TouchableOpacity, View } from 'react-native';
import { TransferBadge } from './MyTransfersScreen';

export default function StudentTransferDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const { session } = useAuth();
    const router = useRouter();
    const query = useStudentServiceQuery(['transfer', id], () =>
        getMyTransfer(id, session!.userId)
    );
    const locations = useStudentServiceQuery(
        ['stay-locations'],
        getStayLocations
    );
    const item = query.data;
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
                <View className="bg-white border border-slate-200 rounded-2xl p-4 gap-4">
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
                            {item.status === 'APPROVED' ? (
                                <FeatureInfo>
                                    The request record does not include a
                                    destination room. Check Room or Stay &
                                    contract for your current accommodation.
                                </FeatureInfo>
                            ) : null}
                        </>
                    )}
                    <Text selectable className="text-slate-500 text-xs">
                        Reference: {item.id}
                    </Text>
                </View>
            ) : null}
            <TouchableOpacity
                accessibilityRole="button"
                onPress={() => router.push('/room')}
                className="py-3 items-center"
            >
                <Text className="text-blue-700 font-bold">
                    View current room
                </Text>
            </TouchableOpacity>
        </ServicePage>
    );
}
