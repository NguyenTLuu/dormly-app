import FormField, { type FormFieldProps } from '@/components/forms/FormField';
import {
    dateInputError,
    formatDateInput,
    formatTimeInput,
    joinDateTimeInput,
    splitDateTimeInput,
    timeInputError,
} from '@/utils/date-time-input';
import { Text, View, useWindowDimensions } from 'react-native';

export default function DateTimeFields({
    label, value, onChange, disabled, timeOptional = false, showLabel = true, inputProps,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
    timeOptional?: boolean;
    showLabel?: boolean;
    inputProps?: Pick<FormFieldProps, 'labelStyle' | 'style' | 'helperTextStyle'>;
}) {
    const { width, fontScale } = useWindowDimensions();
    const stack = width < 360 || fontScale > 1.3;
    const { date, time } = splitDateTimeInput(value);
    return (
        <View className="gap-dormly-8">
            {showLabel ? (
                <Text style={inputProps?.labelStyle} className="font-semibold text-dormly-text-primary">{label}</Text>
            ) : null}
            <View style={{ flexDirection: stack ? 'column' : 'row', gap: 8 }}>
                <FormField
                    {...inputProps}
                    label="Date"
                    accessibilityLabel={`${label} date`}
                    placeholder="DD/MM/YYYY"
                    keyboardType="number-pad"
                    focusAppearance="border"
                    value={date}
                    onChangeText={(next) => onChange(joinDateTimeInput(formatDateInput(next), time))}
                    error={dateInputError(date)}
                    disabled={disabled}
                    containerProps={{ style: stack ? undefined : { flex: 3, minWidth: 0 } }}
                />
                <FormField
                    {...inputProps}
                    label="Time"
                    requirement={timeOptional ? 'optional' : undefined}
                    accessibilityLabel={`${label} time`}
                    placeholder="HH:mm"
                    keyboardType="number-pad"
                    focusAppearance="border"
                    value={time}
                    onChangeText={(next) => onChange(joinDateTimeInput(date, formatTimeInput(next)))}
                    error={timeInputError(time)}
                    disabled={disabled}
                    containerProps={{ style: stack ? undefined : { flex: 2, minWidth: 0 } }}
                />
            </View>
        </View>
    );
}
