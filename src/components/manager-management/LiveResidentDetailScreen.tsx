import { useAuth } from '@/auth/AuthContext';
import HeaderChrome from '@/components/HeaderChrome';
import { ScrollHeaderScope } from '@/components/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/HeaderScrollView';
import { ManagerHeader } from '@/components/manager-dashboard';
import type { ResidentDocument } from '@/types/managerResident';
import { getResidentProfileData } from '@/api/residentProfileApi';
import { useRoomManagement } from '@/hooks/useRoomManagement';
import { isResidentRole } from '@/utils/room-management';
import ActionButton from '@/components/ActionButton';
import { DormlyColors as colors } from '@/constants/theme';
import {
    ResidentSummary,
    residentDetailType,
} from './ResidentDetailPresentation';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, Text, View } from 'react-native';
import ResidentAssignments from './ResidentAssignments';
import ResidentContactEditor from './ResidentContactEditor';
import ResidentProfileSections from './ResidentProfileSections';
import ResidentDocumentPreview from './ResidentDocumentPreview';
import RoomAssignmentEditor from './RoomAssignmentEditor';
import { accessError } from './managementError';
import { ManagementQueryState } from './ManagementFormControls';

export default function LiveResidentDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const isAdmin = useAuth().hasRole('ADMIN');
    const query = useRoomManagement();
    const profile = useQuery({
        queryKey: ['resident-profile', id],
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
                            tintColor="#2563EB"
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
                                            '/manager-details/room/[code]',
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
