import { accountKeys } from '@/features/account/account.keys';
import { LabeledButton } from '@/components/ui/ActionButton';
import DomainStatusBadge from '@/components/data-display/DomainStatusBadge';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';
import {
    getStudentDocuments,
    uploadStudentDocument,
} from '@/features/account/student-profile.api';
import StudentRequestHeader from '@/components/layout/header/StudentRequestHeader';
import ResidentDocumentPreview from '@/features/residents/components/ResidentDocumentPreview';
import { useAuth } from '@/providers/AuthProvider';
import {
    studentDocumentMimeTypes,
    studentDocumentUploadError,
} from '@/features/account/student-documents.utils';
import { serviceTime } from '@/features/account/student-services.utils';
import { DormlyColors as colors } from '@/theme/theme';
import { useFocusEffect } from 'expo-router';
import type {
    StudentDocument,
    StudentDocumentType,
} from '@/features/account/student-profile.types';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import React, { useState, useCallback } from 'react';
import { ActivityIndicator, RefreshControl, Text, View } from 'react-native';
import { toast } from 'sonner-native';

const documentDefinitions: {
    type: StudentDocumentType;
    title: string;
    description: string;
    icon: keyof typeof Ionicons.glyphMap;
}[] = [
    {
        type: 'CCCD_FRONT',
        title: 'Citizen ID — Front',
        description: 'View or upload a clear image of the front side.',
        icon: 'id-card-outline',
    },
    {
        type: 'CCCD_BACK',
        title: 'Citizen ID — Back',
        description: 'View or upload a clear image of the back side.',
        icon: 'id-card-outline',
    },
    {
        type: 'TEMPORARY_RESIDENCE',
        title: 'Temporary Residence',
        description: 'Upload your temporary residence confirmation.',
        icon: 'home-outline',
    },
];

export default function StudentDocumentsScreen() {
    const { session } = useAuth();
    const [preview, setPreview] = useState<StudentDocument | null>(null);
    const queryClient = useQueryClient();
    const documents = useQuery({
        queryKey: accountKeys.studentDocuments(session?.userId),
        queryFn: getStudentDocuments,
        enabled: Boolean(session?.userId),
    });
    const refetch = documents.refetch;
    useFocusEffect(
        useCallback(() => {
            if (session?.userId) void refetch();
        }, [session?.userId, refetch])
    );
    const upload = useMutation({
        mutationFn: ({
            type,
            file,
        }: {
            type: StudentDocumentType;
            file: DocumentPicker.DocumentPickerAsset;
        }) => uploadStudentDocument(type, file),
        onSuccess: (document) => {
            queryClient.setQueryData<StudentDocument[]>(
                accountKeys.studentDocuments(session?.userId),
                (current = []) => [
                    ...current.filter(
                        (item) => item.documentType !== document.documentType
                    ),
                    document,
                ]
            );
            toast.success('Document submitted for review');
            setPreview(null);
            void queryClient.invalidateQueries({
                queryKey: accountKeys.documentsRoot,
            });
        },
        onError: () => toast.error('Could not upload document'),
    });

    const handleUpload = async (type: StudentDocumentType) => {
        if (upload.isPending) return;
        try {
            const result = await DocumentPicker.getDocumentAsync({
                copyToCacheDirectory: true,
                multiple: false,
                type: studentDocumentMimeTypes,
            });
            if (result.canceled) return;
            const error = studentDocumentUploadError(result.assets[0]);
            if (error) {
                toast.error(error);
                return;
            }
            upload.mutate({ type, file: result.assets[0] });
        } catch {
            toast.error('Could not select a document. Please try again.');
        }
    };

    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <StudentRequestHeader
                        title="Personal documents"
                        subtitle="Upload and manage required identity documents"
                        color="#2563EB"
                    />
                </HeaderChrome>
                <HeaderScrollView
                    className="flex-1"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: 32 }}
                    refreshControl={
                        <RefreshControl
                            refreshing={documents.isRefetching}
                            onRefresh={() => void documents.refetch()}
                            tintColor="#2563EB"
                            colors={['#2563EB']}
                        />
                    }
                >
                    <View className="px-4 pt-5">
                        <View className="bg-blue-50 rounded-3xl p-4 flex-row items-start">
                            <Ionicons
                                name="shield-checkmark-outline"
                                size={22}
                                color="#2563EB"
                            />
                            <View className="ml-3 flex-1">
                                <Text className="text-blue-900 text-sm font-bold">
                                    Secure document upload
                                </Text>
                                <Text className="text-blue-700 text-xs font-medium leading-5 mt-1">
                                    View your submitted images below. Upload
                                    PNG, JPEG, GIF or WebP images up to 5 MB.
                                    New files are submitted as pending until
                                    dormitory staff review them.
                                </Text>
                            </View>
                        </View>

                        {documents.isLoading ? (
                            <ActivityIndicator
                                color="#2563EB"
                                className="mt-8"
                            />
                        ) : null}
                        {documents.isError ? (
                            <View className="bg-red-50 border border-red-100 rounded-2xl p-4 mt-4">
                                <Text className="text-red-700 text-sm font-semibold">
                                    Could not load your documents. Pull down to
                                    try again.
                                </Text>
                            </View>
                        ) : null}
                        {documentDefinitions.map((definition) => (
                            <DocumentUploadCard
                                key={definition.type}
                                definition={definition}
                                document={documents.data?.find(
                                    (item) =>
                                        item.documentType === definition.type
                                )}
                                busy={upload.isPending}
                                onUpload={() => handleUpload(definition.type)}
                                onView={() => {
                                    const document = documents.data?.find(
                                        (item) =>
                                            item.documentType ===
                                            definition.type
                                    );
                                    if (document) setPreview(document);
                                }}
                            />
                        ))}
                    </View>
                </HeaderScrollView>
                <ResidentDocumentPreview
                    document={preview}
                    onClose={() => setPreview(null)}
                    personal
                />
            </View>
        </ScrollHeaderScope>
    );
}

