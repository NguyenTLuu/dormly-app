import { LabeledButton } from '@/components/ui/ActionButton';
import { DormlyColors as colors } from '@/theme/theme';
import type { ManagedAssignment } from '@/features/rooms/room-management.types';
import { assignmentWasCancelled } from '@/features/rooms/room-management.utils';
import { Ionicons } from '@expo/vector-icons';
import { Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { body, caption, card } from '@/features/rooms/components/room-detail.styles';
import { DetailFact, FactDivider } from '@/components/data-display/DetailFacts';

const assignmentDate = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
});

const assignmentTime = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
});

function formatAssignmentTime(value: string) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? 'Date unavailable'
        : `${assignmentDate.format(date)} ${assignmentTime.format(date)}`;
}

export function RoomAssignmentItem({
    assignment,
    name,
    roomPath,
    active,
    scheduled,
    highlighted = false,
    historyCard = false,
    onResident,
    onRoom,
    onContract,
    onMoveOut,
}: {
    assignment: ManagedAssignment;
    name: string;
    roomPath?: string;
    active: boolean;
    scheduled: boolean;
    highlighted?: boolean;
    historyCard?: boolean;
    onResident?: () => void;
    onRoom?: () => void;
    onContract?: () => void;
    onMoveOut?: () => void;
}) {
    const { width, fontScale } = useWindowDimensions();
    const stack = width < 360 || fontScale > 1.3;
    const status = assignmentWasCancelled(assignment)
        ? 'CANCELLED'
        : active
          ? 'CURRENT'
          : scheduled
            ? 'SCHEDULED'
            : 'ENDED';
    const formatTime = historyCard
        ? formatAssignmentTime
        : (value: string) => new Date(value).toLocaleString();
    const start = formatTime(assignment.startDate);
    const end = assignment.endDate
        ? formatTime(assignment.endDate)
        : 'Open-ended';
    const dates = `${start} \u2192 ${end}`;
    const badge = (
        <Text
            style={[
                caption,
                {
                    alignSelf: 'flex-start',
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 8,
                    backgroundColor: active
                        ? colors.status.success
                        : scheduled
                          ? colors.status.warning
                          : colors.status.neutral,
                    color: active
                        ? colors.status.onSuccess
                        : scheduled
                          ? colors.status.onWarning
                          : colors.status.onNeutral,
                },
            ]}
        >
            {status}
        </Text>
    );
    const identityLayout = {
        flex: 1,
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    } as const;
    const identity = (
        <>
            <View
                style={{
                    width: historyCard ? 36 : 28,
                    height: historyCard ? 36 : 28,
                    borderRadius: historyCard ? 18 : 14,
                    backgroundColor: colors.action.secondary,
                    alignItems: 'center',
                    justifyContent: 'center',
                }}
            >
                <Ionicons
                    name="person-outline"
                    size={18}
                    color={colors.action.primary}
                    accessible={false}
                />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
                <Text
                    style={[
                        body,
                        {
                            color: colors.text.primary,
                            fontWeight: highlighted ? '700' : '500',
                            ...(historyCard
                                ? { fontSize: 16, lineHeight: 22 }
                                : {}),
                        },
                    ]}
                >
                    {name}
                </Text>
                <Text style={[caption, { color: colors.text.muted }]}>
                    {roomPath || 'Room unavailable'}
                </Text>
            </View>
        </>
    );
    return (
        <View
            style={{
                padding: 12,
                gap: historyCard ? 12 : 8,
                borderRadius: historyCard ? 16 : 12,
                borderWidth: highlighted ? 0 : 1,
                boxShadow: highlighted ? card.boxShadow : undefined,
                borderColor: colors.border.decorative,
                backgroundColor: colors.surface.default,
            }}
        >
            <View className="flex-row items-center gap-dormly-8">
                {onResident ? (
                    <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={`View resident ${name}`}
                        onPress={onResident}
                        activeOpacity={0.7}
                        style={identityLayout}
                    >
                        {identity}
                    </TouchableOpacity>
                ) : (
                    <View style={identityLayout}>{identity}</View>
                )}
                {highlighted && !stack ? badge : null}
                {onRoom ? (
                    <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel="Open room details"
                        onPress={onRoom}
                        style={{
                            width: 48,
                            minHeight: 48,
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Ionicons
                            name={
                                highlighted ? 'location-outline' : 'bed-outline'
                            }
                            size={18}
                            color={colors.action.primary}
                            accessible={false}
                        />
                    </TouchableOpacity>
                ) : null}
            </View>
            {highlighted && stack ? badge : null}
            {historyCard ? (
                <>
                    <View
                        style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 12,
                            padding: 12,
                            borderRadius: 12,
                            backgroundColor: colors.status.info,
                        }}
                    >
                        <Ionicons
                            name="calendar-outline"
                            size={20}
                            color={colors.action.primary}
                            accessible={false}
                        />
                        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                            <Text
                                style={[
                                    caption,
                                    { color: colors.text.secondary },
                                ]}
                            >
                                Assignment period
                            </Text>
                            <View
                                style={{
                                    flexDirection: 'row',
                                    flexWrap: 'wrap',
                                    alignItems: 'center',
                                    gap: 6,
                                }}
                            >
                                <Text
                                    style={[
                                        body,
                                        {
                                            color: colors.text.primary,
                                            fontWeight: '700',
                                        },
                                    ]}
                                >
                                    {start}
                                </Text>
                                <Text
                                    style={[
                                        body,
                                        { color: colors.text.secondary },
                                    ]}
                                >
                                    →
                                </Text>
                                <Text
                                    style={[
                                        body,
                                        assignment.endDate
                                            ? {
                                                  color: colors.text.primary,
                                                  fontWeight: '700',
                                              }
                                            : {
                                                  color: colors.status
                                                      .onSuccess,
                                                  backgroundColor:
                                                      colors.status.success,
                                                  borderRadius: 8,
                                                  paddingHorizontal: 8,
                                                  paddingVertical: 4,
                                                  fontWeight: '600',
                                              },
                                    ]}
                                >
                                    {end}
                                </Text>
                            </View>
                        </View>
                    </View>
                    {assignment.assignedBy ? (
                        <View
                            style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 8,
                                borderTopWidth: 1,
                                borderTopColor: colors.border.decorative,
                                paddingTop: 10,
                            }}
                        >
                            <Ionicons
                                name="person-outline"
                                size={18}
                                color={colors.action.primary}
                                accessible={false}
                            />
                            <Text
                                style={[
                                    body,
                                    {
                                        flex: 1,
                                        color: colors.text.secondary,
                                        fontWeight: '600',
                                    },
                                ]}
                            >
                                Assigned by: {assignment.assignedBy}
                            </Text>
                        </View>
                    ) : null}
                </>
            ) : highlighted ? (
                <View
                    style={{
                        flexDirection: stack ? 'column' : 'row',
                        paddingVertical: 4,
                        gap: 12,
                    }}
                >
                    <DetailFact
                        icon="calendar-outline"
                        label="Assigned time"
                        value={dates}
                    />
                    {assignment.assignedBy ? (
                        <>
                            <FactDivider stacked={stack} />
                            <DetailFact
                                icon="person-outline"
                                label="Assigned by"
                                value={assignment.assignedBy}
                            />
                        </>
                    ) : null}
                </View>
            ) : (
                <>
                    {badge}
                    <Text style={[caption, { color: colors.text.secondary }]}>
                        {dates}
                    </Text>
                    {assignment.assignedBy ? (
                        <Text style={[caption, { color: colors.text.muted }]}>
                            Assigned by: {assignment.assignedBy}
                        </Text>
                    ) : null}
                </>
            )}
            {assignment.notes ? (
                <Text
                    selectable
                    style={[body, { color: colors.text.secondary }]}
                >
                    {assignment.notes}
                </Text>
            ) : null}
            {onContract || (active && onMoveOut) ? (
                <View
                    className="flex-row flex-wrap gap-dormly-8"
                    style={
                        highlighted
                            ? {
                                  borderTopWidth: 1,
                                  borderTopColor: colors.border.decorative,
                                  justifyContent: 'center',
                              }
                            : undefined
                    }
                >
                    {onContract ? (
                        <LabeledButton
                            size="compact"
                            colorStyle="ghost"
                            colorFamily="blue"
                            accessibilityRole="button"
                            onPress={onContract}
                            style={{
                                minHeight: 48,
                                paddingHorizontal: 8,
                                justifyContent: 'center',
                            }}
                        >
                            {({ label: renderLabel }) => (
                                <>
                                    {renderLabel({ style: body, children: <>Open contract</> })}
                                </>
                            )}
                        </LabeledButton>
                    ) : null}
                    {active && onMoveOut ? (
                        <LabeledButton
                            size="compact"
                            colorStyle="ghost"
                            colorFamily="red"
                            accessibilityRole="button"
                            onPress={onMoveOut}
                            style={{
                                minHeight: 48,
                                paddingHorizontal: 8,
                                justifyContent: 'center',
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 8,
                            }}
                        >
                            {({ label: renderLabel, icon: renderIcon }) => (
                                <>
                                    {highlighted
                                        ? renderIcon((color) => (
                                              <Ionicons
                                                  name="log-out-outline"
                                                  size={18}
                                                  color={color}
                                                  accessible={false}
                                              />
                                          ))
                                        : null}
                                    {renderLabel({
                                        style: [
                                            body,
                                            { fontWeight: highlighted ? '600' : undefined },
                                        ],
                                        children: <>Move out resident</>,
                                    })}
                                </>
                            )}
                        </LabeledButton>
                    ) : null}
                </View>
            ) : null}
        </View>
    );
}
