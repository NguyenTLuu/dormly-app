import HeaderChrome from '@/components/HeaderChrome';
import ScrollHeaderFilters from '@/components/ScrollHeaderFilters';
import { ScrollHeaderScope } from '@/components/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/HeaderScrollView';
import AsyncState, { type AsyncPresentation } from '@/components/AsyncState';
import { KeyboardAwareScrollView as ScrollView } from '@/components/KeyboardAwareScrollView';
import { StudentRequestHeader } from '@/components/student-requests';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import {
    ActivityIndicator,
    RefreshControl,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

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
                <TouchableOpacity
                    accessibilityRole="button"
                    onPress={retry}
                    className="self-start bg-blue-600 rounded-xl px-5 py-3"
                >
                    <Text className="text-white font-bold">Try again</Text>
                </TouchableOpacity>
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
                <View className="flex-row gap-2">
                    {values.map(({ value, label }) => (
                        <TouchableOpacity
                            key={value}
                            accessibilityRole="button"
                            accessibilityState={{
                                selected: value === selected,
                            }}
                            onPress={() => onChange(value)}
                            className={`px-4 py-3 rounded-full ${value === selected ? 'bg-blue-600' : 'bg-white'}`}
                        >
                            <Text
                                className={`text-xs font-bold ${value === selected ? 'text-white' : 'text-slate-600'}`}
                            >
                                {label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </ScrollView>
        </ScrollHeaderFilters>
    );
}
