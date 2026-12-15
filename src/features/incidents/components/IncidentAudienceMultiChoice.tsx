import { ManagementChoice } from '@/components/forms/ManagementFormControls';
import { AudienceOptions } from '@/features/notifications/components/NotificationAudienceViews';
import { Text, View } from 'react-native';
import { incidentControlText } from './IncidentControls';
import FieldHeading, { type IncidentFieldIcon } from './IncidentFieldHeading';

export type IncidentOption = { value: string; label: string };

export default function IncidentAudienceMultiChoice({
    label, hint, icon, kind, selectedLabel, options, values, onChange, disabled,
}: {
    label: string;
    hint: string;
    icon: IncidentFieldIcon;
    kind: 'building' | 'ticket';
    selectedLabel: string;
    options: IncidentOption[];
    values: string[];
    onChange: (ids: string[]) => void;
    disabled: boolean;
}) {
    const available = options.filter((option) => !values.includes(option.value));
    const addingDisabled = disabled || values.length >= 50;
    return (
        <>
            <ManagementChoice
                focusAppearance="border"
                variant="everyday"
                label={label}
                renderLabel={() => <FieldHeading title={label} hint={hint} icon={icon} />}
                textStyle={incidentControlText}
                value=""
                onChange={(id) => onChange([...values, id])}
                options={available}
                disabled={addingDisabled}
                renderOptions={(matches, onSelect) => (
                    <AudienceOptions
                        options={matches.map(({ value, label: name }) => [value, { label: name }])}
                        kind={kind}
                        rowAction="add"
                        disabled={addingDisabled}
                        onSelect={onSelect}
                    />
                )}
            />
            {values.length ? (
                <View className="gap-dormly-8">
                    <Text className="text-[13px] leading-[18px] font-medium text-dormly-text-primary">
                        {selectedLabel}
                    </Text>
                    <AudienceOptions
                        options={values.map((id) => [id, { label: options.find((option) => option.value === id)?.label ?? id }])}
                        kind={kind}
                        rowAction="remove"
                        disabled={disabled}
                        onSelect={(id) => onChange(values.filter((value) => value !== id))}
                    />
                </View>
            ) : null}
        </>
    );
}
