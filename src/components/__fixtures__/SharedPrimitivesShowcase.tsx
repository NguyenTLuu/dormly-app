import ActionButton, {
    IconButton,
    LabeledButton,
    type ButtonVariant,
} from '@/components/ui/ActionButton';
import ActionRow from '@/components/data-display/ActionRow';
import DataRow from '@/components/data-display/DataRow';
import InfoRow from '@/components/data-display/InfoRow';
import SectionCard from '@/components/ui/SectionCard';
import { ManagementButton } from '@/components/forms/ManagementFormControls';
import {
    DormlyColors,
    DormlyLayout,
    DormlySpacing,
    DormlyTypography,
    DormlyButtonColorRecipes,
    type ButtonColorFamily,
    type ButtonColorStyle,
} from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ScrollView, Text } from 'react-native';

const recipeStyles = Object.keys(DormlyButtonColorRecipes) as ButtonColorStyle[];
const recipeFamilies = Object.keys(DormlyButtonColorRecipes.primary) as ButtonColorFamily[];

// Isolated native preview only. Deliberately not registered as an Expo Router route.
export default function SharedPrimitivesShowcase() {
    const [presses, setPresses] = useState(0);
    const recordPress = () => setPresses((count) => count + 1);
    return (
        <ScrollView
            contentContainerStyle={{
                padding: DormlyLayout.screen,
                gap: DormlyLayout.section,
                backgroundColor: DormlyColors.background.canvas,
            }}
        >
            <Text accessibilityRole="header" style={DormlyTypography.section}>
                I04 preview — local interactions only
            </Text>
            <Text style={DormlyTypography.body}>Presses: {presses}</Text>
            {recipeStyles.map((colorStyle) => (
                <SectionCard key={colorStyle} variant="section">
                    <Text accessibilityRole="header" style={DormlyTypography.section}>
                        {colorStyle}
                    </Text>
                    {recipeFamilies.map((colorFamily) => (
                        <ActionButton
                            key={colorFamily}
                            colorStyle={colorStyle}
                            colorFamily={colorFamily}
                            size="compact"
                            label={colorFamily}
                            onPress={recordPress}
                        />
                    ))}
                </SectionCard>
            ))}
            <SectionCard variant="section">
                <LabeledButton
                    colorStyle="ghost"
                    colorFamily="blue"
                    size="standard"
                    style={{ flexDirection: 'row', gap: DormlySpacing[8] }}
                    onPress={recordPress}
                >
                    {({ icon, label }) => (
                        <>
                            {icon((color) => <Ionicons name="eye-outline" size={18} color={color} />)}
                            {label({ children: 'View history' })}
                        </>
                    )}
                </LabeledButton>
                <ActionButton colorStyle="borderless" colorFamily="slate" size="standard" label="Disabled" disabled />
                <IconButton
                    colorStyle="ghost"
                    colorFamily="green"
                    accessibilityLabel="Loading preview"
                    icon={(color) => <Ionicons name="checkmark" size={18} color={color} />}
                    busy
                />
            </SectionCard>
            <SectionCard variant="section">
                {(
                    [
                        'primary',
                        'secondary',
                        'outline',
                        'ghost',
                        'destructive',
                    ] as ButtonVariant[]
                ).map((variant) => (
                    <ActionButton
                        key={variant}
                        variant={variant}
                        label={`${variant}: Xác nhận thông tin của Nguyễn Thị Ánh`}
                        onPress={recordPress}
                    />
                ))}
                <ActionButton
                    label="Saving information"
                    busy
                    onPress={recordPress}
                />
                <ActionButton
                    label="Unavailable action"
                    disabled
                    onPress={recordPress}
                />
                <IconButton
                    accessibilityLabel="Preview notifications"
                    icon={(color) => (
                        <Ionicons
                            name="notifications-outline"
                            size={24}
                            color={color}
                        />
                    )}
                    onPress={recordPress}
                />
                <ManagementButton
                    variant="everyday"
                    tone="outline"
                    label="Management adapter"
                    onPress={recordPress}
                />
                <ManagementButton
                    label="Legacy comparison"
                    onPress={recordPress}
                />
            </SectionCard>
            <SectionCard variant="grouped">
                <InfoRow
                    variant="everyday"
                    label="Full name"
                    value="Nguyễn Thị Ánh — tên dài để kiểm tra xuống dòng"
                >
                    {null}
                </InfoRow>
                <DataRow
                    title="Invoice amount"
                    value="123.456.789.000 ₫"
                    numeric
                    metadata="Original display string; no formatter changes"
                />
                <DataRow
                    variant="metadata"
                    title="Reference"
                    value="DORMLY-2026-11-RESIDENT-VERY-LONG-IDENTIFIER"
                />
                <DataRow
                    variant="history"
                    title="History presentation"
                    value="Example event"
                    metadata="Preview data only"
                />
                <ActionRow
                    variant="everyday"
                    label="Open preview"
                    onPress={recordPress}
                    supportingText="Main row and trailing action have separate targets"
                    rightElement={
                        <IconButton
                            accessibilityLabel="Preview row action"
                            icon={(color) => (
                                <Ionicons
                                    name="ellipsis-horizontal"
                                    size={24}
                                    color={color}
                                />
                            )}
                            onPress={recordPress}
                        />
                    }
                    isLast
                />
            </SectionCard>
            <SectionCard variant="elevated" style={{ gap: DormlySpacing[8] }}>
                <Text style={DormlyTypography.section}>Optional elevation</Text>
                <Text style={DormlyTypography.supporting}>
                    Use only where an elevated surface is justified.
                </Text>
            </SectionCard>
        </ScrollView>
    );
}
