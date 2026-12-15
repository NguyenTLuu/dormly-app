import {
    DormlyColors as colors,
    DormlyTypography as type,
} from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import {
    ScrollView,
    Text,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from 'react-native';

const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
    people: 'person-outline',
    contact: 'person-outline',
    room: 'bed-outline',
    floor: 'layers-outline',
    building: 'business-outline',
    ticket: 'ticket-outline',
    users: 'people-outline',
    team: 'shield-checkmark-outline',
};
const labels: Record<string, string> = {
    people: 'People',
    room: 'Rooms',
    floor: 'Floors',
    building: 'Blocks',
    users: 'All users',
    team: 'Admin / Staff',
};

export function AudienceChoices<T extends string>({
    options,
    value,
    disabled,
    onChange,
}: {
    options: readonly { id: T; label: string }[];
    value: T;
    disabled: boolean;
    onChange: (value: T) => void;
}) {
    const { width, fontScale } = useWindowDimensions();
    const stack = width < 360 || fontScale > 1.3;
    return (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {options.map((option) => {
                const selected = option.id === value;
                return (
                    <TouchableOpacity
                        key={option.id}
                        accessibilityRole="button"
                        accessibilityLabel={`Audience: ${option.label}`}
                        accessibilityState={{ selected, disabled }}
                        disabled={disabled}
                        onPress={() => onChange(option.id)}
                        activeOpacity={0.7}
                        style={{
                            width: stack ? '100%' : '48%',
                            flexGrow: 1,
                            minWidth: 0,
                            minHeight: 48,
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 8,
                            paddingHorizontal: 10,
                            paddingVertical: 8,
                            borderWidth: 1,
                            borderColor: selected
                                ? colors.action.primary
                                : colors.border.decorative,
                            borderRadius: 12,
                            backgroundColor: selected
                                ? colors.action.secondary
                                : colors.surface.default,
                            opacity: disabled ? 0.6 : 1,
                        }}
                    >
                        <Ionicons
                            name={icons[option.id] ?? 'people-outline'}
                            size={16}
                            color={
                                selected
                                    ? colors.action.onSecondary
                                    : colors.text.muted
                            }
                            accessible={false}
                        />
                        <Text
                            style={[
                                type.caption,
                                {
                                    flex: 1,
                                    color: selected
                                        ? colors.action.onSecondary
                                        : colors.text.secondary,
                                    fontWeight: selected ? '600' : '500',
                                },
                            ]}
                        >
                            {labels[option.id] ?? option.label}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

export function AudienceOptions({
    options,
    kind,
    selectedId,
    disabled,
    onSelect,
    selectionRole = 'button',
    rowAction = kind === 'people' ? 'add' : 'select',
}: {
    options: [string, { label: string; detail?: string }][];
    kind: string;
    selectedId?: string;
    disabled: boolean;
    onSelect: (id: string) => void;
    selectionRole?: 'button' | 'radio';
    rowAction?: 'add' | 'select' | 'remove';
}) {
    const actionLabel = { add: 'Add', select: 'Select', remove: 'Remove' }[rowAction];
    return (
        <View
            style={{
                borderWidth: 1,
                borderColor: colors.border.decorative,
                borderRadius: 12,
                overflow: 'hidden',
            }}
        >
            {options.map(([id, option], index) => {
                const selected = id === selectedId;
                return (
                    <TouchableOpacity
                        key={id}
                        accessibilityRole={selectionRole}
                        accessibilityLabel={`${actionLabel} ${option.detail ? `${option.detail}, ` : ''}${option.label}`}
                        accessibilityState={{
                            selected,
                            disabled,
                            ...(selectionRole === 'radio'
                                ? { checked: selected }
                                : {}),
                        }}
                        disabled={disabled}
                        onPress={() => onSelect(id)}
                        activeOpacity={0.7}
                        style={{
                            minHeight: 56,
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 8,
                            padding: 12,
                            borderTopWidth: index ? 1 : 0,
                            borderTopColor: colors.border.decorative,
                            backgroundColor: selected
                                ? colors.status.info
                                : colors.surface.default,
                            opacity: disabled ? 0.6 : 1,
                        }}
                    >
                        <View
                            style={{
                                width: 28,
                                height: 28,
                                borderRadius: 8,
                                backgroundColor: colors.action.secondary,
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            <Ionicons
                                name={icons[kind] ?? 'people-outline'}
                                size={16}
                                color={colors.action.primary}
                                accessible={false}
                            />
                        </View>
                        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                            <Text
                                style={[
                                    type.supporting,
                                    {
                                        color: colors.text.primary,
                                        fontWeight: selected ? '600' : '500',
                                    },
                                ]}
                            >
                                {option.detail || option.label}
                            </Text>
                            {option.detail ? (
                                <Text
                                    style={[
                                        type.caption,
                                        { color: colors.text.muted },
                                    ]}
                                >
                                    {option.label}
                                </Text>
                            ) : null}
                        </View>
                        <Ionicons
                            name={
                                rowAction === 'remove'
                                    ? 'close-circle-outline'
                                    : rowAction === 'add'
                                      ? 'add-circle-outline'
                                      : selected
                                        ? 'checkmark-circle'
                                        : 'ellipse-outline'
                            }
                            size={20}
                            color={
                                rowAction === 'remove'
                                    ? colors.action.destructive
                                    : selected || rowAction === 'add'
                                      ? colors.action.primary
                                      : colors.text.muted
                            }
                            accessible={false}
                        />
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

export function RecipientPreview({
    emails,
    label,
    individual,
    expanded,
    disabled,
    onToggle,
    onRemove,
}: {
    emails: string[];
    label?: string;
    individual: boolean;
    expanded: boolean;
    disabled: boolean;
    onToggle: () => void;
    onRemove: (email: string) => void;
}) {
    const visible = individual || expanded;
    return (
        <View
            style={{
                borderWidth: 1,
                borderColor: colors.action.secondary,
                borderRadius: 12,
                overflow: 'hidden',
            }}
        >
            <View
                style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    padding: 12,
                    backgroundColor: colors.status.info,
                }}
            >
                <View
                    style={{
                        width: 28,
                        height: 28,
                        borderRadius: 8,
                        backgroundColor: colors.action.secondary,
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <Ionicons
                        name="mail-outline"
                        size={18}
                        color={colors.action.primary}
                        accessible={false}
                    />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                    <Text
                        style={[
                            type.supporting,
                            { color: colors.text.primary, fontWeight: '600' },
                        ]}
                    >
                        {emails.length} recipients
                    </Text>
                    <Text
                        style={[type.caption, { color: colors.text.secondary }]}
                    >
                        {individual
                            ? 'Selected people'
                            : label || 'Selected audience'}
                    </Text>
                </View>
            </View>
            {!emails.length ? (
                <Text
                    style={[
                        type.caption,
                        { padding: 12, color: colors.text.muted },
                    ]}
                >
                    {individual
                        ? 'Search above to add recipients.'
                        : 'No recipient emails in this selection.'}
                </Text>
            ) : (
                <>
                    {!individual ? (
                        <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityLabel={
                                expanded
                                    ? 'Hide email list'
                                    : 'Preview email list'
                            }
                            accessibilityState={{ expanded }}
                            onPress={onToggle}
                            activeOpacity={0.7}
                            style={{
                                minHeight: 48,
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 8,
                                paddingHorizontal: 12,
                            }}
                        >
                            <Text
                                style={[
                                    type.supporting,
                                    {
                                        flex: 1,
                                        color: colors.action.onSecondary,
                                        fontWeight: '600',
                                    },
                                ]}
                            >
                                {expanded
                                    ? 'Hide email list'
                                    : 'Preview email list'}
                            </Text>
                            <Ionicons
                                name={
                                    expanded
                                        ? 'chevron-up-outline'
                                        : 'chevron-down-outline'
                                }
                                size={18}
                                color={colors.action.primary}
                                accessible={false}
                            />
                        </TouchableOpacity>
                    ) : null}
                    {visible ? (
                        <ScrollView
                            nestedScrollEnabled
                            keyboardShouldPersistTaps="handled"
                            style={{ maxHeight: 240 }}
                        >
                            {emails.map((email, index) => (
                                <View
                                    key={email}
                                    style={{
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        gap: 8,
                                        paddingLeft: 12,
                                        paddingRight: individual ? 0 : 12,
                                        minHeight: 48,
                                        borderTopWidth: 1,
                                        borderTopColor:
                                            colors.border.decorative,
                                    }}
                                >
                                    <Text
                                        style={[
                                            type.caption,
                                            { color: colors.text.muted },
                                        ]}
                                    >
                                        {index + 1}.
                                    </Text>
                                    <Text
                                        selectable
                                        style={[
                                            type.supporting,
                                            {
                                                flex: 1,
                                                minWidth: 0,
                                                color: colors.text.primary,
                                                paddingVertical: 8,
                                            },
                                        ]}
                                    >
                                        {email}
                                    </Text>
                                    {individual ? (
                                        <TouchableOpacity
                                            accessibilityRole="button"
                                            accessibilityLabel={`Remove ${email}`}
                                            accessibilityState={{ disabled }}
                                            disabled={disabled}
                                            onPress={() => onRemove(email)}
                                            activeOpacity={0.7}
                                            style={{
                                                width: 48,
                                                minHeight: 48,
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                opacity: disabled ? 0.5 : 1,
                                            }}
                                        >
                                            <Ionicons
                                                name="close-circle-outline"
                                                size={20}
                                                color={
                                                    colors.action.destructive
                                                }
                                                accessible={false}
                                            />
                                        </TouchableOpacity>
                                    ) : null}
                                </View>
                            ))}
                        </ScrollView>
                    ) : null}
                </>
            )}
        </View>
    );
}
