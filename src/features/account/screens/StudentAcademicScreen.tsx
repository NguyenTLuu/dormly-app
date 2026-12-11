import { accountKeys } from '@/features/account/account.keys';
import { residentKeys } from '@/features/residents/residents.keys';
import { ButtonLabel, LabeledButton } from '@/components/ui/ActionButton';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';

import {
    getStudentAcademicProfile,
    updateStudentAcademicProfile,
} from '@/features/account/student-profile.api';
import { useAuth } from '@/providers/AuthProvider';
import FeatureInfo from '@/components/feedback/FeatureInfo';
import StudentRequestHeader from '@/components/layout/header/StudentRequestHeader';
import { ServiceState } from '@/features/account/components/ServicePage';
import { preferenceDefinitions } from '@/features/account/student-preference-options';
import type { StudentAcademicProfile } from '@/features/account/student-profile.types';
import {
    studentProfileDraft,
    studentProfileInput,
    type StudentProfileDraft,
} from '@/features/account/student-profile-form.utils';
import { serviceTime } from '@/features/account/student-services.utils';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { toast } from 'sonner-native';

export default function StudentAcademicScreen() {
    const { session } = useAuth();
    const router = useRouter();
    const paddingBottom = 40;
    const query = useQuery({
        queryKey: accountKeys.studentAcademicProfile(session?.userId),
        queryFn: getStudentAcademicProfile,
        enabled: Boolean(session?.userId),
        retry: (count, error) =>
            !(isAxiosError(error) && error.response?.status === 404) &&
            count < 2,
    });
    const refetch = query.refetch;
    useFocusEffect(
        useCallback(() => {
            if (session?.userId) void refetch();
        }, [refetch, session?.userId])
    );
    const missing =
        isAxiosError(query.error) && query.error.response?.status === 404;
    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <StudentRequestHeader
                        title="Student profile"
                        subtitle="Academic details and roommate preferences"
                        color="#2563EB"
                        onBack={() =>
                            router.canGoBack()
                                ? router.back()
                                : router.replace('/student/profile')
                        }
                    />
                </HeaderChrome>
                <HeaderScrollView
                    keyboardAware
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{
                        padding: 16,
                        paddingBottom,
                        gap: 16,
                    }}
                >
                    {query.isLoading ? (
                        <ServiceState
                            loading
                            title="Loading student profile..."
                        />
                    ) : null}
                    {query.isError && !missing ? (
                        <ServiceState
                            title="Could not refresh your profile"
                            message="Your draft is kept below when a profile was already loaded."
                            retry={() => void refetch()}
                        />
                    ) : null}
                    {query.data || missing ? (
                        <AcademicEditor
                            key={session?.userId}
                            profile={query.data ?? null}
                        />
                    ) : null}
                </HeaderScrollView>
            </View>
        </ScrollHeaderScope>
    );
}

