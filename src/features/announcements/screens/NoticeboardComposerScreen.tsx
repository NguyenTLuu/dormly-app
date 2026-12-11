import { announcementKeys } from '@/features/announcements/announcements.keys';
import { ButtonLabel, LabeledButton } from '@/components/ui/ActionButton';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';

import { createAdminAnnouncement } from '@/features/announcements/announcement.api';
import { useAuth } from '@/providers/AuthProvider';
import FeatureInfo from '@/components/feedback/FeatureInfo';
import { ManagerHeader } from '@/components/manager-dashboard';
import { ServiceState } from '@/features/account/components/ServicePage';
import { useRefreshNoticeboard } from '@/features/announcements/hooks/useNoticeboard';
import {
    notificationPalette,
    parseNotificationPriority,
} from '@/features/notifications/app-notifications.utils';
import { announcementInput } from '@/features/announcements/noticeboard.utils';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { toast } from 'sonner-native';

export default function NoticeboardComposerScreen() {
    const { hasRole, session } = useAuth();
    const router = useRouter();
    const client = useQueryClient();
    const refresh = useRefreshNoticeboard();
    const paddingBottom = 40;
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [priority, setPriority] = useState('NORMAL');
    const [error, setError] = useState('');
    const create = useMutation({
        mutationFn: async () => {
            if (!hasRole('ADMIN'))
                throw new Error(
                    'Only Admin accounts can publish announcements.'
                );
            return createAdminAnnouncement(
                announcementInput(
                    title,
                    content,
                    priority,
                    session?.fullName || session?.email || ''
                )
            );
        },
        onSuccess: (saved) => {
            client.setQueryData(
                announcementKeys.operatorDetail(session?.userId, saved.id),
                saved
            );
            refresh();
            toast.success('Announcement published');
            router.replace({
                pathname: '/operations/dashboard/noticeboard/[id]',
                params: { id: saved.id },
            });
        },
        onError: (failure) => {
            setError(
                isAxiosError<{ message?: string }>(failure)
                    ? failure.response?.data?.message ||
                          'Could not publish. Your draft is kept; please try again.'
                    : failure instanceof Error
                      ? failure.message
                      : 'Could not publish. Please try again.'
            );
        },
    });
    if (!hasRole('ADMIN'))
        return (
            <View className="flex-1 bg-[#F4FAFD] p-4">
                <ServiceState
                    title="Publishing is unavailable"
                    message="Only Admin accounts can publish announcements."
                />
            </View>
        );
    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <ManagerHeader
                        title="Create announcement"
                        subtitle="Publish a public dormitory notice"
                        onBack={() => {
                            if (!create.isPending) {
                                if (router.canGoBack()) router.back();
                                else
                                    router.replace(
                                        '/operations/dashboard/noticeboard'
                                    );
                            }
                        }}
                    />
                </HeaderChrome>
                <HeaderScrollView
                    keyboardAware
                    keyboardShouldPersistTaps="handled"
                    className="mt-2"
                    contentContainerStyle={{
                        paddingHorizontal: 16,
                        paddingBottom,
                        gap: 16,
                    }}
                >
                    <FeatureInfo>
                        This announcement will appear on the public noticeboard.
                        It does not send a personal notification. Review your
                        content before publishing.
                    </FeatureInfo>
                    <View className="bg-white rounded-2xl border border-slate-200 p-4 gap-3">
                        <Text className="text-slate-800 font-bold">Title</Text>
                        <TextInput
                            accessibilityLabel="Announcement title"
                            value={title}
                            onChangeText={setTitle}
                            editable={!create.isPending}
                            maxLength={500}
                            placeholder="Give this notice a clear title"
                            placeholderTextColor="#64748B"
                            className="border border-slate-200 px-3 text-slate-800 dormly-input-text dormly-input-frame"
                        />
                        <Text className="text-slate-500 text-xs text-right">
                            {title.length}/500
                        </Text>
                        <Text className="text-slate-800 font-bold">
                            Content
                        </Text>
                        <TextInput
                            accessibilityLabel="Announcement content"
                            value={content}
                            onChangeText={setContent}
                            editable={!create.isPending}
                            multiline
                            textAlignVertical="top"
                            placeholder="What do residents need to know?"
                            placeholderTextColor="#64748B"
                            className="min-h-48 border border-slate-200 px-3 text-slate-800 dormly-input-text rounded-dormly-input"
                        />
                        <Text className="text-slate-800 font-bold mt-2">
                            Priority
                        </Text>
                        <View className="flex-row flex-wrap gap-2">
                            {['NORMAL', 'IMPORTANT', 'EMERGENCY'].map(
                                (value) => {
                                    const level =
                                            parseNotificationPriority(value),
                                        palette = notificationPalette(level);
                                    return (
                                        <TouchableOpacity
                                            key={value}
                                            accessibilityRole="button"
                                            accessibilityState={{
                                                selected: priority === value,
                                            }}
                                            disabled={create.isPending}
                                            onPress={() => setPriority(value)}
                                            className="rounded-xl border px-3 py-3"
                                            style={{
                                                backgroundColor:
                                                    priority === value
                                                        ? palette.badge
                                                        : '#FFFFFF',
                                                borderColor:
                                                    priority === value
                                                        ? palette.color
                                                        : '#CBD5E1',
                                            }}
                                        >
                                            <Text
                                                style={{ color: palette.color }}
                                                className="text-sm font-bold"
                                            >
                                                {level}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                }
                            )}
                        </View>
                        <Text className="text-slate-600 text-xs mt-2">
                            Author: {session?.fullName || session?.email}
                        </Text>
                    </View>
                    {error ? (
                        <Text
                            accessibilityRole="alert"
                            className="bg-red-50 rounded-xl p-4 text-red-700 leading-5"
                        >
                            {error}
                        </Text>
                    ) : null}
                    <LabeledButton
                        size="form"
                        accessibilityRole="button"
                        disabled={
                            create.isPending || !title.trim() || !content.trim()
                        }
                        onPress={() => {
                            setError('');
                            create.mutate();
                        }}
                        className={` items-center ${create.isPending || !title.trim() || !content.trim() ? 'bg-slate-200' : 'bg-blue-600'}`}
                    >
                        <ButtonLabel
                            className={` ${create.isPending || !title.trim() || !content.trim() ? 'text-slate-600' : 'text-white'}`}
                        >
                            {create.isPending
                                ? 'Publishing...'
                                : 'Publish announcement'}
                        </ButtonLabel>
                    </LabeledButton>
                </HeaderScrollView>
            </View>
        </ScrollHeaderScope>
    );
}
