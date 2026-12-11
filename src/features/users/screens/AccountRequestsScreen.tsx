import { dashboardKeys } from '@/features/dashboard/dashboard.keys';
import { residentKeys } from '@/features/residents/residents.keys';
import { roomKeys } from '@/features/rooms/rooms.keys';
import { userKeys } from '@/features/users/users.keys';
import { queryScope } from '@/providers/queryScope';
import { useAuth } from '@/providers/AuthProvider';
import { LabeledButton } from '@/components/ui/ActionButton';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';
import {
    activateResidentAccount,
    getInactiveResidentAccounts,
    type InactiveResidentAccount,
} from '@/features/users/account-activation.api';
import ManagerHeader from '@/components/layout/header/ManagerHeader';
import AccountRequestCard from '@/features/users/components/AccountRequestCard';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    Pressable,
    RefreshControl,
    StatusBar,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { toast } from 'sonner-native';

export default function AccountRequestsScreen() {
    const scope = queryScope(useAuth().session);
    const router = useRouter();
    const queryClient = useQueryClient();
    const [activationTarget, setActivationTarget] =
        useState<InactiveResidentAccount | null>(null);
    const accounts = useQuery({
        queryKey: userKeys.activations(scope),
        queryFn: getInactiveResidentAccounts,
    });
    const activate = useMutation({
        mutationFn: activateResidentAccount,
        onSuccess: (_, id) => {
            queryClient.setQueryData<InactiveResidentAccount[]>(
                userKeys.activations(scope),
                (current) =>
                    current?.filter((account) => account.id !== id) ?? []
            );
            setActivationTarget(null);
            toast.success('Resident account activated');
            void Promise.all(
                [
                    userKeys.activationsRoot,
                    residentKeys.directoryRoot,
                    userKeys.adminRegistryRoot,
                    roomKeys.managementRoot,
                    dashboardKeys.adminRoot,
                ].map((queryKey) => queryClient.invalidateQueries({ queryKey }))
            );
        },
        onError: (error) =>
            toast.error(
                error instanceof Error
                    ? error.message
                    : 'Could not activate resident account'
            ),
    });

    return (
        <ScrollHeaderScope>
            <>
                <StatusBar barStyle="light-content" />
                <HeaderChrome>
                    <ManagerHeader
                        title="Account Activation"
                        subtitle="Review inactive resident accounts"
                        onBack={() => router.back()}
                    />
                </HeaderChrome>
                <HeaderScrollView
                    className="bg-[#F4FAFD] flex-1"
                    contentContainerStyle={{ paddingBottom: 32 }}
                    refreshControl={
                        <RefreshControl
                            refreshing={accounts.isRefetching}
                            onRefresh={() => void accounts.refetch()}
                            tintColor="#2563EB"
                        />
                    }
                >
                    <View className="mt-2 px-4 gap-4">
                        <View className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
                            <Text className="text-blue-900 text-sm font-semibold">
                                Inactive accounts include new registrations and
                                residents deactivated earlier. Open the profile
                                and documents before activating an account.
                            </Text>
                        </View>
                        <Text className="text-[#1E293B] text-lg font-bold">
                            Inactive residents ({accounts.data?.length ?? 0})
                        </Text>
                        {accounts.isLoading ? (
                            <ActivityIndicator color="#2563EB" />
                        ) : null}
                        {accounts.isError ? (
                            <TouchableOpacity
                                onPress={() => void accounts.refetch()}
                                className="bg-red-50 rounded-2xl p-4"
                            >
                                <Text className="text-red-700 text-center font-semibold">
                                    Could not load inactive accounts. Tap to
                                    retry.
                                </Text>
                            </TouchableOpacity>
                        ) : null}
                        <View className="gap-3">
                            {(accounts.data ?? []).map((account) => (
                                <AccountRequestCard
                                    key={account.id}
                                    request={account}
                                    busy={activate.isPending}
                                    onActivate={setActivationTarget}
                                    onOpenProfile={() =>
                                        router.push({
                                            pathname:
                                                '/operations/details/student/[id]',
                                            params: { id: account.id },
                                        })
                                    }
                                />
                            ))}
                        </View>
                        {!accounts.isLoading &&
                        !accounts.isError &&
                        accounts.data?.length === 0 ? (
                            <View className="bg-white rounded-2xl p-5 border border-gray-100">
                                <Text className="text-[#64748B] text-sm font-semibold text-center">
                                    No inactive resident accounts.
                                </Text>
                            </View>
                        ) : null}
                    </View>
                </HeaderScrollView>
                <Modal
                    transparent
                    visible={activationTarget !== null}
                    animationType="fade"
                    onRequestClose={() => {
                        if (!activate.isPending) setActivationTarget(null);
                    }}
                >
                    <Pressable
                        className="flex-1 bg-black/40 justify-center px-5"
                        onPress={() => {
                            if (!activate.isPending) setActivationTarget(null);
                        }}
                    >
                        <Pressable className="bg-white rounded-2xl p-5">
                            <Text className="text-[#1E293B] text-lg font-bold">
                                Activate resident account?
                            </Text>
                            <Text className="text-[#64748B] mt-2">
                                {activationTarget?.name} will be able to sign
                                in. Confirm after checking their profile and
                                documents.
                            </Text>
                            <View className="flex-row gap-3 mt-5">
                                <LabeledButton
                                    colorStyle="outline"
                                    colorFamily="slate"
                                    size="form"
                                    layoutClassName="flex-1"
                                    disabled={activate.isPending}
                                    onPress={() => setActivationTarget(null)}
                                    className="items-center"
                                >
                                    {({ label: renderLabel }) => (
                                        <>{renderLabel({ children: <>Cancel</> })}</>
                                    )}
                                </LabeledButton>
                                <LabeledButton
                                    colorStyle="primary"
                                    colorFamily="green"
                                    size="standard"
                                    layoutClassName="flex-1"
                                    disabled={activate.isPending}
                                    onPress={() => {
                                        if (activationTarget)
                                            activate.mutate(activationTarget.id);
                                    }}
                                    className="items-center"
                                >
                                    {({ label: renderLabel }) => (
                                        <>
                                            {renderLabel({
                                                children: activate.isPending
                                                    ? 'Activating...'
                                                    : 'Activate',
                                            })}
                                        </>
                                    )}
                                </LabeledButton>
                            </View>
                        </Pressable>
                    </Pressable>
                </Modal>
            </>
        </ScrollHeaderScope>
    );
}
