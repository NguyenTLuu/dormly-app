import { DormlyColors as colors, DormlyTypography as type } from '@/theme/theme';
import { Text, TouchableOpacity, View } from 'react-native';

export type Payload = Record<string, string | number | boolean | string[]>;
const choiceLabels: Record<string, string> = {
    action: 'Action',
    roleIds: 'Linked roles',
    permissionIds: 'Permissions',
};
export const strings = (value: unknown): string[] =>
    Array.isArray(value)
        ? value.filter((item): item is string => typeof item === 'string')
        : [];

export function SystemAdministrationChoices({
    field,
    options,
    multiple,
    value,
    busy,
    change,
}: {
    field: string;
    options: { id: string; name: string }[];
    multiple: boolean;
    value: Payload[string] | undefined;
    busy: boolean;
    change: (key: string, value: Payload[string]) => void;
}) {
    const titleText = { ...type.supporting, fontWeight: '600' } as const;
    return (
        <View key={field} className="gap-2">
            <Text style={titleText}>{choiceLabels[field]}</Text>
            <View className="flex-row flex-wrap gap-2">
                {options.map((option) => {
                    const selected = multiple
                        ? strings(value).includes(option.id)
                        : value === option.id;
                    return (
                        <TouchableOpacity
                            key={option.id}
                            accessibilityRole={multiple ? 'checkbox' : 'radio'}
                            accessibilityState={{
                                checked: selected,
                                disabled: busy,
                            }}
                            disabled={busy}
                            onPress={() =>
                                change(
                                    field,
                                    multiple
                                        ? selected
                                            ? strings(
                                                  value
                                              ).filter((id) => id !== option.id)
                                            : [
                                                  ...strings(
                                                      value
                                                  ),
                                                  option.id,
                                              ]
                                        : option.id
                                )
                            }
                            className={
                                selected
                                    ? 'min-h-12 justify-center rounded-xl border border-blue-300 bg-blue-50 px-3 py-1.5'
                                    : 'min-h-12 justify-center rounded-xl border border-slate-200 bg-white px-3 py-1.5'
                            }
                        >
                            <Text
                                style={[
                                    type.status,
                                    {
                                        color: selected
                                            ? colors.action.onSecondary
                                            : colors.text.secondary,
                                    },
                                ]}
                            >
                                {option.name}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );
}
