import { accountKeys } from '@/features/account/account.keys';
import { LabeledButton } from '@/components/ui/ActionButton';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';
import DormlyHeader from '@/components/layout/header/DormlyHeader';
import { Image } from 'expo-image';
import { Link, useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useState } from 'react';
import { StatusBar, Text, TouchableOpacity, View } from 'react-native';
import { toast } from 'sonner-native';

import {
    getStudentAcademicProfile,
    getStudentDocuments,
    getStudentUserProfile,
    updateStudentUserProfile,
} from '@/features/account/student-profile.api';
import { useAuth } from '@/providers/AuthProvider';
import { birthDateInput, emailRequiresSignIn } from '@/features/account/student-contact.utils';
import ActionRow from '@/components/data-display/ActionRow';
import InfoRow from '@/components/data-display/InfoRow';
import SectionCard from '@/components/ui/SectionCard';
import StatusBadge from '@/components/data-display/StatusBadge';
import {
    StudentProfileEditModal,
    StudentProfileForm,
} from '@/features/account/components';
import { useStudentRoomOverview } from '@/features/room-assignments/hooks/useStudentRoomOverview';
import type {
    StudentDocument,
    StudentDocumentType,
} from '@/features/account/student-profile.types';
import AntDesign from '@expo/vector-icons/AntDesign';
import Entypo from '@expo/vector-icons/Entypo';
import Feather from '@expo/vector-icons/Feather';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import SimpleLineIcons from '@expo/vector-icons/SimpleLineIcons';

