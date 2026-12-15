import { previewIncidentRecipients } from '@/features/incidents/incident.api';
import IncidentPublishAudience from '@/features/incidents/components/IncidentPublishAudience';
import IncidentPublishDetails from '@/features/incidents/components/IncidentPublishDetails';
import IncidentPublishFields from '@/features/incidents/components/IncidentPublishFields';
import IncidentRecipientPreview from '@/features/incidents/components/IncidentRecipientPreview';
import ActionButton from '@/components/ui/ActionButton';
import AsyncState from '@/components/feedback/AsyncState';
import SectionCard from '@/components/ui/SectionCard';
import FormSheet from '@/components/forms/FormSheet';
import DateTimeFields from '@/components/forms/DateTimeFields';
import { ManagementInput } from '@/components/forms/ManagementFormControls';
import { useIncidentCommand } from '@/features/incidents/hooks/useIncidentCommand';
import {
    type IncidentAction,
    type IncidentCommand,
    type IncidentDetail,
    type IncidentSeverity,
    type IncidentType,
} from '@/features/incidents/incident.types';
import {
    incidentActionLabels,
    incidentActionFamily,
    incidentDetailPatch,
    incidentSchedule,
    incidentStatusForAction,
    incidentText,
    validateIncidentPublishInputs,
} from '@/features/incidents/incidents.utils';
import { vietnamTimeInput } from '@/features/reports/report-dates.utils';
import { joinDateTimeInput, splitDateTimeInput } from '@/utils/date-time-input';
import { DormlyColors as colors } from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { useMutation } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import { Text, View } from 'react-native';
import {
    IncidentState,
    incidentButtonStyle,
    incidentControlText,
    incidentInputStyle,
    useIncidentReferences,
} from './IncidentControls';

