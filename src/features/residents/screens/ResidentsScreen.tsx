import { DormlyColors, DormlyLayout, DormlySpacing } from '@/theme/theme';
import { notificationKeys } from '@/features/notifications/notifications.keys';
import { residentKeys } from '@/features/residents/residents.keys';
import { roomKeys } from '@/features/rooms/rooms.keys';
import { userKeys } from '@/features/users/users.keys';
import AccountStatusConfirmation from '@/features/users/components/AccountStatusConfirmation';
import { queryScope } from '@/providers/queryScope';
import HeaderActionButton from '@/components/layout/header/HeaderActionButton';
import SearchField from '@/components/OperationalSearchField';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { HeaderLayout } from '@/components/layout/header/HeaderMotion';
import ScrollHeaderControls from '@/components/layout/header/ScrollHeaderControls';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';
import { ManagementFilterPanel } from '@/components/manager-management/ManagementListControls';
import { useAuth } from '@/providers/AuthProvider';
import { accessError } from '@/features/rooms/components/managementError';
import ResidentAccountEditor from '@/features/residents/components/ResidentAccountEditor';
import { canManageResidentAccount } from '@/features/residents/resident-account-form.utils';
import {
    getResidentDocuments,
    getAccountUsers,
    getResidentUsers,
    toggleResidentAccount,
    updateResidentDocumentStatus,
} from '@/features/residents/manager-resident.api';
import { ManagerHeader } from '@/components/manager-dashboard';
import ResidentDocumentPreview from '@/features/residents/components/ResidentDocumentPreview';
import type {
    ResidentDocumentItem,
    ResidentDocumentStatus,
    ResidentUser,
} from '@/features/residents/manager-resident.types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { toast } from 'sonner-native';
import { AccountCard, DocumentCard } from '@/features/residents/components/ResidentDirectoryCards';
import { RejectDocumentModal } from '@/features/residents/components/ResidentDocumentRejection';
import { normalizeRole, formatLabel } from '@/features/residents/resident-directory.utils';
import { type ResidentTab, ResidentTabs, SectionTitle, Loading, LoadError, EmptyState } from '@/features/residents/components/ResidentDirectoryControls';

type AccountStatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

type DocumentStatusFilter = 'ALL' | ResidentDocumentStatus;

const documentStatuses: DocumentStatusFilter[] = [
    'ALL',
    'PENDING',
    'APPROVED',
    'REJECTED',
];

