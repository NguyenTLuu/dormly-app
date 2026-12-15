import FormField from '@/components/forms/FormField';
import { FactDivider } from '@/components/data-display/DetailFacts';
import {
    incidentSeverities,
    incidentTypes,
    type IncidentSeverity,
    type IncidentType,
} from '@/features/incidents/incident.types';
import { DormlyColors as colors } from '@/theme/theme';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { incidentInputStyle } from './IncidentControls';
import FieldHeading from './IncidentFieldHeading';

const categories = {
    ELECTRICITY: { label: 'Electricity', icon: 'lightning-bolt-outline' },
    WATER: { label: 'Water', icon: 'water-outline' },
    WIFI: { label: 'Wi-Fi', icon: 'wifi' },
} as const;

const levels = {
    LOW: { label: 'Low', description: 'Minor disruption that can be addressed routinely.' },
    MEDIUM: { label: 'Medium', description: 'Disrupts daily use and needs timely attention.' },
    HIGH: { label: 'High', description: 'Major disruption that needs immediate attention.' },
} as const;

const choiceFrame = 'rounded-dormly-control active:opacity-70 focus:outline-2 focus:outline-dormly-focus-ring';
const selectedSurface = { borderWidth: 1, borderColor: colors.action.primary, backgroundColor: colors.action.secondary };
const restingSurface = { borderWidth: 1, borderColor: colors.border.decorative, backgroundColor: colors.surface.default };

const styles = StyleSheet.create({
    sectionDivider: {
        marginTop: 16,
        marginBottom: 16,
    },
    firstDivider: {
        marginTop: 4,
    },
});

export default function IncidentPublishFields({
    type, onTypeChange, title, onTitleChange, severity, onSeverityChange, disabled, showType = true,
}: {
    type: IncidentType;
    onTypeChange: (value: IncidentType) => void;
    title: string;
    onTitleChange: (value: string) => void;
    severity: IncidentSeverity;
    onSeverityChange: (value: IncidentSeverity) => void;
    disabled: boolean;
    showType?: boolean;
}) {
    const { width, fontScale } = useWindowDimensions();
    const stackTypes = width < 360 || fontScale > 1.3;
    return (
        <View>
            {showType ? <>
            <FactDivider stacked style={[styles.sectionDivider, styles.firstDivider]} />
            <View className="gap-dormly-12">
                <FieldHeading title="Type" hint="Select the affected service." icon="layers-triple-outline" />
                <View
                    accessibilityRole="radiogroup"
                    accessibilityLabel="Type"
                    className={`gap-dormly-8 ${stackTypes ? '' : 'flex-row'}`}
                >
                    {incidentTypes.map((value) => {
                        const option = categories[value];
                        const selected = type === value;
                        const foreground = selected ? colors.selection.foreground : colors.text.secondary;
                        return (
                            <Pressable
                                key={value}
                                accessibilityRole="radio"
                                accessibilityLabel={option.label}
                                accessibilityState={{ checked: selected, disabled }}
                                disabled={disabled}
                                onPress={() => onTypeChange(value)}
                                className={`${choiceFrame} ${stackTypes ? 'min-h-[48px] flex-row' : 'min-h-[72px]'} ${disabled ? 'opacity-60' : ''} items-center justify-center gap-dormly-4 p-dormly-8`}
                                style={[
                                    selected ? selectedSurface : restingSurface,
                                    !stackTypes && { flexBasis: 0, flexGrow: 1, minWidth: 0 },
                                ]}
                            >
                                <MaterialCommunityIcons name={option.icon} size={22} color={foreground} accessible={false} />
                                <Text
                                    className={`text-center text-[13px] leading-[18px] ${selected ? 'font-bold' : 'font-medium'}`}
                                    style={{ color: foreground }}
                                >
                                    {option.label}
                                </Text>
                            </Pressable>
                        );
                    })}
                </View>
            </View>

            <FactDivider stacked style={styles.sectionDivider} />
            </> : null}
            <FormField
                label="Title"
                renderLabel={(nativeID) => (
                    <FieldHeading
                        title="Title"
                        hint="Give the incident a short, clear title."
                        icon="pencil-outline"
                        nativeID={nativeID}
                    />
                )}
                focusAppearance="border"
                placeholder="e.g., Water leak in bathroom"
                leadingIcon={<MaterialCommunityIcons name="pencil" size={16} color={colors.text.muted} accessible={false} />}
                value={title}
                onChangeText={onTitleChange}
                disabled={disabled}
                autoCapitalize="none"
                style={incidentInputStyle}
            />

            <FactDivider stacked style={styles.sectionDivider} />
            <View className="gap-dormly-12">
                <FieldHeading title="Severity" hint="How urgent is this incident?" icon="shield-outline" />
                <View accessibilityRole="radiogroup" accessibilityLabel="Severity" className="gap-dormly-8">
                    {incidentSeverities.map((value) => {
                        const option = levels[value];
                        const selected = severity === value;
                        return (
                            <Pressable
                                key={value}
                                accessibilityRole="radio"
                                accessibilityLabel={option.label}
                                accessibilityHint={option.description}
                                accessibilityState={{ checked: selected, disabled }}
                                disabled={disabled}
                                onPress={() => onSeverityChange(value)}
                                className={`${choiceFrame} ${disabled ? 'opacity-60' : ''} min-h-[48px] flex-row items-center gap-dormly-12 px-dormly-12 py-dormly-8`}
                                style={selected ? selectedSurface : restingSurface}
                            >
                                <MaterialCommunityIcons
                                    name={selected ? 'radiobox-marked' : 'radiobox-blank'}
                                    size={20}
                                    color={selected ? colors.action.primary : colors.text.muted}
                                    accessible={false}
                                />
                                <View className="min-w-0 flex-1">
                                    <Text className="text-[13px] leading-[18px] font-semibold text-dormly-text-primary">{option.label}</Text>
                                    <Text className="text-[12px] leading-[16px] text-dormly-text-secondary">{option.description}</Text>
                                </View>
                            </Pressable>
                        );
                    })}
                </View>
            </View>
        </View>
    );
}
