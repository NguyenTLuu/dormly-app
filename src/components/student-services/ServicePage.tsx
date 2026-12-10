import { ButtonLabel, LabeledButton } from '@/components/ActionButton';
import { FilterChip } from '@/components/SelectionControls';
import HeaderChrome from '@/components/HeaderChrome';
import ScrollHeaderFilters from '@/components/ScrollHeaderFilters';
import { ScrollHeaderScope } from '@/components/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/HeaderScrollView';
import AsyncState, { type AsyncPresentation } from '@/components/AsyncState';
import { KeyboardAwareScrollView as ScrollView } from '@/components/KeyboardAwareScrollView';
import StudentRequestHeader from '@/components/student-requests/StudentRequestHeader';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, RefreshControl, Text, View } from 'react-native';

export default function ServicePage({
    title,
    subtitle,
    refreshing,
    onRefresh,
    children,
}: {
    title: string;
    subtitle: string;
    refreshing: boolean;
    onRefresh: () => void;
    children: ReactNode;
}) {
    const router = useRouter();
    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <StudentRequestHeader
                        title={title}
                        subtitle={subtitle}
                        color="#2563EB"
                        onBack={() =>
                            router.canGoBack()
                                ? router.back()
                                : router.replace('/(user)/home')
                        }
                    />
                </HeaderChrome>
                <HeaderScrollView
                    keyboardAware
                    contentContainerStyle={{
                        padding: 16,
                        paddingBottom: 40,
                        gap: 16,
                    }}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            tintColor="#2563EB"
                        />
                    }
                >
                    {children}
                </HeaderScrollView>
            </View>
        </ScrollHeaderScope>
    );
}

export function ServiceState({
    loading,
    title,
    message,
    retry,
    actionLabel,
    ...presentation
}: {
    loading?: boolean;
    title: string;
    message?: string;
    retry?: () => void;
    actionLabel?: string;
} & AsyncPresentation) {
    if (presentation.variant === 'everyday')
        return (
            <AsyncState
                kind={presentation.kind}
                title={title}
                message={message}
                announcement={presentation.announcement}
                action={
                    retry
                        ? { label: actionLabel ?? 'Try again', onPress: retry }
                        : undefined
                }
            />
        );
    return (
        <View className="bg-white rounded-2xl p-5 gap-3">
            {loading ? <ActivityIndicator color="#2563EB" /> : null}
            <Text className="text-slate-800 font-bold text-base">{title}</Text>
            {message ? (
                <Text className="text-slate-600 leading-5">{message}</Text>
            ) : null}
            {retry ? (
                <LabeledButton size="standard" layoutClassName="self-start"
                    accessibilityRole="button"
                    onPress={retry}
                    className="bg-blue-600"
                >
                    <ButtonLabel className="text-white">Try again</ButtonLabel>
                </LabeledButton>
            ) : null}
        </View>
    );
}

export function ServiceFilters({
    values,
    selected,
    onChange,
}: {
    values: { value: string; label: string }[];
    selected: string;
    onChange: (value: string) => void;
}) {
    return (
        <ScrollHeaderFilters>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View className="flex-row gap-[8px]">
                    {values.map(({ value, label }) => (
                        <FilterChip
                            key={value}
                            label={label}
                            selected={value === selected}
                            selectedPalette={{
                                fill: '#2563EB',
                                ink: '#FFFFFF',
                                border: '#2563EB',
                            }}
                            onPress={() => onChange(value)}
                        />
                    ))}
                </View>
            </ScrollView>
        </ScrollHeaderFilters>
    );
}
