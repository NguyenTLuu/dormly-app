import { notificationKeys } from '@/features/notifications/notifications.keys';
import { LabeledButton } from '@/components/ui/ActionButton';
import {
    publishNotification,
    type PublishNotificationInput,
} from '@/features/notifications/notification.api';
import FeatureInfo from '@/components/feedback/FeatureInfo';
import FormField from '@/components/forms/FormField';
import { DormlyTypography as type } from '@/theme/theme';
import type { NotificationPriority } from '@/features/dashboard/data/manager-dashboard-actions';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { toast } from 'sonner-native';

import NotificationOptionGroup from './NotificationOptionGroup';
import NotificationRecipientPicker, {
    useNotificationAudience,
} from './NotificationRecipientPicker';

const channelOptions = [
    { id: 'WEBSOCKET', label: 'In-app' },
    { id: 'EMAIL', label: 'Email' },
] as const;

const priorityChoices = [
    { value: 'Normal', label: 'Normal', tone: 'info' },
    { value: 'Important', label: 'Important', tone: 'warning' },
    { value: 'Emergency', label: 'Emergency', tone: 'danger' },
] as const;

export default function AdminNotificationComposer() {
    const audience = useNotificationAudience();
    const queryClient = useQueryClient();
    const send = useMutation({ mutationFn: publishNotification, retry: false });
    const sending = useRef(false);
    const [title, setTitle] = useState('');
    const [channels, setChannels] = useState<
        PublishNotificationInput['channels']
    >(['WEBSOCKET']);
    const [message, setMessage] = useState('');
    const [priority, setPriority] = useState<NotificationPriority>('Normal');
    const [resultMessage, setResultMessage] = useState('');
    const pending = send.isPending;
    const canSend =
        audience.ready &&
        audience.recipients.length > 0 &&
        channels.length > 0 &&
        !!title.trim() &&
        !!message.trim() &&
        !pending;

    const handlePublish = async () => {
        if (!canSend || sending.current) return;
        sending.current = true;
        setResultMessage('');
        try {
            const { accepted, failed } = await send.mutateAsync({
                title: title.trim(),
                message: message.trim(),
                priority,
                recipients: audience.recipients,
                audience: audience.label ?? 'Specific people',
                channels,
            });
            if (failed.length) {
                audience.setSelection({
                    kind: 'people',
                    emails: failed.map((email) => email.toLowerCase()),
                });
                setResultMessage(
                    accepted +
                        ' accepted. ' +
                        failed.length +
                        ' unconfirmed. Review the selected emails and sending history before retrying.'
                );
                toast.warning('Some requests could not be confirmed');
            } else {
                toast.success(
                    'Request accepted for ' + accepted + ' recipients'
                );
                setTitle('');
                setMessage('');
                setPriority('Normal');
                audience.setSelection({ kind: 'people', emails: [] });
            }
        } catch {
            toast.error('Could not submit notification');
        } finally {
            sending.current = false;
            void queryClient.invalidateQueries({
                queryKey: notificationKeys.operatorLogs,
            });
            void queryClient.invalidateQueries({
                queryKey: notificationKeys.operatorLogDetails,
            });
        }
    };

    return (
        <View className="gap-3">
            <FeatureInfo icon="people-outline">
                Search by account email or name and select each recipient. For a
                room, floor, or block, the app uses current room assignments.
                Preview the email list before sending. In-app appears in
                Notifications. Email goes to the email mailbox.
            </FeatureInfo>
            <NotificationRecipientPicker
                key={audience.selection.kind}
                audience={audience}
                disabled={pending}
            />
            <NotificationOptionGroup<
                PublishNotificationInput['channels'][number]
            >
                label="Channels"
                options={channelOptions.map((option) => ({
                    value: option.id,
                    label: option.label,
                }))}
                selected={channels}
                multiple
                disabled={pending}
                onChange={(id) =>
                    setChannels((current) =>
                        current.includes(id)
                            ? current.filter((channel) => channel !== id)
                            : [...current, id]
                    )
                }
            />
            {!!resultMessage && (
                <Text className="text-amber-800">{resultMessage}</Text>
            )}
            <FormField
                label="Title"
                value={title}
                onChangeText={setTitle}
                editable={!pending}
                placeholder="Notification title"
                focusAppearance="border"
                style={[type.supporting, { minHeight: 48, padding: 12 }]}
            />
            <NotificationOptionGroup<NotificationPriority>
                label="Priority"
                options={priorityChoices}
                selected={[priority]}
                onChange={setPriority}
                disabled={pending}
            />
            <FormField
                label="Message"
                value={message}
                onChangeText={setMessage}
                editable={!pending}
                placeholder="Write the notification message"
                multiline
                textAlignVertical="top"
                focusAppearance="border"
                style={[type.supporting, { minHeight: 90, padding: 12 }]}
            />
            <LabeledButton
                size="form"
                colorStyle="primary"
                colorFamily="blue"
                disabled={!canSend}
                onPress={handlePublish}
                className="flex-row items-center justify-center"
            >
                {({ label: renderLabel, icon: renderIcon }) => (
                    <>
                        {renderIcon((color) => (
                            <Ionicons name="send-outline" size={19} color={color} />
                        ))}
                        {renderLabel({
                            className: 'ml-2',
                            children: pending ? 'Submitting…' : 'Send notification',
                        })}
                    </>
                )}
            </LabeledButton>
        </View>
    );
}
