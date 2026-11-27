import HeaderChrome from '@/components/HeaderChrome';
import { ScrollHeaderScope } from '@/components/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/HeaderScrollView';
import { allowsTicket } from '@/utils/ticket-workflow';
import TicketHistory from '@/components/ticket-workflow/TicketHistory';

import { addAdminTicketComment, getAdminTicketDetail } from '@/api/adminApi';
import TicketFiles from '@/components/admin/TicketFiles';
import * as DocumentPicker from 'expo-document-picker';
import { AdminHeader } from '@/components/admin';
import TicketWorkEditor from '@/components/admin/TicketWorkEditor';
import type { AdminTicketDetail, AdminTicketStatus } from '@/types/admin';
import { Ionicons } from '@expo/vector-icons';
import { DormlyColors, DormlyTypography } from '@/constants/theme';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {
    ActivityIndicator,
    RefreshControl,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { toast } from 'sonner-native';

export default function AdminTicketDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const paddingBottom = 32;
    const queryClient = useQueryClient();
    const [comment, setComment] = useState('');
    const [internal, setInternal] = useState(true);
    const [files, setFiles] = useState<DocumentPicker.DocumentPickerAsset[]>(
        []
    );
    const pickFiles = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                multiple: true,
                copyToCacheDirectory: true,
                type: [
                    'image/png',
                    'image/jpeg',
                    'image/gif',
                    'image/webp',
                    'application/pdf',
                ],
            });
            if (result.canceled) return;
            if (
                files.length + result.assets.length > 5 ||
                result.assets.some(
                    (file) => !file.size || file.size > 10 * 1024 * 1024
                )
            )
                return toast.error('Maximum 5 files, 10 MB per file');
            setFiles((current) => [...current, ...result.assets]);
        } catch {
            toast.error('Could not select files');
        }
    };
    const ticket = useQuery({
        queryKey: ['admin-ticket', id],
        queryFn: () => getAdminTicketDetail(id),
        enabled: Boolean(id),
    });
    const refresh = () => {
        return Promise.all([
            queryClient.invalidateQueries({ queryKey: ['admin-ticket', id] }),
            queryClient.invalidateQueries({ queryKey: ['admin-tickets'] }),
            queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
            queryClient.invalidateQueries({ queryKey: ['manager-tickets'] }),
            queryClient.invalidateQueries({
                queryKey: ['operational-insights'],
            }),
            queryClient.invalidateQueries({ queryKey: ['ticket-history'] }),
            queryClient.invalidateQueries({ queryKey: ['ticket-metrics'] }),
            queryClient.invalidateQueries({
                queryKey: ['ticket-metric-records'],
            }),
            queryClient.invalidateQueries({ queryKey: ['ticket-reopens'] }),
            queryClient.invalidateQueries({
                queryKey: ['personal-notifications'],
            }),
        ]);
    };
    const commentMutation = useMutation({
        mutationFn: () => {
            if (!ticket.data || !allowsTicket(ticket.data, 'COMMENT'))
                throw new Error('Comments are unavailable.');
            return addAdminTicketComment(id, comment.trim(), internal, files);
        },
        onSuccess: () => {
            setComment('');
            setFiles([]);
            toast.success('Comment added');
            refresh();
        },
        onError: () => {
            toast.error('Could not add comment. Refreshing ticket.');
            void refresh();
        },
    });

    if (ticket.isLoading) {
        return (
            <View className="flex-1 bg-[#F4FAFD] items-center justify-center">
                <ActivityIndicator color="#2563EB" />
            </View>
        );
    }
    if (ticket.isError || !ticket.data) {
        return (
            <ScrollHeaderScope>
                <View className="flex-1 bg-[#F4FAFD]">
                    <HeaderChrome>
                        <AdminHeader
                            title="Ticket Detail"
                            subtitle="Unable to load ticket"
                            onBack={() => router.back()}
                        />
                    </HeaderChrome>
                    <View className="m-4 bg-red-50 border border-red-200 rounded-2xl p-5">
                        <Text className="text-red-700 font-bold">
                            Could not load this ticket.
                        </Text>
                    </View>
                </View>
            </ScrollHeaderScope>
        );
    }
    const item = ticket.data;
    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <AdminHeader
                        title="Ticket Detail"
                        subtitle={`${item.category} · ${item.code}`}
                        onBack={() => router.back()}
                    />
                </HeaderChrome>
                <HeaderScrollView
                    keyboardAware
                    className="mt-2 px-4"
                    contentContainerStyle={{ paddingBottom }}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl
                            refreshing={ticket.isRefetching}
                            onRefresh={() => void ticket.refetch()}
                            tintColor="#2563EB"
                            colors={['#2563EB']}
                        />
                    }
                >
                    <TicketSummary ticket={item} />
                    <TicketWorkEditor ticket={item} onSaved={refresh} />
                    <InfoCard title="Description" icon="document-text-outline">
                        <Text className="text-[#334155] text-sm leading-6">
                            {item.description || 'No description provided.'}
                        </Text>
                    </InfoCard>
                    <InfoCard
                        title={`Attachments (${item.attachments?.length ?? 0})`}
                        icon="attach-outline"
                    >
                        <TicketFiles
                            files={item.attachments ?? []}
                            onChanged={refresh}
                        />
                    </InfoCard>
                    <InfoCard
                        title={`Comments (${item.comments?.length ?? 0})`}
                        icon="chatbubble-ellipses-outline"
                    >
                        {item.comments?.length ? (
                            item.comments.map((entry) => (
                                <View
                                    key={entry.id}
                                    className="border-b border-slate-100 pb-3 mb-3"
                                >
                                    <View className="flex-row items-center">
                                        <View className="w-9 h-9 rounded-full bg-blue-50 items-center justify-center">
                                            <Text className="text-blue-600 font-bold">
                                                {initials(entry.authorName)}
                                            </Text>
                                        </View>
                                        <Text className="text-[#1E293B] text-sm font-bold ml-2">
                                            {entry.authorName}
                                        </Text>
                                        <View
                                            className={`ml-2 px-2 py-0.5 rounded-full ${entry.internal ? 'bg-blue-50' : 'bg-purple-50'}`}
                                        >
                                            <Text
                                                className={`text-[10px] font-bold ${entry.internal ? 'text-blue-600' : 'text-purple-600'}`}
                                            >
                                                {entry.internal
                                                    ? 'Internal'
                                                    : 'Student'}
                                            </Text>
                                        </View>
                                    </View>
                                    <Text className="text-[#334155] text-sm leading-5 mt-2 ml-11">
                                        {entry.body}
                                    </Text>
                                    <TicketFiles
                                        files={entry.attachments ?? []}
                                        onChanged={refresh}
                                    />
                                    <Text className="text-[#94A3B8] text-[10px] mt-1 ml-11">
                                        {entry.createdAt
                                            ? formatDateTime(entry.createdAt)
                                            : 'Just now'}
                                    </Text>
                                </View>
                            ))
                        ) : (
                            <Text className="text-slate-500 text-sm">
                                No comments yet.
                            </Text>
                        )}
                        {allowsTicket(item, 'COMMENT') && (
                            <View className="border border-slate-200 rounded-xl mt-1">
                                <TextInput
                                    value={comment}
                                    onChangeText={setComment}
                                    multiline
                                    placeholder="Add a comment..."
                                    placeholderTextColor="#94A3B8"
                                    className="min-h-20 px-3 py-3 text-[#1E293B]"
                                    textAlignVertical="top"
                                />
                                <View className="p-3 gap-2">
                                    <TouchableOpacity
                                        disabled={commentMutation.isPending}
                                        onPress={() => void pickFiles()}
                                    >
                                        <Text className="text-blue-700 font-bold">
                                            Attach images / PDF (max 5)
                                        </Text>
                                    </TouchableOpacity>
                                    {files.map((file, index) => (
                                        <TouchableOpacity
                                            key={file.uri + index}
                                            disabled={commentMutation.isPending}
                                            onPress={() =>
                                                setFiles((current) =>
                                                    current.filter(
                                                        (_, position) =>
                                                            position !== index
                                                    )
                                                )
                                            }
                                        >
                                            <Text className="text-slate-600">
                                                {file.name} · Remove
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                                <View className="flex-row items-center justify-between border-t border-slate-100 px-3 py-2">
                                    <TouchableOpacity
                                        onPress={() =>
                                            setInternal((value) => !value)
                                        }
                                        className={`px-2.5 py-1.5 rounded-lg ${internal ? 'bg-blue-50' : 'bg-purple-50'}`}
                                    >
                                        <Text
                                            className={`text-[10px] font-bold ${internal ? 'text-blue-600' : 'text-purple-600'}`}
                                        >
                                            {internal
                                                ? 'Internal comment'
                                                : 'Student-visible'}
                                        </Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        disabled={
                                            !comment.trim() ||
                                            commentMutation.isPending
                                        }
                                        onPress={() => commentMutation.mutate()}
                                        className="w-9 h-9 rounded-full bg-blue-600 items-center justify-center"
                                    >
                                        <Ionicons
                                            name="send"
                                            size={16}
                                            color="white"
                                        />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}
                    </InfoCard>
                    <TicketHistory id={item.id} />
                </HeaderScrollView>
            </View>
        </ScrollHeaderScope>
    );
}

function TicketSummary({ ticket }: { ticket: AdminTicketDetail }) {
    return (
        <View
            className="bg-white rounded-2xl p-3 mb-4"
            style={{
                borderWidth: 1,
                borderColor: DormlyColors.status.info,
                boxShadow: '0px 2px 8px rgba(15, 23, 42, 0.06)',
            }}
        >
            <View className="flex-row items-start gap-2">
                <View className="w-10 h-10 rounded-xl bg-blue-50 items-center justify-center">
                    <Ionicons
                        name="ticket-outline"
                        size={24}
                        accessible={false}
                        color="#2563EB"
                    />
                </View>
                <View className="flex-1 min-w-0">
                    <Text className="text-blue-600 font-bold text-sm">
                        {ticket.code}
                    </Text>
                    <Text className="text-[#1E293B] text-base font-bold mt-1">
                        {ticket.title}
                    </Text>
                </View>
                <StatusChip status={ticket.status} />
            </View>
            <View className="flex-row flex-wrap mt-3">
                <Meta
                    icon="person-outline"
                    position={0}
                    label="Reported by"
                    value={ticket.reporterName || 'Unknown'}
                />
                <Meta
                    icon="business-outline"
                    position={1}
                    label="Location"
                    value={ticket.buildingNodeName || 'Not assigned'}
                />
                <Meta
                    icon="calendar-outline"
                    position={2}
                    label="Created"
                    value={
                        ticket.createdAt
                            ? formatDateTime(ticket.createdAt)
                            : 'Unknown'
                    }
                />
                <Meta
                    icon="alarm-outline"
                    position={3}
                    label="Resolution due"
                    value={
                        ticket.resolutionDueAt
                            ? formatDateTime(ticket.resolutionDueAt)
                            : ticket.dueDate
                              ? ticket.dueDate + ' (legacy)'
                              : 'Not set'
                    }
                />
            </View>
        </View>
    );
}

function InfoCard({
    title,
    icon,
    children,
}: {
    title: string;
    icon: keyof typeof Ionicons.glyphMap;
    children: React.ReactNode;
}) {
    return (
        <View className="bg-white rounded-2xl border border-slate-100 p-4 mb-4">
            <View className="flex-row items-center mb-3">
                <View className="w-10 h-10 rounded-full bg-blue-50 items-center justify-center">
                    <Ionicons name={icon} size={21} color="#2563EB" />
                </View>
                <Text className="text-[#1E293B] text-base font-bold ml-3">
                    {title}
                </Text>
            </View>
            {children}
        </View>
    );
}

function Meta({
    icon,
    label,
    value,
    position,
}: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    value: string;
    position: number;
}) {
    return (
        <View
            style={{
                width: '50%',
                paddingVertical: 10,
                paddingHorizontal: 8,
                borderRightWidth: position % 2 === 0 ? 1 : 0,
                borderBottomWidth: position < 2 ? 1 : 0,
                borderColor: DormlyColors.border.decorative,
            }}
        >
            <View className="flex-row items-center gap-dormly-4">
                <Ionicons
                    name={icon}
                    size={18}
                    color={DormlyColors.action.primary}
                    accessible={false}
                />
                <Text
                    style={[
                        DormlyTypography.caption,
                        { color: DormlyColors.text.secondary, flexShrink: 1 },
                    ]}
                >
                    {label}
                </Text>
            </View>
            <Text
                style={[
                    DormlyTypography.supporting,
                    {
                        color: DormlyColors.text.primary,
                        fontWeight: '600',
                        marginTop: 4,
                    },
                ]}
            >
                {value}
            </Text>
        </View>
    );
}

function StatusChip({ status }: { status: AdminTicketStatus }) {
    const color =
        status === 'OPEN'
            ? 'text-blue-600 bg-blue-100'
            : status === 'IN_PROGRESS'
              ? 'text-orange-600 bg-orange-50'
              : status === 'RESOLVED'
                ? 'text-emerald-600 bg-emerald-50'
                : status === 'REJECTED'
                  ? 'text-red-600 bg-red-50'
                  : 'text-purple-600 bg-purple-50';
    const pieces = color.split(' ');
    return (
        <View className={`px-2.5 py-1.5 rounded-full ${pieces[1]}`}>
            <Text className={`text-[10px] font-bold ${pieces[0]}`}>
                {status.replace('_', ' ')}
            </Text>
        </View>
    );
}

function initials(name?: string) {
    return (name || 'User')
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
}
function formatDateTime(value: string) {
    return new Intl.DateTimeFormat('en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    }).format(new Date(value));
}