function DocumentUploadCard({
    definition,
    document,
    busy,
    onUpload,
    onView,
}: {
    definition: (typeof documentDefinitions)[number];
    document?: StudentDocument;
    busy: boolean;
    onUpload: () => void;
    onView: () => void;
}) {
    const status = document?.status || 'MISSING';
    const rejected = status === 'REJECTED';
    const approved = status === 'APPROVED';
    const fileName = document?.fileUrl.split(/[?#]/)[0].split('/').pop();

    return (
        <View
            className="mt-dormly-16 gap-dormly-12 rounded-dormly-card border border-dormly-border-decorative bg-white p-dormly-12"
            style={{ boxShadow: '0px 5px 16px rgba(29, 78, 216, 0.12)' }}
        >
            <View className="flex-row items-start gap-dormly-8">
                <View className="h-[36px] w-[36px] shrink-0 items-center justify-center rounded-dormly-control bg-dormly-action-secondary">
                    <Ionicons
                        name={definition.icon}
                        size={22}
                        color={colors.action.primary}
                        accessible={false}
                    />
                </View>
                <View className="min-w-0 flex-1 gap-dormly-4 border-l border-dormly-border-decorative pl-dormly-8">
                    <View className="flex-row flex-wrap items-start justify-between gap-dormly-4">
                        <Text accessibilityRole="header" className="grow shrink text-[16px] leading-[22px] font-bold text-dormly-text-primary">
                            {definition.title}
                        </Text>
                        <DomainStatusBadge domain="document" value={status} />
                    </View>
                    <Text className="text-[12px] leading-[16px] font-medium text-dormly-text-secondary">
                        {definition.description}
                    </Text>
                </View>
            </View>

            {document ? (
                <View className="flex-row items-center gap-dormly-8 rounded-dormly-control bg-dormly-status-info p-dormly-12">
                    <Ionicons
                        name="document-attach-outline"
                        size={19}
                        color={colors.text.secondary}
                        accessible={false}
                    />
                    <Text
                        className="min-w-0 flex-1 border-l border-dormly-action-secondary pl-dormly-8 text-[12px] leading-[16px] font-semibold text-dormly-text-primary"
                    >
                        {fileName || 'Uploaded file'}
                    </Text>
                    <Ionicons
                        name={
                            approved
                                ? 'checkmark-circle'
                                : rejected ? 'close-circle-outline' : 'time-outline'
                        }
                        size={18}
                        color={
                            approved ? colors.status.onSuccess : rejected
                                ? colors.status.onDanger : colors.status.onWarning
                        }
                        accessible={false}
                    />
                </View>
            ) : null}

            {rejected && document?.rejectReason ? (
                <View className="bg-red-50 rounded-2xl p-3 flex-row items-start">
                    <Ionicons
                        name="information-circle-outline"
                        size={18}
                        color="#DC2626"
                    />
                    <Text className="text-red-700 text-xs font-medium leading-5 ml-2 flex-1">
                        {document.rejectReason}
                    </Text>
                </View>
            ) : null}

            {document ? (
                <View className="flex-row items-center gap-dormly-8">
                    <View className="h-[28px] w-[28px] shrink-0 items-center justify-center rounded-[8px] bg-dormly-status-info">
                        <Ionicons name="time-outline" size={18} color={colors.action.primary} accessible={false} />
                    </View>
                    <Text className="min-w-0 flex-1 text-[12px] leading-[16px] text-dormly-text-secondary">
                        Last updated:{' '}
                        <Text className="font-semibold text-dormly-text-primary">
                            {serviceTime(document.updatedAt || document.createdAt)}
                        </Text>
                    </Text>
                </View>
            ) : null}
            <View className="gap-dormly-4 border-t border-dormly-border-decorative pt-dormly-8">
                {document ? (
                    <LabeledButton
                        colorStyle="outline"
                        colorFamily="blue"
                        size="standard"
                        accessibilityRole="button"
                        accessibilityLabel="View submitted document"
                        onPress={onView}
                        className="items-center"
                    >
                        {({ label: renderLabel }) => (
                            <>{renderLabel({ children: <>View submitted document</> })}</>
                        )}
                    </LabeledButton>
                ) : null}

                <LabeledButton
                    size="standard"
                    colorStyle="primary"
                    colorFamily="blue"
                    disabled={busy}
                    onPress={onUpload}
                    className="items-center flex-row justify-center gap-dormly-8"
                >
                    {({ label, icon }) => (
                        <>
                            {icon((color) => busy
                                ? <ActivityIndicator color={color} size="small" />
                                : <Ionicons name="cloud-upload-outline" size={18} color={color} />
                            )}
                            {label({
                                children: busy
                                    ? 'Uploading...'
                                    : document ? 'Replace document' : 'Upload document',
                            })}
                        </>
                    )}
                </LabeledButton>
            </View>
        </View>
    );
}