function AcademicEditor({
    profile,
}: {
    profile: StudentAcademicProfile | null;
}) {
    const { session } = useAuth();
    const client = useQueryClient();
    const [draft, setDraft] = useState(() => studentProfileDraft(profile));
    const [error, setError] = useState('');
    const [savedTraits, setSavedTraits] = useState(profile?.traits ?? []);
    const [savedAt, setSavedAt] = useState(profile?.updatedAt);
    const mutation = useMutation({
        mutationFn: updateStudentAcademicProfile,
        onSuccess: (saved) => {
            setDraft(studentProfileDraft(saved));
            setError('');
            setSavedTraits(saved.traits ?? []);
            setSavedAt(saved.updatedAt);
            client.setQueryData(
                accountKeys.studentAcademicProfile(session?.userId),
                saved
            );
            void client.invalidateQueries({
                queryKey: accountKeys.academicRoot,
            });
            void client.invalidateQueries({ queryKey: residentKeys.profiles });
            toast.success('Student profile saved');
        },
        onError: (failure) => {
            const message = isAxiosError<{ message?: string }>(failure)
                ? failure.response?.data?.message
                : undefined;
            setError(
                message ||
                    'Could not save your profile. Your changes are kept; please try again.'
            );
            toast.error('Could not save student profile');
        },
    });
    const update = <K extends keyof StudentProfileDraft>(
        key: K,
        value: StudentProfileDraft[K]
    ) => setDraft((current) => ({ ...current, [key]: value }));
    const input = (
        key: keyof StudentProfileDraft,
        label: string,
        placeholder?: string,
        limit?: number,
        numeric = false
    ) => (
        <View className="gap-2" key={key}>
            <Text className="text-slate-700 text-sm font-semibold">
                {label}
            </Text>
            <TextInput
                accessibilityLabel={label}
                value={String(draft[key] ?? '')}
                onChangeText={(value) => update(key, value)}
                editable={!mutation.isPending}
                placeholder={placeholder}
                placeholderTextColor="#64748B"
                maxLength={limit}
                keyboardType={numeric ? 'number-pad' : 'default'}
                autoCapitalize="none"
                className="bg-slate-50 border border-slate-200 px-3 text-slate-800 dormly-input-text dormly-input-frame"
            />
        </View>
    );
    const save = () => {
        if (mutation.isPending) return;
        try {
            const payload = studentProfileInput(draft, profile);
            setError('');
            mutation.mutate(payload);
        } catch (failure) {
            setError(
                failure instanceof Error
                    ? failure.message
                    : 'Check the form fields.'
            );
        }
    };
    return (
        <View className="gap-5">
            <FeatureInfo>
                Keep your student details and living preferences up to date.
                Management can refer to these preferences when arranging
                accommodation. Saving does not change your current room.
            </FeatureInfo>
            <FormSection title="Academic details">
                {input('studentCode', 'Student ID *', 'Your student ID', 50)}
                {input('major', 'Major', 'Your major', 100)}
                {input(
                    'identityNumber',
                    'Citizen ID number',
                    'Your identity number',
                    20
                )}
                {input('startYear', 'Start year', 'YYYY', 4, true)}
                {input('endYear', 'End year', 'YYYY', 4, true)}
            </FormSection>
            <FormSection title="Daily schedule">
                <Text className="text-slate-600 text-sm">
                    Use 24-hour time. Leave blank if unspecified.
                </Text>
                {input('sleepTime', 'Usual bedtime', '23:00', 5)}
                {input('wakeUpTime', 'Usual wake-up time', '07:00', 5)}
            </FormSection>
            <FormSection title="Living preferences">
                <Text className="text-slate-600 text-sm leading-5">
                    Choose a level from 1 to 5. The descriptions show what each
                    end means; 3 is the middle.
                </Text>
                {preferenceDefinitions.map((item) => (
                    <View key={item.key} className="gap-2 py-2">
                        <Text className="text-slate-800 font-bold">
                            {item.title}
                        </Text>
                        <View className="flex-row gap-2">
                            {[1, 2, 3, 4, 5].map((level) => (
                                <TouchableOpacity
                                    key={level}
                                    accessibilityRole="button"
                                    accessibilityLabel={`${item.title}: ${level} of 5`}
                                    accessibilityState={{
                                        selected: draft[item.key] === level,
                                    }}
                                    disabled={mutation.isPending}
                                    onPress={() => update(item.key, level)}
                                    className={`flex-1 rounded-xl items-center py-3 ${draft[item.key] === level ? 'bg-blue-600' : 'bg-slate-100'}`}
                                >
                                    <Text
                                        className={`font-bold ${draft[item.key] === level ? 'text-white' : 'text-slate-600'}`}
                                    >
                                        {level}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                        <View className="flex-row justify-between gap-4">
                            <Text className="text-slate-500 text-xs flex-1">
                                1 · {item.low}
                            </Text>
                            <Text className="text-slate-500 text-xs flex-1 text-right">
                                5 · {item.high}
                            </Text>
                        </View>
                        <LabeledButton size="compact" layoutClassName="self-start"
                            accessibilityRole="button"
                            accessibilityState={{
                                selected: draft[item.key] === null,
                            }}
                            disabled={mutation.isPending}
                            onPress={() => update(item.key, null)}
                            className=""
                        >
                            <ButtonLabel className="text-blue-700">
                                {draft[item.key] === null
                                    ? 'Unspecified'
                                    : 'Clear preference'}
                            </ButtonLabel>
                        </LabeledButton>
                    </View>
                ))}
            </FormSection>
            <FormSection title="Roommate wishes">
                {input(
                    'roommatePreference',
                    'Roommate preference',
                    'Describe your preference briefly',
                    50
                )}
                <Text className="text-slate-600 text-sm leading-5">
                    If you would like to live with a friend, add their details
                    below. This is a request for management to consider, not a
                    room reservation.
                </Text>
                {input('friendName', 'Friend name', 'Optional', 100)}
                {input('friendStudentId', 'Friend student ID', 'Optional', 50)}
                {input(
                    'friendBlock',
                    'Friend building / block',
                    'Optional',
                    50
                )}
                {input('friendFloor', 'Friend floor', 'Optional', 50)}
                {input('friendRoom', 'Friend room', 'Optional', 50)}
            </FormSection>
            {savedTraits.length > 0 ? (
                <View className="gap-2">
                    <Text className="text-slate-800 font-bold">
                        Saved preference summary
                    </Text>
                    <View className="flex-row flex-wrap gap-2">
                        {savedTraits.map((trait) => (
                            <Text
                                key={trait}
                                className="bg-blue-50 text-blue-800 rounded-xl px-3 py-2 text-xs"
                            >
                                {trait}
                            </Text>
                        ))}
                    </View>
                </View>
            ) : null}
            {savedAt ? (
                <Text className="text-slate-500 text-xs">
                    Last saved: {serviceTime(savedAt)}
                </Text>
            ) : null}
            {error ? (
                <Text
                    accessibilityRole="alert"
                    className="bg-red-50 rounded-xl p-3 text-red-700 leading-5"
                >
                    {error}
                </Text>
            ) : null}
            <LabeledButton
                colorStyle="primary"
                colorFamily="blue"
                size="form"
                accessibilityRole="button"
                disabled={mutation.isPending}
                onPress={save}
                className="items-center"
            >
                {({ label: renderLabel }) => (
                    <>
                        {renderLabel({
                            children: mutation.isPending ? 'Saving...' : 'Save student profile',
                        })}
                    </>
                )}
            </LabeledButton>
        </View>
    );
}

function FormSection({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {
    return (
        <View className="bg-white border border-slate-200 rounded-2xl p-4 gap-4">
            <Text className="text-slate-800 text-lg font-bold">{title}</Text>
            {children}
        </View>
    );
}
