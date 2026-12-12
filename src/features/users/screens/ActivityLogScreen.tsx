import { userKeys } from '@/features/users/users.keys';
import { queryScope } from '@/providers/queryScope';
import { useAuth } from '@/providers/AuthProvider';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import ActionButton from '@/components/ui/ActionButton';
import AsyncState from '@/components/feedback/AsyncState';
import FormSheet from '@/components/forms/FormSheet';
import ListRefreshButton from '@/components/layout/header/ListRefreshButton';
import {
    DormlyColors as colors,
    DormlyShadow,
    DormlyTypography as type,
} from '@/theme/theme';
import type { AuditLogEntry } from '@/features/users/audit-log.types';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';
import {
    getAuditLogFilterOptions,
    getAuditLogPage,
} from '@/features/users/audit-log.api';
import ManagerHeader from '@/components/layout/header/ManagerHeader';
import { ManagementChoice } from '@/components/forms/ManagementFormControls';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRef, useState } from 'react';
import {
    RefreshControl,
    Text,
    TouchableOpacity,
    View,
    type ScrollViewInstance,
} from 'react-native';

const titleText = { ...type.supporting, fontWeight: '600' } as const;
const caption = { ...type.caption, fontSize: 12, lineHeight: 16 };
const pageSize = 10;

