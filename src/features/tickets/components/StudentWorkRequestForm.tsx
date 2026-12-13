import { LabeledButton } from '@/components/ui/ActionButton';
import SectionCard from '@/components/ui/SectionCard';
import { ActiveStudentIncidents } from '@/features/incidents/screens/StudentIncidents';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';

import { createTicketApi } from '@/features/tickets/ticket.api';
import AttachmentPicker from '@/features/tickets/components/AttachmentPicker';
import TicketCategoryPicker from '@/features/tickets/components/TicketCategoryPicker';
import { useRefreshTicketQueries } from '@/features/tickets/hooks/useMyTickets';
import { ticketUploadError } from '@/features/tickets/student-tickets.utils';
import type { ApiErrorResponse } from '@/services/api/api.types';
import type {
    TicketAttachment,
    TicketCategory,
} from '@/features/tickets/ticket.types';
import { isAxiosError } from 'axios';
import { Ionicons } from '@expo/vector-icons';
import { DormlyColors as colors, DormlyInput } from '@/theme/theme';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { toast } from 'sonner-native';

import StudentRequestHeader from '@/components/layout/header/StudentRequestHeader';

const fieldStyle = {
    ...DormlyInput.frame,
    ...DormlyInput.text,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border.neutral,
    color: colors.text.primary,
    backgroundColor: colors.background.canvas,
};

export default function StudentWorkRequestForm() {
    const router = useRouter();
    const refreshTickets = useRefreshTicketQueries();
    const [category, setCategory] = useState<TicketCategory>();
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [attachments, setAttachments] = useState<TicketAttachment[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isPickingAttachments, setIsPickingAttachments] = useState(false);
    const bottomPadding = 40;

    const getErrorMessage = (error: unknown) => {
        if (isAxiosError<ApiErrorResponse>(error)) {
            return error.response?.data?.message ?? 'Please try again.';
        }
        return 'Please try again.';
    };

    const handleSubmit = async () => {
        if (isSubmitting || isPickingAttachments) return;
        if (!category) {
            toast.error('Select a ticket category');
            return;
        }
        if (!title.trim() || !description.trim()) {
            toast.error('Title and description are required');
            return;
        }
        const uploadError = ticketUploadError(attachments);
        if (uploadError) {
            toast.error(uploadError);
            return;
        }

        setIsSubmitting(true);
        try {
            const ticket = await createTicketApi({
                category,
                title: title.trim(),
                description: description.trim(),
                files: attachments,
            });
            toast.success('Issue ticket submitted', {
                description: `${ticket.code} is now open for review.`,
            });
            refreshTickets();
            router.replace({
                pathname: '/student/requests/tickets/[id]',
                params: { id: ticket.id },
            });
        } catch (error) {
            toast.error('Could not submit ticket', {
                description: getErrorMessage(error),
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <StudentRequestHeader
                        title="Create issue ticket"
                        subtitle="Select a category and tell dormitory management what happened"
                        color="#EA580C"
                    />
                </HeaderChrome>
                <HeaderScrollView
                    keyboardAware
                    className="flex-1"
                    keyboardShouldPersistTaps="handled"
                    keyboardDismissMode="on-drag"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: bottomPadding }}
                >
                    <View className="px-4 pt-5" style={{ gap: 14 }}>
                        <ActiveStudentIncidents beforeTicket />
                        <TicketCategoryPicker
                            value={category}
                            onChange={setCategory}
                            disabled={isSubmitting}
                        />

                        <SectionCard
                            variant="grouped"
                            className="gap-dormly-12"
                            style={{ padding: 12 }}
                        >
                            <View className="gap-dormly-8">
                                <View className="gap-dormly-8">
                                    <FormLabel
                                        label="Title"
                                        icon="document-text-outline"
                                    />
                                    <TextInput
                                        accessibilityLabel="Title (required)"
                                        value={title}
                                        onChangeText={setTitle}
                                        placeholder="Example: Bathroom light is not working"
                                        placeholderTextColor={colors.text.muted}
                                        maxLength={200}
                                        editable={!isSubmitting}
                                        style={fieldStyle}
                                    />
                                    <Text
                                        className="text-right text-dormly-text-muted"
                                        style={{ fontSize: 12, lineHeight: 16 }}
                                    >
                                        {title.length}/200
                                    </Text>
                                </View>
                                <View className="gap-dormly-8">
                                    <FormLabel
                                        label="Description"
                                        icon="chatbox-ellipses-outline"
                                    />
                                    <TextInput
                                        accessibilityLabel="Description (required)"
                                        value={description}
                                        onChangeText={setDescription}
                                        placeholder="Describe what happened, where it happened, and details that can help management."
                                        placeholderTextColor={colors.text.muted}
                                        multiline
                                        textAlignVertical="top"
                                        editable={!isSubmitting}
                                        style={[fieldStyle, { minHeight: 104 }]}
                                    />
                                </View>
                            </View>

                            <View className="h-px bg-dormly-border-decorative" />
                            <AttachmentPicker
                                disabled={isSubmitting}
                                attachments={attachments}
                                accentColor="#EA580C"
                                accentBg="#FFF7ED"
                                onChange={setAttachments}
                                onPickingChange={setIsPickingAttachments}
                                presentation="issue"
                            />
                        </SectionCard>

                        <LabeledButton
                            size="form"
                            colorStyle="primary"
                            colorFamily="orange"
                            disabled={isSubmitting || isPickingAttachments}
                            onPress={handleSubmit}
                            className="items-center"
                        >
                            {({ label: renderLabel }) => (
                                <>
                                    {renderLabel({
                                        children: isSubmitting
                                            ? 'Submitting ticket...'
                                            : 'Submit issue ticket',
                                    })}
                                </>
                            )}
                        </LabeledButton>
                    </View>
                </HeaderScrollView>
            </View>
        </ScrollHeaderScope>
    );
}

function FormLabel({
    label,
    icon,
}: {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
}) {
    return (
        <View className="flex-row items-center gap-dormly-8">
            <View className="h-7 w-7 items-center justify-center rounded-lg bg-orange-50">
                <Ionicons
                    name={icon}
                    size={18}
                    color="#EA580C"
                    accessible={false}
                />
            </View>
            <Text
                className="shrink font-semibold text-dormly-text-primary"
                style={{ fontSize: 13, lineHeight: 18 }}
            >
                {label}
                <Text className="text-dormly-status-on-danger"> *</Text>
            </Text>
        </View>
    );
}