export default function ProfileScreen() {
    const router = useRouter();
    const { session, signOut } = useAuth();
    const queryClient = useQueryClient();
    const userProfile = useQuery({
        queryKey: accountKeys.studentUserProfile(session?.userId),
        queryFn: () => getStudentUserProfile(session!.userId),
        enabled: Boolean(session?.userId),
    });
    const academicProfile = useQuery({
        queryKey: accountKeys.studentAcademicProfile(session?.userId),
        queryFn: getStudentAcademicProfile,
        enabled: Boolean(session?.userId),
    });
    const documents = useQuery({
        queryKey: accountKeys.studentDocuments(session?.userId),
        queryFn: getStudentDocuments,
        enabled: Boolean(session?.userId),
    });
    const roomOverview = useStudentRoomOverview();
    const profileData: StudentProfileForm = {
        fullName: userProfile.data?.fullName || session?.fullName || '',
        studentId: academicProfile.data?.studentCode || '',
        email: userProfile.data?.email || session?.email || '',
        phone: userProfile.data?.phoneNumber || '',
        dob: formatDateOfBirth(userProfile.data?.dateOfBirth),
        major: academicProfile.data?.major || '',
    };
    const [isEditModalVisible, setEditModalVisible] = useState(false);
    const [editForm, setEditForm] = useState(profileData);

    const updateProfile = useMutation({
        mutationFn: () =>
            updateStudentUserProfile(session!.userId, {
                email: editForm.email.trim(),
                fullName: profileData.fullName,
                phoneNumber: editForm.phone.trim() || null,
                dateOfBirth: birthDateInput(editForm.dob),
            }),
        onSuccess: async (updatedUser) => {
            if (emailRequiresSignIn(session!.email, updatedUser.email)) {
                setEditModalVisible(false);
                toast.success('Email updated', {
                    description:
                        'Please sign in again using your new email address.',
                });
                await signOut();
                return;
            }
            setEditModalVisible(false);
            queryClient.setQueryData(
                accountKeys.studentUserProfile(session?.userId),
                updatedUser
            );
            toast.success('Profile information updated');
        },
        onError: (error) =>
            toast.error('Could not update profile information', {
                description:
                    error instanceof Error
                        ? error.message
                        : 'Please try again.',
            }),
    });

    const handleOpenEdit = () => {
        setEditForm(profileData);
        setEditModalVisible(true);
    };

    return (
        <ScrollHeaderScope>
            <>
                <StatusBar barStyle="light-content" />
                <HeaderChrome>
                    <DormlyHeader
                        title="Profile"
                        subtitle="Manage your information"
                        canvasColor="#FFFFFF"
                    />
                </HeaderChrome>
                <HeaderScrollView className="bg-white flex-1 relative">
                    <View className="mx-4 p-4 bg-white mt-2 border-gray-900 flex-row items-center rounded-2xl shadow-dormly-card">
                        <View className="w-28 h-28 rounded-full items-center justify-center relative">
                            <Image
                                source={require('@/assets/icons/user-icon.png')}
                                style={{ width: '80%', height: '80%' }}
                                contentFit="cover"
                            />
                            <View className="justify-center items-center border-white border-2 bg-slate-400 absolute bottom-3 right-2 w-8 h-8 rounded-full">
                                <FontAwesome
                                    name="camera"
                                    size={14}
                                    color="white"
                                />
                            </View>
                        </View>
                        <View className="flex-1 flex-col gap-2 ml-2">
                            <Text className="font-bold text-xl">
                                {profileData.fullName || 'Loading profile...'}
                            </Text>
                            <Text className="font-medium text-sm text-gray-500">
                                Student ID: {profileData.studentId || '-'}
                            </Text>
                            <Text className="font-medium text-sm text-gray-500">
                                {profileData.major || '-'}
                            </Text>
                        </View>
                        <LabeledButton
                            colorStyle="outline"
                            colorFamily="blue"
                            size="compact"
                            className="flex-row items-center justify-center gap-2"
                            onPress={handleOpenEdit}
                            disabled={userProfile.isLoading}
                        >
                            {({ label: renderLabel, icon: renderIcon }) => (
                                <>
                                    {renderIcon((color) => (
                                        <FontAwesome6 name="pencil" size={16} color={color} />
                                    ))}
                                    {renderLabel({ children: <>Edit</> })}
                                </>
                            )}
                        </LabeledButton>
                    </View>

                    <SectionCard className="mt-4 mx-4 flex-col">
                        <Text className="font-bold">Personal Information</Text>
                        <View className="px-2">
                            <InfoRow
                                label="Full name"
                                value={profileData.fullName || '-'}
                            >
                                <FontAwesome5
                                    name="user"
                                    size={20}
                                    color="black"
                                />
                            </InfoRow>
                            <InfoRow
                                label="Student ID"
                                value={profileData.studentId || '-'}
                            >
                                <AntDesign
                                    name="idcard"
                                    size={20}
                                    color="black"
                                />
                            </InfoRow>
                            <InfoRow
                                label="Faculty"
                                value={profileData.major || '-'}
                            >
                                <Entypo
                                    name="graduation-cap"
                                    size={22}
                                    color="black"
                                />
                            </InfoRow>
                            <InfoRow
                                label="Phone number"
                                value={profileData.phone || '-'}
                            >
                                <Feather name="phone" size={20} color="black" />
                            </InfoRow>
                            <InfoRow
                                label="Email"
                                value={profileData.email || '-'}
                                isLast
                            >
                                <MaterialCommunityIcons
                                    name="email-outline"
                                    size={20}
                                    color="black"
                                />
                            </InfoRow>
                        </View>
                    </SectionCard>

                    <SectionCard className="mt-4 mx-4 flex-col">
                        <Text className="font-bold">Current Room</Text>
                        <View className="flex-row mt-2 items-center">
                            <View className="w-16 h-16 rounded-full bg-blue-200 items-center justify-center">
                                <Image
                                    source={require('@/assets/icons/door-icon.png')}
                                    style={{ width: '70%', height: '70%' }}
                                    contentFit="cover"
                                />
                            </View>
                            <View className="flex-col ml-4 flex-1">
                                <Text className="font-bold text-xl">
                                    {roomOverview.data?.roomName ||
                                        (roomOverview.isLoading
                                            ? 'Loading room...'
                                            : roomOverview.isError
                                              ? 'Room unavailable'
                                              : 'No room assigned')}
                                </Text>
                                <Text className="font-medium text-gray-400">
                                    Floor {roomOverview.data?.floor || '-'} ·
                                    Block {roomOverview.data?.block || '-'}
                                </Text>
                            </View>
                            <Link href="/student/room" asChild>
                                <TouchableOpacity className="p-2 rounded-xl border-blue-500 border">
                                    <Text className="text-blue-500 font-medium text-sm">
                                        View Detail
                                    </Text>
                                </TouchableOpacity>
                            </Link>
                        </View>
                    </SectionCard>

                    <SectionCard className="mt-4 mx-4 flex-col">
                        <Text className="font-bold">Personal Documents</Text>
                        <View className="px-2">
                            <DocumentRow
                                label="Citizen ID — Front"
                                type="CCCD_FRONT"
                                icon={
                                    <FontAwesome
                                        name="id-card-o"
                                        size={18}
                                        color="black"
                                    />
                                }
                                documents={documents.data}
                                router={router}
                            />
                            <DocumentRow
                                label="Citizen ID — Back"
                                type="CCCD_BACK"
                                icon={
                                    <FontAwesome
                                        name="id-card-o"
                                        size={18}
                                        color="black"
                                    />
                                }
                                documents={documents.data}
                                router={router}
                            />
                            <DocumentRow
                                label="Temporary Residence"
                                type="TEMPORARY_RESIDENCE"
                                icon={
                                    <MaterialCommunityIcons
                                        name="home-city-outline"
                                        size={18}
                                        color="black"
                                    />
                                }
                                documents={documents.data}
                                router={router}
                                isLast
                            />
                        </View>
                    </SectionCard>

                    <SectionCard className="mt-4 mx-4 flex-col">
                        <Text className="font-bold">Account Settings</Text>
                        <View className="px-2">
                            <ActionRow
                                label="My tickets"
                                onPress={() =>
                                    router.push(
                                        '/student/requests/tickets'
                                    )
                                }
                            >
                                <MaterialCommunityIcons
                                    name="ticket-outline"
                                    size={20}
                                    color="#2563EB"
                                    style={{ marginRight: 10 }}
                                />
                            </ActionRow>
                            <ActionRow
                                label="My transfers"
                                onPress={() =>
                                    router.push(
                                        '/student/requests/transfers'
                                    )
                                }
                            >
                                <MaterialCommunityIcons
                                    name="swap-horizontal"
                                    size={20}
                                    color="#2563EB"
                                />
                            </ActionRow>
                            <ActionRow
                                label="Stay & contract"
                                onPress={() =>
                                    router.push(
                                        '/student/requests/contract'
                                    )
                                }
                            >
                                <MaterialCommunityIcons
                                    name="file-document-outline"
                                    size={20}
                                    color="#2563EB"
                                />
                            </ActionRow>
                            <ActionRow
                                label="My invoices"
                                onPress={() =>
                                    router.push('/student/services/invoices')
                                }
                            >
                                <MaterialCommunityIcons
                                    name="receipt"
                                    size={20}
                                    color="#2563EB"
                                />
                            </ActionRow>
                            <ActionRow
                                label="Noticeboard"
                                onPress={() =>
                                    router.push(
                                        '/student/services/announcements'
                                    )
                                }
                            >
                                <MaterialCommunityIcons
                                    name="bullhorn-outline"
                                    size={20}
                                    color="#2563EB"
                                />
                            </ActionRow>
                            <ActionRow
                                label="Student profile & preferences"
                                onPress={() =>
                                    router.push(
                                        '/student/account/academic'
                                    )
                                }
                            >
                                <MaterialCommunityIcons
                                    name="account-edit-outline"
                                    size={20}
                                    color="#2563EB"
                                />
                            </ActionRow>
                            <ActionRow
                                label="Change Password"
                                onPress={() =>
                                    router.push(
                                        '/student/account/change-password'
                                    )
                                }
                            >
                                <SimpleLineIcons
                                    name="lock"
                                    size={20}
                                    color="black"
                                    style={{ marginRight: 10 }}
                                />
                            </ActionRow>
                            <LabeledButton
                                size="standard"
                                colorStyle="saturated"
                                colorFamily="red"
                                className="flex-row items-center"
                                onPress={() => void signOut()}
                            >
                                {({ label: renderLabel, icon: renderIcon }) => (
                                    <>
                                        <View className="w-8 items-start justify-center">
                                            {renderIcon((color) => (
                                                <MaterialCommunityIcons
                                                    name="logout"
                                                    size={20}
                                                    color={color}
                                                />
                                            ))}
                                        </View>
                                        {renderLabel({
                                            className: 'flex-1',
                                            children: <>Log out</>,
                                        })}
                                        {renderIcon((color) => (
                                            <Entypo
                                                name="chevron-right"
                                                size={20}
                                                color={color}
                                            />
                                        ))}
                                    </>
                                )}
                            </LabeledButton>
                        </View>
                    </SectionCard>
                    <StudentProfileEditModal
                        visible={isEditModalVisible}
                        form={isEditModalVisible ? editForm : profileData}
                        onChange={setEditForm}
                        onClose={() => setEditModalVisible(false)}
                        onSave={() => updateProfile.mutate()}
                        pending={updateProfile.isPending}
                    />
                </HeaderScrollView>
            </>
        </ScrollHeaderScope>
    );
}

function DocumentRow({
    label,
    type,
    icon,
    documents,
    router,
    isLast = false,
}: {
    label: string;
    type: StudentDocumentType;
    icon: React.ReactNode;
    documents?: StudentDocument[];
    router: ReturnType<typeof useRouter>;
    isLast?: boolean;
}) {
    const document = documents?.find((item) => item.documentType === type);
    return (
        <ActionRow
            label={label}
            onPress={() => router.push('/student/account/documents')}
            rightElement={<DocumentStatusBadge document={document} />}
            isLast={isLast}
        >
            {icon}
        </ActionRow>
    );
}

function DocumentStatusBadge({ document }: { document?: StudentDocument }) {
    if (!document) return <StatusBadge text="Missing" type="warning" />;
    if (document.status === 'APPROVED')
        return <StatusBadge text="Approved" type="success" />;
    if (document.status === 'REJECTED')
        return <StatusBadge text="Rejected" type="danger" />;
    return <StatusBadge text="Pending" type="warning" />;
}

function formatDateOfBirth(value?: string | null) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return [
        String(date.getDate()).padStart(2, '0'),
        String(date.getMonth() + 1).padStart(2, '0'),
        date.getFullYear(),
    ].join('/');
}
