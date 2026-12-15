import FormField from '@/components/forms/FormField';
import {
    validateIncidentDateTime,
    type IncidentPublishErrors,
    type IncidentPublishInputs,
    type IncidentPublishTimeField,
} from '@/features/incidents/incidents.utils';
import { formatDateInput, formatTimeInput } from '@/utils/date-time-input';
import { useWindowDimensions, View } from 'react-native';
import { incidentInputStyle } from './IncidentControls';
import FieldHeading, { type IncidentFieldIcon } from './IncidentFieldHeading';

const fields = [
    { key: 'detected', label: 'Detected at', icon: 'clock-outline', hint: 'When the incident was first noticed, in Vietnam time.' },
    { key: 'message', label: 'Message', icon: 'message-text-outline', hint: 'Explain what happened and how residents are affected. Use 10–4,000 characters.', placeholder: 'Describe the disruption and its impact', multiline: true },
    { key: 'due', label: 'Next update', icon: 'calendar-clock', hint: 'When residents can expect the next update, in Vietnam time.' },
    { key: 'estimate', label: 'Estimated restoration', icon: 'calendar-check-outline', hint: 'Enter an expected restoration time in Vietnam time, if known.', optional: true },
    { key: 'workaround', label: 'Workaround', icon: 'lightbulb-outline', hint: 'Share a temporary alternative if available. Up to 2,000 characters.', placeholder: 'Describe a temporary alternative', multiline: true, optional: true },
] as const satisfies readonly {
    key: keyof IncidentPublishInputs;
    label: string;
    icon: IncidentFieldIcon;
    hint: string;
    placeholder?: string;
    multiline?: boolean;
    optional?: boolean;
}[];

export default function IncidentPublishDetails({
    values, errors, onChangeText, onChangeTime, disabled, mode = 'create',
}: {
    values: IncidentPublishInputs;
    errors?: IncidentPublishErrors;
    onChangeText: (field: 'message' | 'workaround', value: string) => void;
    onChangeTime: (field: IncidentPublishTimeField, part: 'date' | 'time', value: string) => void;
    disabled: boolean;
    mode?: 'create' | 'edit' | 'areas';
}) {
    const { width, fontScale } = useWindowDimensions();
    const stack = width < 360 || fontScale > 1.3;
    const visibleFields = fields.filter(({ key }) =>
        mode === 'create' || (mode === 'edit' ? key === 'message' : key !== 'detected')
    );
    return (
        <View className="gap-dormly-16">
            {visibleFields.map((field) => {
                const { key, label, icon, hint } = field;
                const title = mode === 'edit' ? 'Reason' : label;
                if (key === 'message' || key === 'workaround') return (
                    <FormField
                        key={key}
                        label={title}
                        requirement={key === 'workaround' ? 'optional' : 'required'}
                        renderLabel={(nativeID) => (
                            <FieldHeading
                                title={key === 'workaround' ? `${title} (optional)` : title}
                                hint={mode === 'edit' ? 'Explain why these incident details are changing.' : hint}
                                icon={icon}
                                nativeID={nativeID}
                            />
                        )}
                        focusAppearance="border"
                        placeholder={mode === 'edit' ? 'Enter the reason for this change' : field.placeholder}
                        value={values[key]}
                        onChangeText={(value) => onChangeText(key, value)}
                        error={errors?.[key]}
                        disabled={disabled}
                        autoCapitalize="none"
                        multiline
                        style={[incidentInputStyle, { minHeight: 80 }]}
                    />
                );

                const optional = key === 'estimate';
                const { date, time } = values[key];
                const draftErrors = validateIncidentDateTime(values[key], !optional).errors;
                return (
                    <View key={key} className="gap-dormly-8">
                        <FieldHeading title={optional ? `${label} (optional)` : label} hint={hint} icon={icon} />
                        <View className={`gap-dormly-8 ${stack ? '' : 'flex-row'}`}>
                            <FormField
                                label="Date"
                                accessibilityLabel={`${label} date, day month year`}
                                focusAppearance="border"
                                placeholder="DD/MM/YYYY"
                                keyboardType="number-pad"
                                value={date}
                                onChangeText={(value) => onChangeTime(key, 'date', formatDateInput(value))}
                                error={errors?.[key]?.date ?? (date.length === 10 ? draftErrors.date : undefined)}
                                disabled={disabled}
                                style={incidentInputStyle}
                                containerProps={{ style: stack ? undefined : { flex: 3, minWidth: 0 } }}
                            />
                            <FormField
                                label="Time"
                                accessibilityLabel={`${label} time, 24-hour format`}
                                focusAppearance="border"
                                placeholder="HH:mm"
                                keyboardType="number-pad"
                                value={time}
                                onChangeText={(value) => onChangeTime(key, 'time', formatTimeInput(value))}
                                error={errors?.[key]?.time ?? (time.length === 5 ? draftErrors.time : undefined)}
                                disabled={disabled}
                                style={incidentInputStyle}
                                containerProps={{ style: stack ? undefined : { flex: 2, minWidth: 0 } }}
                            />
                        </View>
                    </View>
                );
            })}
        </View>
    );
}
