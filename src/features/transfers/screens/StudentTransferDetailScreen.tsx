import { roomAssignmentKeys } from '@/features/room-assignments/room-assignments.keys';
import { transferKeys } from '@/features/transfers/transfers.keys';
import { LabeledButton } from '@/components/ui/ActionButton';
import DomainStatusBadge from '@/components/data-display/DomainStatusBadge';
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
import { ReviewCard, ReviewFact, ReviewHeading } from '@/features/transfers/components/TransferReviewPresentation';
import { DormlyTypography } from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text, View } from 'react-native';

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
    const originLabel = room
        ? [room.location, room.room].filter(Boolean).join(' / ')
        : 'Not recorded';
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
                <>
                    <ReviewCard>
                        <View className="flex-row flex-wrap justify-between gap-dormly-8">
                            <View className="min-w-[160px] flex-1">
                                <ReviewHeading icon="swap-horizontal-outline" title="Room transfer request" />
                            </View>
                            <DomainStatusBadge domain="transfer" value={item.status} />
                        </View>
                        <View className="gap-dormly-8 border-t border-dormly-border-decorative pt-dormly-8">
                            <ReviewFact icon="business-outline" label="From room" value={originLabel} emphasized />
                            <ReviewFact icon="calendar-outline" label="Requested" value={serviceTime(item.createdAt)} emphasized />
                        </View>
                        {locations.isError ? (
                            <Text style={DormlyTypography.caption} className="text-dormly-text-secondary">
                                Room names are unavailable. Request details are still shown.
                            </Text>
                        ) : null}
                        <Text selectable style={DormlyTypography.caption} className="text-dormly-text-secondary">
                            Reference: {item.id}
                        </Text>
                    </ReviewCard>
                    <ReviewCard>
                        <ReviewHeading icon="chatbubble-outline" title="Your reason" />
                        <TransferNote>{item.reason || 'No reason provided'}</TransferNote>
                    </ReviewCard>
                    <ReviewCard>
                        <ReviewHeading icon="checkmark-done-outline" title="Review outcome" />
                        {item.status === 'PENDING' ? (
                            <FeatureInfo>
                                Management has not completed review of this request.
                            </FeatureInfo>
                        ) : (
                            <>
                                <ReviewFact icon="calendar-outline" label="Reviewed" value={serviceTime(item.reviewedAt)} />
                                <ReviewFact icon="person-outline" label="Reviewed by" value={item.reviewedBy || 'Not recorded'} />
                                <TransferNote>{item.reviewNote || 'No review note provided.'}</TransferNote>
                                {execution ? (
                                    <>
                                        <ReviewFact icon="swap-horizontal-outline" label="Room transfer" value={execution} />
                                        {item.toRoomId ? (
                                            <ReviewFact
                                                icon="bed-outline"
                                                label="Destination"
                                                emphasized
                                                value={destination
                                                    ? [destination.location, destination.room].filter(Boolean).join(' / ')
                                                    : 'Room name unavailable'}
                                            />
                                        ) : null}
                                        {item.executedAt ? (
                                            <ReviewFact icon="time-outline" label="Last attempt" value={serviceTime(item.executedAt)} />
                                        ) : null}
                                        {item.executionStatus === 'FAILED' && item.failureReason ? (
                                            <TransferNote>{item.failureReason}</TransferNote>
                                        ) : null}
                                    </>
                                ) : null}
                            </>
                        )}
                    </ReviewCard>
                </>
            ) : null}
            <LabeledButton
                colorStyle="primary"
                colorFamily="blue"
                size="form"
                accessibilityRole="button"
                accessibilityLabel="View current room"
                onPress={() => router.push('/student/room')}
                layoutClassName="self-end"
                className="flex-row items-center gap-dormly-8"
            >
                {({ label, icon }) => (
                    <>
                        {label({ children: 'View current room' })}
                        {icon((color) => <Ionicons name="arrow-forward-outline" size={18} color={color} />)}
                    </>
                )}
            </LabeledButton>
        </ServicePage>
    );
}

function TransferNote({ children }: { children: string }) {
    return (
        <View className="rounded-dormly-control bg-dormly-surface-subtle p-[10px]">
            <Text selectable style={DormlyTypography.supporting} className="text-dormly-text-secondary">
                {children}
            </Text>
        </View>
    );
}