type FormProps = {
    detail?: IncidentDetail;
    action?: Exclude<IncidentAction, 'LINK_TICKETS'>;
    onSaved: (id: string) => void;
    onClose?: () => void;
};
export default function IncidentForm({
    detail,
    action,
    onSaved,
    onClose,
}: FormProps) {
    const creating = !detail;
    const editing = action === 'EDIT_DETAILS';
    const selectingAreas = creating || action === 'CHANGE_AREAS';
    const selectingOwner = creating || editing;
    const target = action ? incidentStatusForAction(action) : undefined;
    const needsSchedule =
        selectingAreas || action === 'POST_UPDATE' || target === 'IN_PROGRESS';
    const references = useIncidentReferences(selectingOwner);
    const [type, setType] = useState<IncidentType>('WATER');
    const [severity, setSeverity] = useState<IncidentSeverity>(
        detail?.severity ?? 'MEDIUM'
    );
    const [title, setTitle] = useState(detail?.title ?? '');
    const [ownerId, setOwner] = useState(detail?.owner.id ?? '');
    const [areaNodeIds, setAreas] = useState(
        detail?.areas.map((area) => area.nodeId) ?? []
    );
    const [publishTimes, setPublishTimes] = useState(() => ({
        detected: splitDateTimeInput(vietnamTimeInput(new Date().toISOString())),
        due: { date: '', time: '' },
        estimate: { date: '', time: '' },
    }));
    const [due, setDue] = useState(vietnamTimeInput(detail?.nextUpdateDueAt));
    const [estimate, setEstimate] = useState(
        vietnamTimeInput(detail?.estimatedRestoreAt)
    );
    const [workaround, setWorkaround] = useState(detail?.workaround ?? '');
    const [message, setMessage] = useState('');
    const [validation, setValidation] = useState<string | null>(null);
    const [showPublishErrors, setShowPublishErrors] = useState(false);
    const publishInputs = { ...publishTimes, message, workaround };
    const publishErrors = creating && showPublishErrors
        ? validateIncidentPublishInputs(publishInputs).errors
        : undefined;
    const write = useIncidentCommand((result) => {
        if (!Array.isArray(result)) onSaved(result.id);
    });
    const preview = useMutation({
        mutationFn: previewIncidentRecipients,
        retry: false,
    });
    const matchesPreview = Boolean(
        preview.isSuccess &&
        JSON.stringify(preview.variables) === JSON.stringify(areaNodeIds)
    );
    const busy = write.pending || preview.isPending;
    const locked = busy || write.uncertain;
    const submit = () => {
        setValidation(null);
        if (creating) setShowPublishErrors(true);
        try {
            if (selectingAreas && !areaNodeIds.length)
                throw new Error('Select at least one affected area.');
            if (creating && !ownerId) throw new Error('Select a contact.');
            if (creating && !matchesPreview)
                throw new Error(
                    'Preview the recipients for the selected areas.'
                );
            if (action && !detail?.allowedActions.includes(action))
                throw new Error('This action is no longer available.');
            let command: IncidentCommand;
            if (creating) {
                const { details } = validateIncidentPublishInputs(publishInputs);
                if (!details) return;
                command = {
                    action: 'create',
                    body: {
                        ...details,
                        type,
                        severity,
                        title: incidentText(title, 'Title', 5, 200),
                        ownerId,
                        areaNodeIds,
                    },
                };
            } else {
                const content = incidentText(message, editing ? 'Reason' : 'Message');
                const expectedVersion = detail.version;
                if (editing)
                    command = {
                        action: 'details',
                        id: detail.id,
                        body: incidentDetailPatch(detail, {
                            title,
                            severity,
                            ownerId,
                            reason: content,
                        }),
                    };
                else if (action === 'CHANGE_AREAS')
                    command = {
                        action: 'areas',
                        id: detail.id,
                        body: {
                            expectedVersion,
                            areaNodeIds,
                            message: content,
                            ...incidentSchedule(due, estimate, workaround),
                        },
                    };
                else if (target)
                    command = {
                        action: 'status',
                        id: detail.id,
                        body: {
                            expectedVersion,
                            targetStatus: target,
                            message: content,
                            ...(needsSchedule
                                ? incidentSchedule(due, estimate, workaround)
                                : {}),
                        },
                    };
                else
                    command = {
                        action: 'update',
                        id: detail.id,
                        body: {
                            expectedVersion,
                            message: content,
                            visibility:
                                action === 'ADD_INTERNAL_NOTE'
                                    ? 'INTERNAL'
                                    : 'PUBLIC',
                            ...(needsSchedule
                                ? incidentSchedule(due, estimate, workaround)
                                : {}),
                        },
                    };
            }
            write.submit(command);
        } catch (error) {
            setValidation(
                error instanceof Error ? error.message : 'Check the form.'
            );
        }
    };
    const field = (
        label: string,
        value: string,
        onChangeText: (value: string) => void,
        multiline = false
    ) => (
        <ManagementInput
            focusAppearance="border"
            variant="everyday"
            label={label}
            labelStyle={creating ? incidentControlText : undefined}
            style={creating ? incidentInputStyle : undefined}
            value={value}
            onChangeText={onChangeText}
            disabled={locked}
            autoCapitalize="none"
            multiline={multiline}
        />
    );
    const actionLabel = creating
        ? 'Publish incident'
        : action
          ? incidentActionLabels[action]
          : 'Save';
    const formError = validation || write.failure || (
        publishErrors && Object.keys(publishErrors).length ? 'Check the highlighted fields.' : null
    );
    const inModal = !creating && Boolean(onClose);
    const compactModal = action === 'ADD_INTERNAL_NOTE' || action === 'RESTORE' || action === 'CANCEL';
    const form = (
            <View className="gap-3">
                {creating ? (
                    <View className="flex-row items-center gap-dormly-12">
                        <View className="size-[36px] shrink-0 items-center justify-center rounded-dormly-control bg-dormly-status-info">
                            <Ionicons name="megaphone-outline" size={20} color={colors.action.primary} accessible={false} />
                        </View>
                        <View className="min-w-0 flex-1 gap-dormly-4">
                            <Text accessibilityRole="header" className="text-[16px] leading-[22px] font-bold text-dormly-text-primary">
                                {actionLabel}
                            </Text>
                            <Text className="text-[12px] leading-[16px] text-dormly-text-secondary">
                                Notify residents in affected areas about a service disruption.
                            </Text>
                        </View>
                    </View>
                ) : !inModal ? (
                    <Text accessibilityRole="header" className="text-base font-bold text-slate-900">
                        {actionLabel}
                    </Text>
                ) : null}
                {(selectingAreas || selectingOwner) && references.error ? (
                    <IncidentState error retry={references.refresh} />
                ) : null}
                {creating || editing ? (
                    <IncidentPublishFields
                        type={type}
                        onTypeChange={setType}
                        title={title}
                        onTitleChange={setTitle}
                        severity={severity}
                        onSeverityChange={setSeverity}
                        disabled={locked}
                        showType={creating}
                    />
                ) : null}
                {selectingOwner || selectingAreas ? (
                    <IncidentPublishAudience
                        contacts={references.owners}
                        contactId={ownerId}
                        onContactChange={setOwner}
                        areas={references.areas}
                        areaNodeIds={areaNodeIds}
                        onAreasChange={setAreas}
                        disabled={locked}
                        showContact={selectingOwner}
                        showAreas={selectingAreas}
                    />
                ) : null}
                {selectingAreas ? (
                    <>
                        <ActionButton
                            size="standard"
                            colorStyle="outline"
                            colorFamily="blue"
                            label="Preview recipients"
                            style={creating ? incidentButtonStyle : undefined}
                            textStyle={creating ? incidentControlText : undefined}
                            disabled={locked || !areaNodeIds.length}
                            busy={preview.isPending}
                            onPress={() => preview.mutate(areaNodeIds)}
                        />
                        {preview.isError ? (
                            <Text
                                style={
                                    creating ? incidentControlText : undefined
                                }
                                className="text-sm text-red-700"
                            >
                                {isAxiosError(preview.error)
                                    ? preview.error.response?.data?.message ||
                                      'Unable to preview recipients.'
                                    : 'Unable to preview recipients.'}
                            </Text>
                        ) : null}
                        {matchesPreview && preview.data ? (
                            <IncidentRecipientPreview preview={preview.data} />
                        ) : null}
                    </>
                ) : null}
                {creating ? (
                    <IncidentPublishDetails
                        values={publishInputs}
                        errors={publishErrors}
                        onChangeText={(name, value) => (name === 'message' ? setMessage : setWorkaround)(value)}
                        onChangeTime={(name, part, value) => setPublishTimes((previous) => ({
                            ...previous,
                            [name]: { ...previous[name], [part]: value },
                        }))}
                        disabled={locked}
                    />
                ) : editing || selectingAreas ? (
                    <IncidentPublishDetails
                        mode={editing ? 'edit' : 'areas'}
                        values={{
                            detected: publishTimes.detected,
                            due: splitDateTimeInput(due),
                            estimate: splitDateTimeInput(estimate),
                            message,
                            workaround,
                        }}
                        onChangeText={(name, value) => (name === 'message' ? setMessage : setWorkaround)(value)}
                        onChangeTime={(name, part, value) => {
                            const setTime = name === 'due' ? setDue : setEstimate;
                            setTime((previous) => {
                                const next = { ...splitDateTimeInput(previous), [part]: value };
                                return joinDateTimeInput(next.date, next.time);
                            });
                        }}
                        disabled={locked}
                    />
                ) : field('Message', message, setMessage, true)}
                {!creating && !selectingAreas && needsSchedule ? (
                    <>
                        <Text className="text-dormly-text-secondary">Vietnam time</Text>
                        <DateTimeFields
                            label="Next update"
                            value={due}
                            onChange={setDue}
                            disabled={locked}
                        />
                        <DateTimeFields
                            label="Estimated restoration (optional)"
                            value={estimate}
                            onChange={setEstimate}
                            disabled={locked}
                        />
                        {field(
                            'Workaround (optional)',
                            workaround,
                            setWorkaround,
                            true
                        )}
                    </>
                ) : null}
                {formError ? (
                    <AsyncState
                        kind="error"
                        title={formError}
                        action={
                            write.uncertain
                                ? {
                                      label: 'Retry same action',
                                      onPress: write.retry,
                                      disabled: write.pending,
                                  }
                                : undefined
                        }
                    />
                ) : null}
                <ActionButton
                    colorStyle="primary"
                    colorFamily={incidentActionFamily(action)}
                    size="form"
                    label={actionLabel}
                    style={creating ? incidentButtonStyle : undefined}
                    textStyle={creating ? incidentControlText : undefined}
                    disabled={
                        locked || Boolean(action && !detail?.allowedActions.includes(action))
                    }
                    busy={write.pending}
                    onPress={submit}
                />
            </View>
    );
    return inModal && onClose ? (
        <FormSheet
            title={actionLabel}
            onClose={onClose}
            busy={locked}
            closeColorFamily="slate"
            centered
            fixedHeight={compactModal ? undefined : '88%'}
            avoidKeyboard
        >
            {form}
        </FormSheet>
    ) : <SectionCard variant="grouped">{form}</SectionCard>;
}
