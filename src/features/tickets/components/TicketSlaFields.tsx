import FormField from '@/components/forms/FormField';
import { DormlyColors as colors, DormlyTypography } from '@/theme/theme';
import { ticketTime } from '@/features/tickets/student-tickets.utils';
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
    const separator = value.indexOf('T');
    const date = separator < 0 ? value : value.slice(0, separator);
    const time = separator < 0 ? '' : value.slice(separator + 1);
    const change = (nextDate: string, nextTime: string) =>
        onChange(nextDate || nextTime ? `${nextDate}T${nextTime}` : '');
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
            <View className="flex-row gap-dormly-8">
                <View style={{ flex: 1.5, minWidth: 0 }}>
                    <FormField
                        label="Date"
                        accessibilityLabel={`${title} date`}
                        placeholder="YYYY-MM-DD"
                        value={date}
                        onChangeText={(next) => change(next, time)}
                        editable={!disabled}
                        maxLength={10}
                        autoCapitalize="none"
                        autoCorrect={false}
                        focusAppearance="border"
                        labelStyle={DormlyTypography.caption}
                        style={{
                            ...DormlyTypography.supporting,
                            minHeight: 48,
                        }}
                    />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                    <FormField
                        label="Time"
                        accessibilityLabel={`${title} time`}
                        placeholder="HH:mm"
                        value={time}
                        onChangeText={(next) => change(date, next)}
                        editable={!disabled}
                        maxLength={5}
                        autoCapitalize="none"
                        autoCorrect={false}
                        focusAppearance="border"
                        labelStyle={DormlyTypography.caption}
                        style={{
                            ...DormlyTypography.supporting,
                            minHeight: 48,
                        }}
                    />
                </View>
            </View>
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
