import { AudienceOptions } from '@/components/manager-dashboard-actions/NotificationAudienceViews';
import ActionButton from '@/components/ActionButton';
import SearchField from '@/components/SearchField';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { incidentControlText } from './IncidentControls';

export type IncidentScopeTab = 'area' | 'contact';
export const incidentSheetHeight = '88%' as const;

export const incidentOutlineStyle = {
    minHeight: 48,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
};

export function IncidentScopeTabs({
    value,
    onChange,
}: {
    value: IncidentScopeTab;
    onChange: (value: IncidentScopeTab) => void;
}) {
    return (
        <View accessibilityRole="tablist" className="flex-row gap-[8px]">
            {(['area', 'contact'] as const).map((tab) => (
                <ActionButton
                    size="standard"
                    key={tab}
                    label={tab === 'area' ? 'Area' : 'Contact'}
                    variant={value === tab ? 'primary' : 'secondary'}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: value === tab }}
                    textStyle={incidentControlText}
                    style={{
                        ...incidentOutlineStyle,
                        flex: 1,
                        minWidth: 0,
                        paddingHorizontal: 8,
                        borderColor: value === tab ? '#1D4ED8' : '#93C5FD',
                    }}
                    icon={(color) => (
                        <Ionicons
                            name={
                                tab === 'area'
                                    ? 'location-outline'
                                    : 'person-outline'
                            }
                            size={18}
                            color={color}
                        />
                    )}
                    onPress={() => onChange(tab)}
                />
            ))}
        </View>
    );
}

export function IncidentScopeOptions({
    label,
    options,
    value,
    onChange,
    allowAll = true,
}: {
    label: 'Area' | 'Contact';
    options: { value: string; label: string }[];
    value: string;
    onChange: (value: string) => void;
    allowAll?: boolean;
}) {
    const [search, setSearch] = useState('');
    const [limit, setLimit] = useState(5);
    const matches = options.filter((option) =>
        option.label.toLowerCase().includes(search.trim().toLowerCase())
    );
    const items = allowAll
        ? [
              {
                  value: '',
                  label: label === 'Area' ? 'All areas' : 'All contacts',
              },
              ...matches.slice(0, limit),
          ]
        : matches.slice(0, limit);
    const hiddenSelection = items.some((item) => item.value === value)
        ? undefined
        : options.find((item) => item.value === value);
    return (
        <View style={{ gap: 12 }}>
            <SearchField
                focusAppearance="border"
                accessibilityLabel={`Search ${label.toLowerCase()}`}
                placeholder={
                    label === 'Area' ? 'Search areas' : 'Search contacts'
                }
                value={search}
                onChangeText={(text) => {
                    setSearch(text);
                    setLimit(5);
                }}
                onClear={() => {
                    setSearch('');
                    setLimit(5);
                }}
                style={{
                    ...incidentControlText,
                    minHeight: 48,
                    paddingVertical: 6,
                }}
                containerProps={{ style: { minHeight: 48 } }}
            />
            {hiddenSelection ? (
                <Text className="text-[12px] leading-[16px] text-blue-800">
                    Selected: {hiddenSelection.label}
                </Text>
            ) : null}
            {items.length ? (
                <AudienceOptions
                    options={items.map((item) => [
                        item.value,
                        { label: item.label },
                    ])}
                    kind={label === 'Area' ? 'building' : 'contact'}
                    selectedId={value}
                    disabled={false}
                    selectionRole="radio"
                    onSelect={onChange}
                />
            ) : null}
            {!matches.length ? (
                <Text className="text-[12px] leading-[16px] text-slate-600">
                    {search.trim()
                        ? 'No matching options'
                        : 'No options available'}
                </Text>
            ) : null}
            {matches.length > limit ? (
                <ActionButton
                    label="Show more"
                    variant="ghost"
                    textStyle={{ ...incidentControlText, fontWeight: '700' }}
                    style={{
                        alignSelf: 'center',
                        minHeight: 48,
                        paddingVertical: 6,
                    }}
                    onPress={() => setLimit(limit + 5)}
                />
            ) : null}
        </View>
    );
}
