import DateTimeFields from '@/components/forms/DateTimeFields';
import { DormlyColors as colors, DormlyTypography } from '@/theme/theme';
import { ticketTime } from '@/features/tickets/student-tickets.utils';
import { splitDateTimeInput } from '@/utils/date-time-input';
import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

function DeadlineField({
    title,
    icon,
    current,
    value,
    onChange,
    disabled,
}: {
    title: string;
    icon: 'time-outline' | 'checkmark-done-outline';
    current?: string | null;
    value: string;
    onChange: (value: string) => void;
    disabled: boolean;
}) {
    const { date, time } = splitDateTimeInput(value);
    return (
        <View
            style={{
                borderWidth: 1,
                borderColor: colors.border.decorative,
                borderRadius: 12,
                padding: 12,
                gap: 8,
            }}
        >
            <View className="flex-row items-center gap-dormly-8">
                <View
                    style={{
                        width: 28,
                        height: 28,
                        borderRadius: 8,
                        backgroundColor: colors.status.info,
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <Ionicons
                        name={icon}
                        size={18}
                        color={colors.action.primary}
                        accessible={false}
                    />
                </View>
                <Text
                    style={[
                        DormlyTypography.supporting,
                        {
                            color: colors.text.primary,
                            fontWeight: '600',
                            flex: 1,
                        },
                    ]}
                >
                    {title}
                </Text>
            </View>
            <Text
                style={[
                    DormlyTypography.caption,
                    { color: colors.text.secondary },
                ]}
            >
                Current: {current ? ticketTime(current) : 'Not set'}
            </Text>
            <DateTimeFields
                label={title}
                showLabel={false}
                value={value}
                onChange={onChange}
                disabled={disabled}
                inputProps={{
                    labelStyle: DormlyTypography.caption,
                    style: { ...DormlyTypography.supporting, minHeight: 48 },
                }}
            />
            {Boolean(date) !== Boolean(time) ? (
                <Text style={[DormlyTypography.caption, { color: colors.text.secondary }]}>
                    Enter both a date and a time to update this deadline.
                </Text>
            ) : null}
        </View>
    );
}

/** Empty drafts keep the current deadline; validation and local-to-UTC conversion remain in the command layer. */
export default function TicketSlaFields({
    responseValue,
    resolutionValue,
    onResponseChange,
    onResolutionChange,
    currentResponse,
    currentResolution,
    disabled,
}: {
    responseValue: string;
    resolutionValue: string;
    onResponseChange: (value: string) => void;
    onResolutionChange: (value: string) => void;
    currentResponse?: string | null;
    currentResolution?: string | null;
    disabled: boolean;
}) {
    return (
        <View className="gap-dormly-12">
            <DeadlineField
                title="First response deadline"
                icon="time-outline"
                current={currentResponse}
                value={responseValue}
                onChange={onResponseChange}
                disabled={disabled}
            />
            <DeadlineField
                title="Resolution deadline"
                icon="checkmark-done-outline"
                current={currentResolution}
                value={resolutionValue}
                onChange={onResolutionChange}
                disabled={disabled}
            />
        </View>
    );
}
