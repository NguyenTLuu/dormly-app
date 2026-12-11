import ActionButton from '@/components/ui/ActionButton';
import FormField, { FormErrorSummary } from '@/components/forms/FormField';
import { KeyboardAwareScrollView } from '@/components/forms/KeyboardAwareScrollView';
import {
    ManagementChoice,
    ManagementConfirm,
    ManagementInput,
    ManagementSheet,
} from '@/components/manager-management/ManagementFormControls';
import {
    DormlyLayout,
    DormlySpacing,
    DormlyTypography,
} from '@/theme/theme';
import { useRef, useState, type ComponentRef } from 'react';
import { Text, TextInput } from 'react-native';

// Isolated preview; all values/errors/actions are local examples, never API data.
export default function FormsShowcase() {
    const [draft, setDraft] = useState('Nguyễn Thị Ánh');
    const [password, setPassword] = useState('');
    const [visible, setVisible] = useState(false);
    const [error, setError] = useState<string>();
    const [sheet, setSheet] = useState<'editor' | 'confirm'>();
    const [busy, setBusy] = useState(false);
    const [choice, setChoice] = useState('1');
    const [confirms, setConfirms] = useState(0);
    const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
    return (
        <KeyboardAwareScrollView
            contentContainerStyle={{
                padding: DormlyLayout.screen,
                gap: DormlyLayout.section,
            }}
        >
            <Text style={DormlyTypography.section}>
                I05 preview — local data only
            </Text>
            <FormErrorSummary errors={error ? [error] : []} />
            <ManagementInput
                variant="everyday"
                label="Full name — nhãn dài để kiểm tra chữ lớn"
                requirement="required"
                value={draft}
                onChangeText={setDraft}
                error={error}
                helperText="Draft is retained when the example error is shown."
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => passwordRef.current?.focus()}
            />
            <FormField
                label="Password"
                ref={passwordRef}
                value={password}
                onChangeText={setPassword}
                autoCapitalize="none"
                autoComplete="new-password"
                returnKeyType="done"
                passwordVisibility={{
                    visible,
                    onToggle: () => setVisible((current) => !current),
                }}
            />
            <FormField
                label="Multiline notes"
                requirement="optional"
                multiline
                defaultValue="Thông tin ghi chú rất dài để kiểm tra xuống dòng và bàn phím."
            />
            <FormField
                label="Read-only reference"
                value="DORMLY-2026-11-VERY-LONG-REFERENCE"
                readOnly
            />
            <FormField label="Disabled example" value="Unavailable" disabled />
            <FormField
                label="Pending presentation only"
                value={draft}
                onChangeText={setDraft}
                pending
            />
            <ManagementChoice
                variant="everyday"
                label="Example options"
                value={choice}
                onChange={setChoice}
                options={Array.from({ length: 8 }, (_, i) => ({
                    value: String(i),
                    label: `Option ${i}: Nguyễn Thị Ánh`,
                }))}
            />
            <ActionButton
                label="Show supplied error"
                onPress={() =>
                    setError(
                        'Example error supplied by the preview, not a new validation rule.'
                    )
                }
            />
            <ActionButton
                label="Clear example error"
                variant="outline"
                onPress={() => setError(undefined)}
            />
            <ActionButton
                label="Open editor preview"
                onPress={() => setSheet('editor')}
            />
            <ActionButton
                label="Open destructive confirmation preview"
                variant="destructive"
                onPress={() => setSheet('confirm')}
            />
            <Text style={DormlyTypography.supporting}>
                Local confirms: {confirms}
            </Text>
            {sheet === 'editor' ? (
                <ManagementSheet
                    variant="everyday"
                    title="Thông tin người ở — tiêu đề dài"
                    busy={busy}
                    onClose={() => setSheet(undefined)}
                >
                    <ManagementInput
                        variant="everyday"
                        label="Name"
                        value={draft}
                        onChangeText={setDraft}
                    />
                    <ManagementInput
                        variant="everyday"
                        label="Long notes"
                        multiline
                        defaultValue="Unsaved local preview only"
                    />
                    <ActionButton
                        label={
                            busy ? 'Unlock preview' : 'Simulate pending lock'
                        }
                        onPress={() => setBusy((current) => !current)}
                    />
                    <Text
                        style={[
                            DormlyTypography.supporting,
                            { marginBottom: DormlySpacing[16] },
                        ]}
                    >
                        Busy prevents Close/Android Back; unlock to close. No
                        Save or network request.
                    </Text>
                </ManagementSheet>
            ) : null}
            {sheet === 'confirm' ? (
                <ManagementConfirm
                    variant="everyday"
                    title="Delete preview item?"
                    message="Local counter only; nothing is deleted."
                    busy={false}
                    destructive
                    onCancel={() => setSheet(undefined)}
                    onConfirm={() => setConfirms((count) => count + 1)}
                />
            ) : null}
        </KeyboardAwareScrollView>
    );
}