export default function ManagerActivityLogScreen() {
    const scope = queryScope(useAuth().session);
    const router = useRouter();
    const { bottom } = useSafeAreaInsets();
    const [action, setAction] = useState('');
    const [entity, setEntity] = useState('');
    const [page, setPage] = useState(0);
    const [knownPages, setKnownPages] = useState(0);
    const scroll = useRef<ScrollViewInstance>(null);
    const [openSelect, setOpenSelect] = useState<'action' | 'entity' | null>(
        null
    );
    const filterOptions = useQuery({
        queryKey: userKeys.auditFilters(scope),
        queryFn: getAuditLogFilterOptions,
        staleTime: 60_000,
    });
    const query = useQuery({
        queryKey: userKeys.auditPage(action, entity, page, pageSize, scope),
        queryFn: () => getAuditLogPage(page, action, entity, pageSize),
    });
    const entries = query.data?.content ?? [];
    const total = query.data?.totalElements ?? 0;
    const totalPages = query.data?.totalPages ?? knownPages;
    const visiblePage = page + 1;
    const changePage = (nextPage: number) => {
        setKnownPages(totalPages);
        setPage(nextPage);
        scroll.current?.scrollTo({ y: 0, animated: false });
    };
    const resetPage = () => {
        setKnownPages(0);
        setPage(0);
    };
    const refresh = () => {
        void query.refetch();
        void filterOptions.refetch();
    };
    const actionOptions = [
        { value: '', label: 'All actions' },
        ...(filterOptions.data?.actions ?? []).map((value) => ({
            value,
            label: value,
        })),
    ];
    const entityOptions = [
        { value: '', label: 'All entity types' },
        ...(filterOptions.data?.entityTypes ?? []).map((value) => ({
            value,
            label: value,
        })),
    ];
    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <ManagerHeader
                        title="Activity Log"
                        subtitle="Review recorded system activity"
                        onBack={() => router.back()}
                    />
                </HeaderChrome>
                <HeaderScrollView
                    ref={scroll}
                    className="mt-2 px-4"
                    contentContainerStyle={{ paddingBottom: 40, gap: 14 }}
                    refreshControl={
                        <RefreshControl
                            refreshing={
                                query.isRefetching || filterOptions.isRefetching
                            }
                            onRefresh={refresh}
                        />
                    }
                >
                    <View className="gap-3 rounded-2xl border border-slate-200 bg-white p-3">
                        <View className="flex-row flex-wrap items-center justify-between gap-2">
                            <Text accessibilityRole="header" style={titleText}>
                                Filters
                            </Text>
                            {action || entity ? (
                                <ActionButton
                                    label="Reset filters"
                                    colorStyle="borderless"
                                    colorFamily="slate"
                                    size="compact"
                                    onPress={() => {
                                        resetPage();
                                        setAction('');
                                        setEntity('');
                                    }}
                                />
                            ) : null}
                        </View>
                        <AuditFilterSelect
                            label="Action code"
                            value={action || 'All actions'}
                            disabled={
                                filterOptions.isLoading || filterOptions.isError
                            }
                            onPress={() => setOpenSelect('action')}
                        />
                        <AuditFilterSelect
                            label="Entity type"
                            value={entity || 'All entity types'}
                            disabled={
                                filterOptions.isLoading || filterOptions.isError
                            }
                            onPress={() => setOpenSelect('entity')}
                        />
                        {filterOptions.isLoading ? (
                            <Text
                                style={[
                                    caption,
                                    { color: colors.text.secondary },
                                ]}
                            >
                                Loading filter options…
                            </Text>
                        ) : null}
                        {filterOptions.isError ? (
                            <ActionButton
                                label="Retry loading filters"
                                colorStyle="outline"
                                colorFamily="blue"
                                size="standard"
                                onPress={() => void filterOptions.refetch()}
                            />
                        ) : null}
                    </View>

                    <View className="flex-row items-center justify-between gap-2">
                        <View className="h-10 w-10 items-center justify-center rounded-full bg-blue-100">
                            <Ionicons
                                name="list-outline"
                                size={22}
                                color={colors.action.onSecondary}
                                accessible={false}
                            />
                        </View>
                        <View className="min-w-0 flex-1 gap-1">
                            <Text accessibilityRole="header" style={titleText}>
                                Recorded events
                            </Text>
                            {query.data ? (
                                <Text
                                    style={[
                                        caption,
                                        { color: colors.text.secondary },
                                    ]}
                                >
                                    {entries.length
                                        ? `Showing ${page * pageSize + 1}–${page * pageSize + entries.length} of ${total}`
                                        : `Showing 0 of ${total}`}
                                </Text>
                            ) : null}
                        </View>
                        <ListRefreshButton
                            busy={
                                query.isRefetching || filterOptions.isRefetching
                            }
                            onPress={refresh}
                        />
                    </View>
                    {query.isLoading ? (
                        <AsyncState kind="loading" title="Loading activity" />
                    ) : null}
                    {query.isError ? (
                        <AsyncState
                            kind={query.data ? 'refresh-error' : 'error'}
                            title="Could not load activity"
                            action={{
                                label: 'Retry',
                                onPress: () => void query.refetch(),
                            }}
                        />
                    ) : null}
                    {query.data &&
                    !query.isError &&
                    !entries.length &&
                    page === 0 ? (
                        <AsyncState
                            kind={action || entity ? 'no-match' : 'empty'}
                            title={
                                action || entity
                                    ? 'No activity matches these filters'
                                    : 'No activity recorded yet'
                            }
                        />
                    ) : null}
                    {query.data && !entries.length && page > 0 ? (
                        <AsyncState
                            kind="empty"
                            title="This page has no activity"
                        />
                    ) : null}
                    {entries.map((entry) => (
                        <AuditEventCard key={entry.id} entry={entry} />
                    ))}
                </HeaderScrollView>
                {totalPages > 1 || page > 0 ? (
                    <View
                        className="flex-row flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 pt-1"
                        style={{ paddingBottom: Math.max(bottom, 4) }}
                    >
                        <ActionButton
                            label="Previous"
                            accessibilityLabel="Previous page"
                            variant="outline"
                            size="compact"
                            disabled={page === 0}
                            onPress={() =>
                                changePage(
                                    Math.min(
                                        page - 1,
                                        Math.max(0, totalPages - 1)
                                    )
                                )
                            }
                        />
                        <Text
                            accessibilityLiveRegion="polite"
                            style={[
                                type.status,
                                { color: colors.text.secondary },
                            ]}
                        >
                            {visiblePage <= totalPages
                                ? `Page ${visiblePage} of ${totalPages}`
                                : `Page ${visiblePage}`}
                        </Text>
                        <ActionButton
                            label="Next"
                            accessibilityLabel="Next page"
                            variant="outline"
                            size="compact"
                            disabled={visiblePage >= totalPages}
                            onPress={() => changePage(page + 1)}
                        />
                    </View>
                ) : null}
                {openSelect ? (
                    <FormSheet
                        title={
                            openSelect === 'action'
                                ? 'Select action code'
                                : 'Select entity type'
                        }
                        titleStyle={{ fontSize: 16, lineHeight: 22 }}
                        onClose={() => setOpenSelect(null)}
                    >
                        <ManagementChoice
                            label={
                                openSelect === 'action'
                                    ? 'Action code'
                                    : 'Entity type'
                            }
                            value={openSelect === 'action' ? action : entity}
                            options={
                                openSelect === 'action'
                                    ? actionOptions
                                    : entityOptions
                            }
                            variant="everyday"
                            compact
                            focusAppearance="border"
                            textStyle={type.navigation}
                            onChange={(value) => {
                                resetPage();
                                if (openSelect === 'action') setAction(value);
                                else setEntity(value);
                                setOpenSelect(null);
                            }}
                        />
                    </FormSheet>
                ) : null}
            </View>
        </ScrollHeaderScope>
    );
}

