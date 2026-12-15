import FormField, { FieldLabel } from '@/components/forms/FormField';
import SectionCard from '@/components/ui/SectionCard';
import {
    DormlyInput,
    DormlyColors as colors,
    DormlyPrimitives,
    DormlyRadius,
    DormlyTypography,
} from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import {
    Children,
    useState,
    type ComponentProps,
    type PropsWithChildren,
} from 'react';
import {
    ScrollView,
    Text,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from 'react-native';

type IconName = ComponentProps<typeof Ionicons>['name'];

export function ReviewCard({ children }: PropsWithChildren) {
    return (
        <SectionCard
            variant="elevated"
            style={{
                borderRadius: DormlyRadius.card,
                borderWidth: 1,
                borderColor: colors.status.info,
                padding: 12,
                gap: 12,
            }}
        >
            {children}
        </SectionCard>
    );
}

export function ReviewHeading({
    icon,
    title,
    subtitle,
}: {
    icon: IconName;
    title: string;
    subtitle?: string;
}) {
    return (
        <View className="flex-row items-start gap-dormly-8">
            <View
                style={{
                    width: 32,
                    height: 32,
                    borderRadius: DormlyRadius.card,
                    backgroundColor: colors.selection.background,
                    alignItems: 'center',
                    justifyContent: 'center',
                }}
            >
                <Ionicons
                    name={icon}
                    size={20}
                    color={colors.action.primary}
                    accessible={false}
                />
            </View>
            <View className="min-w-0 flex-1 gap-dormly-4">
                <Text
                    accessibilityRole="header"
                    style={[
                        DormlyTypography.body,
                        { color: colors.text.primary, fontWeight: '600' },
                    ]}
                >
                    {title}
                </Text>
                {subtitle ? (
                    <Text
                        style={[
                            DormlyTypography.supporting,
                            { color: colors.text.secondary },
                        ]}
                    >
                        {subtitle}
                    </Text>
                ) : null}
            </View>
        </View>
    );
}

export function ReviewFact({
    icon,
    label,
    value,
    emphasized = false,
}: {
    icon: IconName;
    label: string;
    value: string;
    emphasized?: boolean;
}) {
    const { width, fontScale } = useWindowDimensions();
    const stacked = width < 360 || fontScale > 1.3;
    return (
        <View className="flex-row items-start gap-dormly-8">
            <View
                style={{
                    width: 28,
                    height: 28,
                    borderRadius: DormlyRadius.control,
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
            <View
                style={{
                    flex: 1,
                    minWidth: 0,
                    flexDirection: stacked ? 'column' : 'row',
                    gap: stacked ? 4 : 8,
                    paddingTop: 2,
                }}
            >
                <Text
                    style={[
                        DormlyTypography.caption,
                        {
                            color: colors.text.secondary,
                            ...(stacked ? {} : { width: '30%' }),
                        },
                    ]}
                >
                    {label}
                </Text>
                <Text
                    style={[
                        DormlyTypography.supporting,
                        {
                            color: colors.text.primary,
                            fontWeight: emphasized ? '600' : DormlyTypography.supporting.fontWeight,
                            flex: stacked ? undefined : 1,
                            minWidth: 0,
                        },
                    ]}
                >
                    {value}
                </Text>
            </View>
        </View>
    );
}

/** Feature-local room presentation; the screen owns eligibility and selection state. */
export function DestinationRooms({
    value,
    options,
    onChange,
    disabled = false,
}: {
    value: string;
    options: { value: string; label: string }[];
    onChange: (value: string) => void;
    disabled?: boolean;
}) {
    const [search, setSearch] = useState('');
    const visible = options.filter((option) =>
        option.label.toLowerCase().includes(search.trim().toLowerCase())
    );
    return (
        <View className="gap-dormly-8">
            <FieldLabel label="Destination room" />
            {options.length > 6 ? (
                <FormField
                    label="Search destination rooms"
                    value={search}
                    onChangeText={setSearch}
                    editable={!disabled}
                    placeholder="Search rooms"
                    leadingIcon={<Ionicons name="search-outline" size={DormlyInput.iconSize} color="#475569" accessible={false} />}
                    style={{ ...DormlyTypography.supporting, minHeight: 48 }}
                />
            ) : null}
            <ScrollView
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
                style={{ maxHeight: 190 }}
            >
                <View className="gap-dormly-8">
                    {visible.map((option) => (
                        <TouchableOpacity
                            key={option.value}
                            disabled={disabled}
                            activeOpacity={0.7}
                            accessibilityRole="radio"
                            accessibilityLabel={option.label}
                            accessibilityState={{
                                selected: value === option.value,
                                checked: value === option.value,
                                disabled,
                            }}
                            onPress={() => onChange(option.value)}
                            style={{
                                minHeight: 48,
                                paddingHorizontal: 12,
                                paddingVertical: 8,
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 8,
                                borderRadius: DormlyRadius.card,
                                borderWidth: 1,
                                borderColor:
                                    value === option.value
                                        ? DormlyPrimitives.color.blue[300]
                                        : colors.border.decorative,
                                backgroundColor:
                                    value === option.value
                                        ? colors.status.info
                                        : colors.surface.default,
                                opacity: disabled ? 0.6 : 1,
                            }}
                        >
                            <Ionicons
                                name={
                                    value === option.value
                                        ? 'radio-button-on'
                                        : 'radio-button-off'
                                }
                                size={20}
                                color={
                                    value === option.value
                                        ? colors.action.primary
                                        : colors.text.muted
                                }
                                accessible={false}
                            />
                            <Ionicons
                                name="bed-outline"
                                size={18}
                                color={colors.text.secondary}
                                accessible={false}
                            />
                            <Text
                                style={[
                                    DormlyTypography.supporting,
                                    {
                                        flex: 1,
                                        minWidth: 0,
                                        color: colors.text.primary,
                                        fontWeight: '600',
                                    },
                                ]}
                            >
                                {option.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                    {!visible.length ? (
                        <Text
                            style={[
                                DormlyTypography.supporting,
                                { color: colors.text.muted, padding: 8 },
                            ]}
                        >
                            No options available.
                        </Text>
                    ) : null}
                </View>
            </ScrollView>
        </View>
    );
}

export function ReviewActions({ children }: PropsWithChildren) {
    const { width, fontScale } = useWindowDimensions();
    const stacked = width < 360 || fontScale > 1.3;
    return (
        <View style={{ flexDirection: stacked ? 'column' : 'row', gap: 8 }}>
            {Children.toArray(children).map((child, index) => (
                <View
                    key={index}
                    style={stacked ? undefined : { flex: 1, minWidth: 0 }}
                >
                    {child}
                </View>
            ))}
        </View>
    );
}
