import { accountKeys } from '@/features/account/account.keys';
import { transferKeys } from '@/features/transfers/transfers.keys';
import { LabeledButton } from '@/components/ui/ActionButton';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';

import { createTransferRequestApi } from '@/features/transfers/transfer.api';
import StudentRequestHeader from '@/components/layout/header/StudentRequestHeader';
import type { ApiErrorResponse } from '@/services/api/api.types';
import { Ionicons } from '@expo/vector-icons';
import { isAxiosError } from 'axios';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/providers/AuthProvider';
import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { toast } from 'sonner-native';

export default function StudentTransferRequestScreen() {
    const router = useRouter();
    const { session } = useAuth();
    const client = useQueryClient();
    const [reason, setReason] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const bottomPadding = 40;

    const handleSubmit = async () => {
        if (isSubmitting) return;
        const normalizedReason = reason.trim();
        if (!normalizedReason) {
            toast.error('Transfer reason is required');
            return;
        }

        setIsSubmitting(true);
        try {
            await createTransferRequestApi({ reason: normalizedReason });
            toast.success('Transfer request submitted', {
                description:
                    'Dormitory management will review your request and propose a suitable room.',
            });
            void client.invalidateQueries({
                queryKey: accountKeys.studentService(session?.userId, 'transfers'),
            });
            void client.invalidateQueries({ queryKey: transferKeys.managerLists });
            router.replace('/student/requests/transfers');
        } catch (error) {
            const message = isAxiosError<ApiErrorResponse>(error)
                ? error.response?.data?.message
                : undefined;
            toast.error('Could not submit transfer request', {
                description: message ?? 'Please try again.',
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
                        title="Room transfer"
                        subtitle="Tell us why you need a room change"
                        color="#2563EB"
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
                    <View className="px-4 pt-5">
                        <View className="bg-blue-50 border border-blue-100 rounded-3xl p-4 flex-row">
                            <View className="w-10 h-10 rounded-xl bg-white items-center justify-center">
                                <Ionicons
                                    name="information-circle-outline"
                                    size={22}
                                    color="#2563EB"
                                />
                            </View>
                            <View className="ml-3 flex-1">
                                <Text className="text-[#1E3A8A] text-sm font-bold">
                                    How transfer requests work
                                </Text>
                                <Text className="text-[#475569] text-xs leading-5 mt-1">
                                    Submit your reason first. Dormitory
                                    management will review your current
                                    assignment and contact you with a suitable
                                    available room.
                                </Text>
                            </View>
                        </View>

                        <View className="bg-white rounded-3xl p-4 border border-slate-100 shadow-xl mt-5">
                            <Text className="text-[#1E293B] text-sm font-bold">
                                Transfer reason
                                <Text className="text-red-500"> *</Text>
                            </Text>
                            <Text className="text-[#94A3B8] text-xs font-medium mt-1">
                                Include details that can help management
                                evaluate your request.
                            </Text>
                            <TextInput
                                value={reason}
                                onChangeText={setReason}
                                multiline
                                textAlignVertical="top"
                                editable={!isSubmitting}
                                placeholder="Example: I need a quieter room to study due to recurring noise at night."
                                placeholderTextColor="#94A3B8"
                                className="min-h-36 bg-slate-50 border border-slate-200 px-4 text-[#1E293B] mt-3 dormly-input-text rounded-dormly-input"
                            />
                        </View>

                        <LabeledButton
                            size="form"
                            layoutClassName="mt-5"
                            colorStyle="primary"
                            colorFamily="blue"
                            disabled={isSubmitting}
                            onPress={handleSubmit}
                            className="items-center"
                        >
                            {({ label: renderLabel }) => (
                                <>
                                    {renderLabel({
                                        children: isSubmitting
                                            ? 'Submitting request...'
                                            : 'Submit transfer request',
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