function AuditFilterSelect({
    label,
    value,
    disabled,
    onPress,
}: {
    label: string;
    value: string;
    disabled: boolean;
    onPress: () => void;
}) {
    return (
        <TouchableOpacity
            disabled={disabled}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={`${label}: ${value}`}
            accessibilityState={{ disabled }}
            className={`flex-row items-center gap-3 rounded-xl border border-slate-200 px-3 py-2 ${disabled ? 'opacity-50' : ''}`}
            style={{ minHeight: 48 }}
        >
            <View className="min-w-0 flex-1 gap-1">
                <Text style={[caption, { color: colors.text.secondary }]}>
                    {label}
                </Text>
                <Text style={[type.status, { color: colors.text.primary }]}>
                    {value}
                </Text>
            </View>
            <Ionicons
                name="chevron-down"
                size={18}
                color={colors.text.secondary}
                accessible={false}
            />
        </TouchableOpacity>
    );
}

function AuditEventCard({ entry }: { entry: AuditLogEntry }) {
    const actor = entry.userFullName || entry.userEmail || 'System';
    return (
        <View
            className="gap-3 rounded-2xl border border-slate-200 bg-white p-3"
            style={DormlyShadow.listItem}
        >
            <View className="flex-row items-start gap-3">
                <View className="h-9 w-9 items-center justify-center rounded-xl bg-blue-50">
                    <Ionicons
                        name="time-outline"
                        size={18}
                        color={colors.action.onSecondary}
                        accessible={false}
                    />
                </View>
                <View className="min-w-0 flex-1 gap-1">
                    <Text style={[titleText, { color: colors.text.primary }]}>
                        {formatCode(entry.action)}
                    </Text>
                    <Text style={[caption, { color: colors.text.secondary }]}>
                        {formatDate(entry.createdAt)}
                    </Text>
                </View>
            </View>
            <View className="gap-2 border-t border-slate-100 pt-2">
                <View className="gap-1">
                    <Text style={[type.status, { color: colors.text.primary }]}>
                        {actor}
                    </Text>
                    {entry.userFullName && entry.userEmail ? (
                        <Text
                            style={[caption, { color: colors.text.secondary }]}
                        >
                            {entry.userEmail}
                        </Text>
                    ) : null}
                </View>
                <View className="flex-row flex-wrap gap-2">
                    <Text
                        selectable
                        className="rounded-lg bg-blue-50 px-2 py-1"
                        style={[caption, { color: colors.action.onSecondary }]}
                    >
                        Action: {entry.action}
                    </Text>
                    <Text
                        selectable
                        className="rounded-lg bg-slate-100 px-2 py-1"
                        style={[caption, { color: colors.text.secondary }]}
                    >
                        Entity: {entry.entityType || '—'}
                    </Text>
                </View>
                {entry.entityId ? (
                    <Text
                        selectable
                        style={[caption, { color: colors.text.secondary }]}
                    >
                        Entity ID: {entry.entityId}
                    </Text>
                ) : null}
            </View>
        </View>
    );
}

function formatCode(value: string) {
    return value
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value: string) {
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? date.toLocaleString() : value;
}
