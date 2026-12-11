import { previewIncidentRecipients } from '@/features/incidents/incident.api';
import ActionButton from '@/components/ui/ActionButton';
import AsyncState from '@/components/feedback/AsyncState';
import SectionCard from '@/components/ui/SectionCard';
import {
    ManagementChoice,
    ManagementInput,
} from '@/components/forms/ManagementFormControls';
import { useIncidentCommand } from '@/features/incidents/hooks/useIncidentCommand';
import {
    incidentSeverities,
    incidentTypes,
    type IncidentAction,
    type IncidentCommand,
    type IncidentDetail,
    type IncidentSeverity,
    type IncidentType,
} from '@/features/incidents/incident.types';
import {
    incidentActionLabels,
    incidentActionFamily,
    incidentDetectedAt,
    incidentDetailPatch,
    incidentSchedule,
    incidentStatusForAction,
    incidentText,
} from '@/features/incidents/incidents.utils';
import { vietnamTimeInput } from '@/features/reports/report-dates.utils';
import { useMutation } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import { Text, View } from 'react-native';
import {
    areaName,
    IncidentMultiChoice,
    IncidentState,
    incidentButtonStyle,
    incidentControlText,
    incidentInputStyle,
    incidentOptions,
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
    const [detected, setDetected] = useState(() =>
        vietnamTimeInput(new Date().toISOString())
    );
    const [due, setDue] = useState(vietnamTimeInput(detail?.nextUpdateDueAt));
    const [estimate, setEstimate] = useState(
        vietnamTimeInput(detail?.estimatedRestoreAt)
    );
    const [workaround, setWorkaround] = useState(detail?.workaround ?? '');
    const [message, setMessage] = useState('');
    const [validation, setValidation] = useState<string | null>(null);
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
            const content = incidentText(
                message,
                editing ? 'Reason' : 'Message'
            );
            let command: IncidentCommand;
            if (creating) {
                const detectedAt = incidentDetectedAt(detected);
                command = {
                    action: 'create',
                    body: {
                        ...incidentSchedule(due, estimate, workaround),
                        detectedAt,
                        type,
                        severity,
                        title: incidentText(title, 'Title', 5, 200),
                        ownerId,
                        areaNodeIds,
                        message: content,
                    },
                };
            } else {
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
    return (
        <SectionCard variant="grouped">
            <View className="gap-3">
                <Text
                    accessibilityRole="header"
                    className={
                        creating
                            ? 'text-[14px] leading-[20px] font-semibold text-slate-900'
                            : 'text-base font-bold text-slate-900'
                    }
                >
                    {actionLabel}
                </Text>
                {(selectingAreas || selectingOwner) && references.error ? (
                    <IncidentState error retry={references.refresh} />
                ) : null}
                {creating ? (
                    <ManagementChoice
                        focusAppearance="border"
                        variant="everyday"
                        compact
                        textStyle={incidentControlText}
                        label="Type"
                        value={type}
                        onChange={(value) => setType(value as IncidentType)}
                        options={incidentOptions(incidentTypes)}
                        disabled={locked}
                    />
                ) : null}
                {selectingOwner ? (
                    <>
                        {field('Title', title, setTitle)}
                        <ManagementChoice
                            focusAppearance="border"
                            variant="everyday"
                            label="Severity"
                            compact={creating}
                            textStyle={
                                creating ? incidentControlText : undefined
                            }
                            value={severity}
                            onChange={(value) =>
                                setSeverity(value as IncidentSeverity)
                            }
                            options={incidentOptions(incidentSeverities)}
                            disabled={locked}
                        />
                        <ManagementChoice
                            focusAppearance="border"
                            variant="everyday"
                            label="Contact"
                            compact={creating}
                            textStyle={
                                creating ? incidentControlText : undefined
                            }
                            value={ownerId}
                            onChange={setOwner}
                            options={references.owners}
                            disabled={locked}
                        />
                    </>
                ) : null}
                {selectingAreas ? (
                    <>
                        <IncidentMultiChoice
                            compact={creating}
                            label="Add affected area"
                            options={references.areas}
                            values={areaNodeIds}
                            onChange={setAreas}
                            disabled={locked}
                        />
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
                            <View className="gap-1">
                                <Text
                                    style={
                                        creating
                                            ? incidentControlText
                                            : undefined
                                    }
                                    className="text-sm font-semibold text-slate-800"
                                >
                                    {preview.data.recipientCount} recipients ·{' '}
                                    {preview.data.roomCount} rooms
                                </Text>
                                <Text
                                    className={
                                        creating
                                            ? 'text-[12px] leading-[16px] font-medium text-slate-600'
                                            : 'text-sm text-slate-600'
                                    }
                                >
                                    {preview.data.areas
                                        .map(areaName)
                                        .join(' · ')}
                                </Text>
                            </View>
                        ) : null}
                    </>
                ) : null}
                {creating
                    ? field(
                          'Detected at (YYYY-MM-DDTHH:mm, Vietnam time)',
                          detected,
                          setDetected
                      )
                    : null}
                {field(
                    editing ? 'Reason' : 'Message',
                    message,
                    setMessage,
                    true
                )}
                {needsSchedule ? (
                    <>
                        {field(
                            'Next update (YYYY-MM-DDTHH:mm, Vietnam time)',
                            due,
                            setDue
                        )}
                        {field(
                            'Estimated restoration (optional, same format)',
                            estimate,
                            setEstimate
                        )}
                        {field(
                            'Workaround (optional)',
                            workaround,
                            setWorkaround,
                            true
                        )}
                    </>
                ) : null}
                {validation || write.failure ? (
                    <AsyncState
                        kind="error"
                        title={validation || write.failure || 'Could not save'}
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
                {onClose ? (
                    <ActionButton
                        colorStyle="outline"
                        colorFamily="slate"
                        size="form"
                        label="Close form"
                        disabled={busy || write.uncertain}
                        onPress={onClose}
                    />
                ) : null}
            </View>
        </SectionCard>
    );
}
