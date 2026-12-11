import { residentKeys } from '@/features/residents/residents.keys';
import { queryScope } from '@/providers/queryScope';
import { useAuth } from '@/providers/AuthProvider';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';
import { ManagerHeader } from '@/components/manager-dashboard';
import type { ResidentDocument } from '@/features/residents/manager-resident.types';
import { getResidentProfileData } from '@/features/residents/resident-profile.api';
import { useRoomManagement } from '@/features/rooms/hooks/useRoomManagement';
import { isResidentRole } from '@/features/rooms/room-management.utils';
import ActionButton from '@/components/ui/ActionButton';
import { DormlyColors as colors } from '@/theme/theme';
import {
    ResidentSummary,
    residentDetailType,
} from '@/features/residents/components/ResidentDetailContent';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, Text, View } from 'react-native';
import ResidentAssignments from '@/features/room-assignments/components/ResidentAssignments';
import ResidentContactEditor from '@/features/residents/components/ResidentContactEditor';
import ResidentProfileSections from '@/features/residents/components/ResidentProfileSections';
import ResidentDocumentPreview from '@/features/residents/components/ResidentDocumentPreview';
import RoomAssignmentEditor from '@/features/room-assignments/components/RoomAssignmentEditor';
import { accessError } from '@/features/rooms/components/managementError';
import { ManagementQueryState } from '@/components/manager-management/ManagementFormControls';

export default function LiveResidentDetailScreen() {
    const scope = queryScope(useAuth().session);
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const isAdmin = useAuth().hasRole('ADMIN');
    const query = useRoomManagement();
    const profile = useQuery({
        queryKey: residentKeys.profile(id, scope),
        queryFn: () => getResidentProfileData(id),
        enabled: Boolean(id),
    });
    const data = query.data;
    const user = data?.users.find(
        (item) => item.id === id && isResidentRole(item.roles)
    );
    const [assigning, setAssigning] = useState(false);
    const [editing, setEditing] = useState(false);
    const [previewDocument, setPreviewDocument] =
        useState<ResidentDocument | null>(null);
    const refresh = () => {
        void query.refetch();
        void profile.refetch();
    };
    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <ManagerHeader
                        title="Resident Detail"
                        subtitle="Resident information, documents and room history"
                        onBack={() => router.back()}
                    />
                </HeaderChrome>
                <HeaderScrollView
                    className="mt-2 px-4"
                    contentContainerStyle={{ paddingBottom: 36, gap: 14 }}
                    refreshControl={
                        <RefreshControl
                            refreshing={
                                query.isRefetching || profile.isRefetching
                            }
                            onRefresh={refresh}
                            tintColor={colors.loading.indicator}
                        />
                    }
                >
                    <ManagementQueryState
                        loading={query.isLoading}
                        error={query.isError}
                        errorMessage={accessError(query.error)}
                        retry={() => void query.refetch()}
                    />
                    {!query.isLoading && !query.isError && !user ? (
                        <Text className="bg-white rounded-2xl p-5 text-slate-500">
                            Resident not found.
                        </Text>
                    ) : null}
                    {data && user ? (
                        <>
                            <ResidentSummary
                                user={user}
                                data={data}
                                onEdit={
                                    isAdmin ? () => setEditing(true) : undefined
                                }
                                onAssign={() => setAssigning(true)}
                                onRoom={(roomId) =>
                                    router.push({
                                        pathname:
                                            '/operations/details/room/[code]',
                                        params: { code: roomId },
                                    })
                                }
                            />
                            {profile.isLoading ? (
                                <Text
                                    style={[
                                        residentDetailType.body,
                                        {
                                            padding: 12,
                                            borderRadius: 16,
                                            backgroundColor:
                                                colors.surface.default,
                                            color: colors.text.muted,
                                        },
                                    ]}
                                >
                                    Loading academic profile and documents...
                                </Text>
                            ) : null}
                            {profile.isError ? (
                                <ActionButton
                                    size="standard"
                                    borderless
                                    label="Could not load academic profile or documents. Tap to retry."
                                    variant="ghost"
                                    onPress={() => void profile.refetch()}
                                    textStyle={[
                                        residentDetailType.body,
                                        { color: colors.action.destructive },
                                    ]}
                                    style={{
                                        backgroundColor: colors.status.danger,
                                    }}
                                />
                            ) : null}
                            {profile.data ? (
                                <ResidentProfileSections
                                    profile={profile.data}
                                    onViewDocument={setPreviewDocument}
                                />
                            ) : null}
                            <Text
                                accessibilityRole="header"
                                style={[
                                    residentDetailType.heading,
                                    { color: colors.text.primary },
                                ]}
                            >
                                Room assignment history
                            </Text>
                            <ResidentAssignments
                                presentation="compact"
                                groupedCards
                                historyCards
                                readOnlyCards
                                data={data}
                                assignments={data.assignments.filter(
                                    (item) => item.userId === id
                                )}
                            />
                        </>
                    ) : null}
                </HeaderScrollView>
                {data && user && assigning ? (
                    <RoomAssignmentEditor
                        data={data}
                        initialUserId={user.id}
                        residentDetail
                        onClose={() => setAssigning(false)}
                    />
                ) : null}
                {isAdmin && user && editing ? (
                    <ResidentContactEditor
                        user={user}
                        onClose={() => setEditing(false)}
                    />
                ) : null}
                <ResidentDocumentPreview
                    document={previewDocument}
                    onClose={() => setPreviewDocument(null)}
                />
            </View>
        </ScrollHeaderScope>
    );
}
