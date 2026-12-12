import AsyncState, {
    OperationFeedback,
    type AsyncStateKind,
    type OperationState,
} from '@/components/feedback/AsyncState';
import FormField from '@/components/forms/FormField';
import { KeyboardAwareScrollView } from '@/components/forms/KeyboardAwareScrollView';
import { GroupTabs } from '@/components/forms/SelectionControls';
import { DormlyLayout, DormlyTypography } from '@/theme/theme';
import { useState } from 'react';
import { Text } from 'react-native';

const queryExamples: Record<
    AsyncStateKind,
    { title: string; message: string }
> = {
    loading: {
        title: 'Loading preview records',
        message: 'No count is available yet.',
    },
    empty: {
        title: 'No preview records yet',
        message: 'This successful fixture result contains 0 records.',
    },
    'no-match': {
        title: 'No matches for this preview query',
        message: 'The draft query stays in the field above.',
    },
    error: {
        title: 'Could not load preview records',
        message: 'Retry is a local counter, not a network request.',
    },
    'refresh-error': {
        title: 'Could not refresh preview records',
        message:
            'The fixture explicitly permits showing previously loaded content.',
    },
    stale: {
        title: 'Previously loaded preview content',
        message: 'No timestamp or freshness claim is invented.',
    },
    unavailable: {
        title: 'Value unavailable',
        message:
            'Unknown is different from measured zero and confirmed Missing.',
    },
    forbidden: {
        title: 'Access restricted',
        message: 'No restricted record is rendered by this fixture.',
    },
    'not-found': {
        title: 'Preview record not found',
        message:
            'This is a missing-record example, not an authorization error.',
    },
};
const operations: OperationState[] = [
    'pending',
    'success',
    'error',
    'validation-error',
    'conflict',
    'partial',
    'uncertain',
];

// Isolated local preview only. No route, real data, network, command, toast or persistence.
export default function AsyncFeedbackShowcase() {
    const [kind, setKind] = useState<AsyncStateKind>('loading');
    const [operation, setOperation] = useState<OperationState>('pending');
    const [draft, setDraft] = useState('Nguyễn Thị Ánh — bản nháp đang nhập');
    const [calls, setCalls] = useState(0);
    const recordAction = () => setCalls((count) => count + 1);
    return (
        <KeyboardAwareScrollView
            contentContainerStyle={{
                padding: DormlyLayout.screen,
                gap: DormlyLayout.section,
            }}
        >
            <Text accessibilityRole="header" style={DormlyTypography.section}>
                I07 preview — persistent shell
            </Text>
            <FormField
                label="Preview draft/search"
                value={draft}
                onChangeText={setDraft}
                helperText="State presentation does not clear or focus this field."
            />
            <GroupTabs
                accessibilityLabel="Query state examples"
                options={(Object.keys(queryExamples) as AsyncStateKind[]).map(
                    (value) => ({ value, label: value })
                )}
                value={kind}
                onChange={setKind}
            />
            <AsyncState
                kind={kind}
                {...queryExamples[kind]}
                action={
                    kind === 'no-match'
                        ? {
                              label: 'Clear preview query',
                              onPress: () => setDraft(''),
                          }
                        : kind === 'error' || kind === 'refresh-error'
                          ? {
                                label: 'Retry preview read',
                                onPress: recordAction,
                            }
                          : undefined
                }
            />
            {kind === 'stale' || kind === 'refresh-error' ? (
                <Text style={DormlyTypography.body}>
                    Previously loaded fixture content — not live records
                </Text>
            ) : null}
            <GroupTabs
                accessibilityLabel="Operation outcome examples"
                options={operations.map((value) => ({ value, label: value }))}
                value={operation}
                onChange={setOperation}
            />
            <OperationFeedback
                state={operation}
                title={`Preview operation: ${operation}`}
                message="Outcome supplied by the local preview. Draft remains above; no command is submitted."
                action={{
                    label: 'Preview recovery callback',
                    onPress: recordAction,
                    disabled: operation === 'pending',
                }}
            />
            <Text style={DormlyTypography.supporting}>
                Local callback calls: {calls}
            </Text>
        </KeyboardAwareScrollView>
    );
}
