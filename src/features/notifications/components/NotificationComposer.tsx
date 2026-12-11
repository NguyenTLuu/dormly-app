import { ButtonLabel, LabeledButton } from '@/components/ui/ActionButton';
import { Ionicons } from '@expo/vector-icons';
import {
    NotificationAudienceScope,
    NotificationDraftInput,
    NotificationPriority,
} from '@/features/dashboard/data/manager-dashboard-actions';
import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import NotificationAudienceSelector from './NotificationAudienceSelector';
import NotificationPrioritySelector from './NotificationPrioritySelector';

interface NotificationComposerProps {
    onCreate: (input: NotificationDraftInput) => boolean;
}

export default function NotificationComposer({
    onCreate,
}: NotificationComposerProps) {
    const [title, setTitle] = useState('');
    const [message, setMessage] = useState('');
    const [priority, setPriority] = useState<NotificationPriority>('Normal');
    const [audienceScope, setAudienceScope] =
        useState<NotificationAudienceScope>('All residents');
    const [audienceTargets, setAudienceTargets] = useState<string[]>([]);

    const handleCreate = () => {
        const created = onCreate({
            title: title.trim(),
            message: message.trim(),
            priority,
            audienceScope,
            audienceTargets,
        });

        if (created) {
            setTitle('');
            setMessage('');
            setPriority('Normal');
            setAudienceScope('All residents');
            setAudienceTargets([]);
        }
    };

    return (
        <View className="gap-3">
            <View>
                <Text className="text-[#475569] text-xs font-bold mb-1.5">
                    Title
                </Text>
                <TextInput
                    value={title}
                    onChangeText={setTitle}
                    placeholder="Notification title"
                    placeholderTextColor="#94A3B8"
                    className="bg-[#F8FAFC] px-3.5 text-[#1E293B] font-semibold border border-slate-200 dormly-input-text dormly-input-frame"
                />
            </View>
            <NotificationPrioritySelector
                value={priority}
                onChange={setPriority}
            />
            <NotificationAudienceSelector
                scope={audienceScope}
                targets={audienceTargets}
                onScopeChange={setAudienceScope}
                onTargetsChange={setAudienceTargets}
            />
            <View>
                <Text className="text-[#475569] text-xs font-bold mb-1.5">
                    Message
                </Text>
                <TextInput
                    value={message}
                    onChangeText={setMessage}
                    placeholder="Write the notification message"
                    placeholderTextColor="#94A3B8"
                    multiline
                    textAlignVertical="top"
                    className="min-h-[90px] bg-[#F8FAFC] px-3.5 text-[#1E293B] font-semibold border border-slate-200 dormly-input-text rounded-dormly-input"
                />
            </View>
            <LabeledButton
                size="form"
                activeOpacity={0.8}
                onPress={handleCreate}
                className="bg-[#2563EB] flex-row items-center justify-center"
            >
                <Ionicons name="add-circle-outline" size={19} color="white" />
                <ButtonLabel className="text-white ml-2">
                    Create draft
                </ButtonLabel>
            </LabeledButton>
        </View>
    );
}
