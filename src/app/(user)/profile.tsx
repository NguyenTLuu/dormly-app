import { ButtonLabel, LabeledButton } from '@/components/ActionButton';
import HeaderChrome from '@/components/HeaderChrome';
import { ScrollHeaderScope } from '@/components/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/HeaderScrollView';
import DormlyHeader from '@/components/DormlyHeader';
import { Image } from 'expo-image';
import { Link, useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useState } from 'react';
import { StatusBar, Text, TouchableOpacity, View } from 'react-native';
import { toast } from 'sonner-native';

import {
    getStudentAcademicProfile,
    getStudentDocuments,
    getStudentUserProfile,
    updateStudentUserProfile,
} from '@/api/studentProfileApi';
import { useAuth } from '@/auth/AuthContext';
import { birthDateInput, emailRequiresSignIn } from '@/utils/student-contact';
import ActionRow from '@/components/ActionRow';
import InfoRow from '@/components/InfoRow';
import SectionCard from '@/components/SectionCard';
import StatusBadge from '@/components/StatusBadge';
import {
    StudentProfileEditModal,
    StudentProfileForm,
} from '@/components/student-profile';
import { useStudentRoomOverview } from '@/hooks/useStudentRoomOverview';
import type {
    StudentDocument,
    StudentDocumentType,
} from '@/types/studentProfile';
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
        queryKey: ['student-user-profile', session?.userId],
        queryFn: () => getStudentUserProfile(session!.userId),
        enabled: Boolean(session?.userId),
    });
    const academicProfile = useQuery({
        queryKey: ['student-academic-profile', session?.userId],
        queryFn: getStudentAcademicProfile,
        enabled: Boolean(session?.userId),
    });
    const documents = useQuery({
        queryKey: ['student-documents', session?.userId],
        queryFn: getStudentDocuments,
        enabled: Boolean(session?.userId),
    });
    const roomOverview = useStudentRoomOverview();
    const [profileData, setProfileData] = useState<StudentProfileForm>({
        fullName: session?.fullName || '',
        studentId: '',
        email: session?.email || '',
        phone: '',
        dob: '',
        major: '',
    });
    const [isEditModalVisible, setEditModalVisible] = useState(false);
    const [editForm, setEditForm] = useState(profileData);

    useEffect(() => {
        const nextProfile: StudentProfileForm = {
            fullName: userProfile.data?.fullName || session?.fullName || '',
            studentId: academicProfile.data?.studentCode || '',
            email: userProfile.data?.email || session?.email || '',
            phone: userProfile.data?.phoneNumber || '',
            dob: formatDateOfBirth(userProfile.data?.dateOfBirth),
            major: academicProfile.data?.major || '',
        };
        setProfileData(nextProfile);
        if (!isEditModalVisible) setEditForm(nextProfile);
    }, [
        academicProfile.data,
        isEditModalVisible,
        session?.email,
        session?.fullName,
        userProfile.data,
    ]);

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
            const nextProfile = {
                ...profileData,
                fullName: updatedUser.fullName || profileData.fullName,
                email: updatedUser.email,
                phone: updatedUser.phoneNumber || '',
                dob: formatDateOfBirth(updatedUser.dateOfBirth),
            };
            setProfileData(nextProfile);
            setEditForm(nextProfile);
            setEditModalVisible(false);
            queryClient.setQueryData(
                ['student-user-profile', session?.userId],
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
                <StatusBar
                    translucent
                    backgroundColor="transparent"
                    barStyle="light-content"
                />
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
                            size="compact"
                            className="flex-row items-center justify-center gap-2 border-blue-500"
                            onPress={handleOpenEdit}
                            disabled={userProfile.isLoading}
                        >
                            <FontAwesome6
                                name="pencil"
                                size={16}
                                color="#3b82f6"
                            />
                            <ButtonLabel className="text-blue-500">
                                Edit
                            </ButtonLabel>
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
                            <Link href="/room" asChild>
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
                                        '/student-request-details/tickets'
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
                                        '/student-request-details/transfers'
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
                                        '/student-request-details/contract'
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
                                    router.push('/student-services/invoices')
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
                                        '/student-services/announcements'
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
                                        '/student-profile-details/academic'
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
                                        '/student-profile-details/change-password'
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
                                activeOpacity={0.7}
                                className="flex-row items-center"
                                onPress={() => void signOut()}
                            >
                                <View className="w-8 items-start justify-center">
                                    <MaterialCommunityIcons
                                        name="logout"
                                        size={20}
                                        color="red"
                                    />
                                </View>
                                <ButtonLabel className="flex-1 text-red-500">
                                    Log out
                                </ButtonLabel>
                                <Entypo
                                    name="chevron-right"
                                    size={20}
                                    color="#EF4444"
                                />
                            </LabeledButton>
                        </View>
                    </SectionCard>
                    <StudentProfileEditModal
                        visible={isEditModalVisible}
                        form={editForm}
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
            onPress={() => router.push('/student-profile-details/documents')}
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