export default function ResidentScreen() {
    const router = useRouter();
    const { hasRole, session } = useAuth();
    const scope = queryScope(session);
    const isAdmin = hasRole('ADMIN');
    const [accountEditor, setAccountEditor] = useState<{
        user?: ResidentUser;
    } | null>(null);
    const [tab, setTab] = useState<ResidentTab>('accounts');
    const [statusTarget, setStatusTarget] = useState<ResidentUser | null>(null);
    const [accountQuery, setAccountQuery] = useState('');
    const [accountStatus, setAccountStatus] =
        useState<AccountStatusFilter>('ALL');
    const [roleFilter, setRoleFilter] = useState('ALL');
    const [documentQuery, setDocumentQuery] = useState('');
    const [documentStatus, setDocumentStatus] =
        useState<DocumentStatusFilter>('PENDING');
    const [documentType, setDocumentType] = useState('ALL');
    const [rejectingDocument, setRejectingDocument] =
        useState<ResidentDocumentItem | null>(null);
    const [previewDocument, setPreviewDocument] =
        useState<ResidentDocumentItem | null>(null);
    const [viewedDocuments, setViewedDocuments] = useState<Set<string>>(
        () => new Set()
    );
    const queryClient = useQueryClient();
    const users = useQuery({
        queryKey: residentKeys.directory(isAdmin, session?.userId),
        queryFn: isAdmin ? getAccountUsers : getResidentUsers,
    });
    const documents = useQuery({
        queryKey: residentKeys.documents(scope),
        queryFn: getResidentDocuments,
    });
    const refresh = () =>
        Promise.all([
            queryClient.invalidateQueries({
                queryKey: residentKeys.directoryRoot,
            }),
            queryClient.invalidateQueries({
                queryKey: residentKeys.documentsRoot,
            }),
            queryClient.invalidateQueries({ queryKey: userKeys.adminRegistryRoot }),
            queryClient.invalidateQueries({ queryKey: roomKeys.managementRoot }),
            queryClient.invalidateQueries({ queryKey: notificationKeys.recipientResidentsRoot }),
            queryClient.invalidateQueries({
                queryKey: userKeys.activationsRoot,
            }),
        ]);
    const toggleAccount = useMutation({
        mutationFn: (id: string) => {
            if (!isAdmin) throw new Error('Administrator access required.');
            return toggleResidentAccount(id);
        },
        onSuccess: (user) => {
            setStatusTarget(null);
            toast.success(
                user.isActive ? 'Account activated' : 'Account deactivated'
            );
            void refresh();
        },
        onError: () => toast.error('Could not update account status'),
    });
    const updateDocument = useMutation({
        mutationFn: updateResidentDocumentStatus,
        onSuccess: (_, input) => {
            setRejectingDocument(null);
            toast.success(
                input.status === 'APPROVED'
                    ? 'Document approved'
                    : 'Document rejected'
            );
            void refresh();
        },
        onError: () => toast.error('Could not update document status'),
    });

    const roles = useMemo(
        () => [
            'ALL',
            ...Array.from(
                new Set(
                    (users.data ?? []).flatMap((user) =>
                        user.roles.map(normalizeRole)
                    )
                )
            ),
        ],
        [users.data]
    );
    const documentTypes = useMemo(
        () => [
            'ALL',
            ...Array.from(
                new Set((documents.data ?? []).map((item) => item.documentType))
            ),
        ],
        [documents.data]
    );
    const accountItems = useMemo(() => {
        const keyword = accountQuery.trim().toLowerCase();
        return (users.data ?? []).filter((user) => {
            const matchesQuery =
                !keyword ||
                [
                    user.fullName,
                    user.email,
                    user.phoneNumber,
                    user.roles.join(' '),
                ]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase()
                    .includes(keyword);
            const matchesStatus =
                accountStatus === 'ALL' ||
                (accountStatus === 'ACTIVE' ? user.isActive : !user.isActive);
            const matchesRole =
                roleFilter === 'ALL' ||
                user.roles.map(normalizeRole).includes(roleFilter);
            return matchesQuery && matchesStatus && matchesRole;
        });
    }, [accountQuery, accountStatus, roleFilter, users.data]);
    const documentItems = useMemo(() => {
        const keyword = documentQuery.trim().toLowerCase();
        return (documents.data ?? []).filter((document) => {
            const matchesQuery =
                !keyword ||
                [
                    document.residentName,
                    document.residentEmail,
                    document.documentType,
                ]
                    .join(' ')
                    .toLowerCase()
                    .includes(keyword);
            return (
                (documentStatus === 'ALL' ||
                    document.status === documentStatus) &&
                (documentType === 'ALL' ||
                    document.documentType === documentType) &&
                matchesQuery
            );
        });
    }, [documentQuery, documentStatus, documentType, documents.data]);
    const activeQuery = tab === 'accounts' ? users : documents;

    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <ManagerHeader
                        title="Residents"
                        subtitle="Manage accounts and verify resident documents"
                        rightAction={
                            canManageResidentAccount(
                                isAdmin,
                                session?.userId
                            ) ? (
                                <HeaderActionButton
                                    label="New"
                                    icon="person-add-outline"
                                    accessibilityLabel="Create account"
                                    onPress={() => {
                                        if (hasRole('ADMIN'))
                                            setAccountEditor({});
                                    }}
                                />
                            ) : undefined
                        }
                    />
                    <HeaderLayout
                        style={{
                            paddingHorizontal: DormlyLayout.screen,
                            paddingTop: DormlySpacing[8],
                            paddingBottom: DormlySpacing[8],
                            backgroundColor: DormlyColors.background.screen,
                        }}
                    >
                        <ResidentTabs value={tab} onChange={setTab} />
                    </HeaderLayout>
                    {tab === 'accounts' ? (
                        <ScrollHeaderControls
                            search={
                                <SearchField
                                    value={accountQuery}
                                    onChangeText={setAccountQuery}
                                    placeholder="Search name, email, phone or role"
                                    accent="#2563EB"
                                />
                            }
                            filters={
                                <ManagementFilterPanel
                                    textStyle={{ fontSize: 13, lineHeight: 18 }}
                                    groups={[
                                        {
                                            id: 'account-status',
                                            label: 'Account status',
                                            icon: 'filter-outline',
                                            value: accountStatus,
                                            options: [
                                                'ALL',
                                                'ACTIVE',
                                                'INACTIVE',
                                            ].map((value) => ({
                                                value,
                                                label: formatLabel(value),
                                            })),
                                            onChange: (value) =>
                                                setAccountStatus(
                                                    value as AccountStatusFilter
                                                ),
                                        },
                                        {
                                            id: 'role',
                                            label: 'Role',
                                            icon: 'people-outline',
                                            value: roleFilter,
                                            options: roles.map((value) => ({
                                                value,
                                                label: formatLabel(value),
                                            })),
                                            onChange: setRoleFilter,
                                        },
                                    ]}
                                />
                            }
                        />
                    ) : (
                        <ScrollHeaderControls
                            search={
                                <SearchField
                                    value={documentQuery}
                                    onChangeText={setDocumentQuery}
                                    placeholder="Search resident or document type"
                                    accent="#7C3AED"
                                />
                            }
                            filters={
                                <ManagementFilterPanel
                                    textStyle={{ fontSize: 13, lineHeight: 18 }}
                                    tone="purple"
                                    groups={[
                                        {
                                            id: 'review-status',
                                            label: 'Review status',
                                            icon: 'filter-outline',
                                            value: documentStatus,
                                            options: documentStatuses.map(
                                                (value) => ({
                                                    value,
                                                    label: formatLabel(value),
                                                })
                                            ),
                                            onChange: (value) =>
                                                setDocumentStatus(
                                                    value as DocumentStatusFilter
                                                ),
                                        },
                                        {
                                            id: 'document-type',
                                            label: 'Document type',
                                            icon: 'document-outline',
                                            value: documentType,
                                            options: documentTypes.map(
                                                (value) => ({
                                                    value,
                                                    label: formatLabel(value),
                                                })
                                            ),
                                            onChange: setDocumentType,
                                        },
                                    ]}
                                />
                            }
                        />
                    )}
                </HeaderChrome>
                <HeaderScrollView
                    stickyHeaderIndices={[0]}
                    keyboardAware
                    className="mt-2 px-4"
                    contentContainerStyle={{ paddingBottom: 32 }}
                    showsVerticalScrollIndicator={false}
                >
                    <View
                        nativeID="resident-refresh-row"
                        style={{ backgroundColor: DormlyColors.background.screen }}
                    >
                        <SectionTitle
                            label={
                                tab === 'accounts'
                                    ? `Accounts (${accountItems.length})`
                                    : `Documents (${documentItems.length})`
                            }
                            onRefresh={() => void refresh()}
                            busy={activeQuery.isFetching}
                            tone={tab === 'documents' ? 'purple' : 'blue'}
                        />
                    </View>
                    {tab === 'accounts' ? (
                        <>
                            {users.isLoading ? <Loading /> : null}
                            {users.isError ? (
                                <LoadError label={accessError(users.error) ?? "Could not load resident accounts."} />
                            ) : null}
                            <View className="gap-3">
                                {accountItems.map((user) => (
                                    <AccountCard
                                        key={user.id}
                                        user={user}
                                        busy={toggleAccount.isPending}
                                        onEditRoles={
                                            canManageResidentAccount(
                                                isAdmin,
                                                session?.userId,
                                                user.id
                                            )
                                                ? () => {
                                                      if (hasRole('ADMIN'))
                                                          setAccountEditor({
                                                              user,
                                                          });
                                                  }
                                                : undefined
                                        }
                                        onToggle={isAdmin ? () => setStatusTarget(user) : undefined}
                                        onOpen={() =>
                                            router.push({
                                                pathname:
                                                    '/operations/details/student/[id]',
                                                params: { id: user.id },
                                            })
                                        }
                                    />
                                ))}
                                {!users.isLoading &&
                                !users.isError &&
                                accountItems.length === 0 ? (
                                    <EmptyState
                                        label="No accounts match these filters."
                                        icon="people-outline"
                                    />
                                ) : null}
                            </View>
                        </>
                    ) : (
                        <>
                            {documents.isLoading ? (
                                <Loading color="#7C3AED" />
                            ) : null}
                            {documents.isError ? (
                                <LoadError label={accessError(documents.error) ?? "Could not load resident documents."} />
                            ) : null}
                            <View className="gap-3">
                                {documentItems.map((document) => (
                                    <DocumentCard
                                        key={document.id}
                                        document={document}
                                        busy={updateDocument.isPending}
                                        reviewed={viewedDocuments.has(
                                            `${document.id}:${document.fileUrl}`
                                        )}
                                        onView={() =>
                                            setPreviewDocument(document)
                                        }
                                        onApprove={() =>
                                            updateDocument.mutate({
                                                id: document.id,
                                                status: 'APPROVED',
                                            })
                                        }
                                        onReject={() =>
                                            setRejectingDocument(document)
                                        }
                                    />
                                ))}
                                {!documents.isLoading &&
                                !documents.isError &&
                                documentItems.length === 0 ? (
                                    <EmptyState
                                        label="No documents match these filters."
                                        icon="document-text-outline"
                                    />
                                ) : null}
                            </View>
                        </>
                    )}
                </HeaderScrollView>
                {isAdmin && statusTarget ? (
                    <AccountStatusConfirmation
                        account={statusTarget}
                        currentStatus={users.data?.find((user) => user.id === statusTarget.id)?.isActive}
                        busy={toggleAccount.isPending}
                        onCancel={() => setStatusTarget(null)}
                        onConfirm={() => {
                            if (isAdmin) toggleAccount.mutate(statusTarget.id);
                        }}
                    />
                ) : null}
                <RejectDocumentModal
                    document={rejectingDocument}
                    busy={updateDocument.isPending}
                    onClose={() => setRejectingDocument(null)}
                    onConfirm={(reason) =>
                        rejectingDocument &&
                        updateDocument.mutate({
                            id: rejectingDocument.id,
                            status: 'REJECTED',
                            rejectReason: reason,
                        })
                    }
                />
                <ResidentDocumentPreview
                    document={previewDocument}
                    onClose={() => setPreviewDocument(null)}
                    onViewed={(item) =>
                        setViewedDocuments((current) =>
                            new Set(current).add(`${item.id}:${item.fileUrl}`)
                        )
                    }
                />
                {isAdmin && accountEditor ? (
                    <ResidentAccountEditor
                        key={accountEditor.user?.id ?? 'new-account'}
                        user={accountEditor.user}
                        onClose={() => setAccountEditor(null)}
                    />
                ) : null}
            </View>
        </ScrollHeaderScope>
    );
}
