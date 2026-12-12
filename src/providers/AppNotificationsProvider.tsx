import { notificationKeys } from '@/features/notifications/notifications.keys';
import { getNotificationLogs } from '@/features/notifications/notification.api';
import {
    getMyIncidentUnreadCount,
    getMyNotifications,
    markMyIncidentNoticeRead,
} from '@/features/notifications/personal-notification.api';
import { axiosClient } from '@/services/api/axiosClient';
import { useAuth } from '@/providers/AuthProvider';
import {
    loadNotificationReads,
    saveNotificationReads,
} from '@/features/notifications/notification-read.storage';
import {
    mergeInboxItems,
    parseInboxEvent,
    personalInboxItems,
    summarizeInboxRead,
    type AppInboxItem,
} from '@/features/notifications/app-notifications.utils';
import { Client } from '@stomp/stompjs';
import {
    useInfiniteQuery,
    useQuery,
    useQueryClient,
    type InfiniteData,
} from '@tanstack/react-query';
import {
    createContext,
    useContext,
    useCallback,
    useMemo,
    useEffect,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import { AppState, Platform } from 'react-native';
import { toast } from 'sonner-native';

interface InboxContext {
    items: AppInboxItem[];
    readIds: string[];
    unread: number;
    loadedUnread: number;
    student: boolean;
    incidentUnread?: number;
    incidentCountError: boolean;
    connected: boolean;
    loading: boolean;
    error: boolean;
    refreshing: boolean;
    more: boolean;
    loadingMore: boolean;
    readReady: boolean;
    markRead: (ids: string[]) => void;
    refresh: () => void;
    loadMore: () => void;
}
const emptyInbox: InboxContext = {
    items: [],
    readIds: [],
    unread: 0,
    loadedUnread: 0,
    student: false,
    incidentCountError: false,
    connected: false,
    loading: false,
    error: false,
    refreshing: false,
    more: false,
    loadingMore: false,
    readReady: false,
    markRead: () => {},
    refresh: () => {},
    loadMore: () => {},
};
const Context = createContext<InboxContext>(emptyInbox);

export function AppNotificationsProvider({
    children,
}: {
    children: ReactNode;
}) {
    const { session, hasRole } = useAuth();
    const student = hasRole('USER');
    return session && (student || hasRole('ADMIN', 'STAFF')) ? (
        <AccountInbox
            key={`${student ? 'student' : 'operator'}:${session.userId}`}
            student={student}
            userId={session.userId}
            email={session.email}
            accessToken={session.accessToken}
        >
            {children}
        </AccountInbox>
    ) : (
        <Context.Provider value={emptyInbox}>{children}</Context.Provider>
    );
}

function AccountInbox({
    children,
    userId,
    email,
    accessToken,
    student,
}: {
    children: ReactNode;
    userId: string;
    email: string;
    accessToken: string;
    student: boolean;
}) {
    const queryClient = useQueryClient();
    const [live, setLive] = useState<AppInboxItem[]>([]);
    const [localReadIds, setLocalReadIds] = useState<string[]>([]);
    const [readReady, setReadReady] = useState(false);
    const [connectedToken, setConnectedToken] = useState<string | null>(null);
    const [active, setActive] = useState(
        AppState.currentState !== 'background' &&
            AppState.currentState !== 'inactive'
    );
    const readRef = useRef<string[]>([]);
    const writes = useRef(Promise.resolve());
    const accountActive = useRef(false);
    const pendingReads = useRef(new Set<string>());
    const historyKey = useMemo(
        () => notificationKeys.personalHistory(userId, student ? 'student' : email),
        [userId, student, email]
    );
    const countKey = notificationKeys.incidentUnread(userId);
    const history = useInfiniteQuery({
        queryKey: historyKey,
        queryFn: async ({ pageParam, signal }) => {
            if (student) return getMyNotifications(pageParam, signal);
            const page = await getNotificationLogs(
                { recipient: email, channel: 'WEBSOCKET' },
                pageParam
            );
            return { ...page, items: personalInboxItems(page.content, email) };
        },
        initialPageParam: 0,
        getNextPageParam: (page) => (page.last ? undefined : page.number + 1),
        refetchInterval: active ? (student ? 60_000 : 30_000) : false,
        refetchIntervalInBackground: false,
    });
    const incidentCount = useQuery({
        queryKey: countKey,
        queryFn: ({ signal }) => getMyIncidentUnreadCount(signal),
        enabled: student,
        refetchInterval: student && active ? 60_000 : false,
        refetchIntervalInBackground: false,
    });
    const refetchHistory = history.refetch;
    const refetchCount = incidentCount.refetch;
    const refresh = useCallback(() => {
        void refetchHistory();
        if (student) void refetchCount();
    }, [refetchHistory, refetchCount, student]);
    useEffect(() => {
        accountActive.current = true;
        void loadNotificationReads(userId).then((ids) => {
            if (accountActive.current) {
                readRef.current = ids;
                setLocalReadIds(ids);
                setReadReady(true);
            }
        });
        return () => {
            accountActive.current = false;
        };
    }, [userId]);
    useEffect(() => {
        const listener = AppState.addEventListener('change', (state) => {
            setActive(state === 'active');
            if (state !== 'active') setConnectedToken(null);
            if (state === 'active') refresh();
        });
        return () => listener.remove();
    }, [refresh]);
    useEffect(() => {
        if (Platform.OS !== 'web' || typeof window === 'undefined') return;
        window.addEventListener('focus', refresh);
        return () => window.removeEventListener('focus', refresh);
    }, [refresh]);
    useEffect(() => {
        if (!active) return;
        let disposed = false;
        const url = new URL('/ws/websocket', axiosClient.defaults.baseURL);
        url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
        const client = new Client({
            brokerURL: url.toString(),
            reconnectDelay: 5000,
            connectionTimeout: 10000,
            heartbeatIncoming: 10000,
            heartbeatOutgoing: 10000,
            forceBinaryWSFrames: Platform.OS !== 'web',
            appendMissingNULLonIncoming: Platform.OS !== 'web',
            beforeConnect: async () => {
                if (!disposed && accessToken)
                    client.connectHeaders = {
                        Authorization: 'Bearer ' + accessToken,
                    };
                else await client.deactivate();
            },
            onConnect: () => {
                if (disposed) return;
                setConnectedToken(accessToken);
                client.subscribe('/user/queue/notifications', (frame) => {
                    try {
                        const item = parseInboxEvent(JSON.parse(frame.body));
                        if (item && !disposed) {
                            // Student inbox IDs are canonical across delivery channels.
                            // Treat a socket event as a refresh signal for that inbox.
                            if (!student) {
                                setLive((current) =>
                                    mergeInboxItems(current, [item]).slice(
                                        0,
                                        100
                                    )
                                );
                            }
                            void refetchHistory();
                        }
                    } catch {
                        /* Ignore malformed events. */
                    }
                });
                refresh();
            },
            onWebSocketClose: () => {
                if (!disposed) setConnectedToken(null);
            },
            onStompError: () => {
                if (!disposed) setConnectedToken(null);
            },
        });
        client.activate();
        return () => {
            disposed = true;
            void client.deactivate({ force: true });
        };
    }, [accessToken, active, email, student, refetchHistory, refresh]);
    const items = mergeInboxItems(
        live,
        ...(history.data?.pages.map((page) => page.items) ?? [])
    );
    const incidentUnread = student ? incidentCount.data : undefined;
    const summary = summarizeInboxRead(
        items,
        localReadIds,
        readReady,
        incidentUnread
    );
    const syncIncidentReads = async (ids: string[]) => {
        const confirmed = new Map<string, AppInboxItem>();
        let failed = false;
        try {
            for (let i = 0; i < ids.length && accountActive.current; i += 5) {
                const batch = ids.slice(i, i + 5);
                const results = await Promise.allSettled(
                    batch.map(markMyIncidentNoticeRead)
                );
                for (const result of results) {
                    if (result.status === 'fulfilled')
                        confirmed.set(result.value.id, result.value);
                    else failed = true;
                }
            }
            if (!accountActive.current) return;
            if (confirmed.size) {
                // An older list response must not overwrite newly confirmed readAt values.
                await queryClient.cancelQueries({
                    queryKey: historyKey,
                    exact: true,
                });
                if (!accountActive.current) return;
                queryClient.setQueryData<
                    InfiniteData<Awaited<ReturnType<typeof getMyNotifications>>>
                >(
                    historyKey,
                    (data) =>
                        data && {
                            ...data,
                            pages: data.pages.map((page) => ({
                                ...page,
                                items: page.items.map(
                                    (item) => confirmed.get(item.id) ?? item
                                ),
                            })),
                        }
                );
            }
            if (failed)
                toast.error(
                    'Could not mark some incident notifications as read. Try again.'
                );
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: historyKey,
                    exact: true,
                }),
                queryClient.invalidateQueries({
                    queryKey: countKey,
                    exact: true,
                }),
            ]);
        } finally {
            for (const id of ids) pendingReads.current.delete(id);
        }
    };
    const markRead = (ids: string[]) => {
        const requested = new Set(ids);
        const local = new Set(readRef.current);
        const incidents: string[] = [];
        for (const item of items) {
            if (!requested.has(item.id)) continue;
            if (item.incident) {
                if (
                    student &&
                    !item.incident.readAt &&
                    !pendingReads.current.has(item.id)
                ) {
                    pendingReads.current.add(item.id);
                    incidents.push(item.id);
                }
            } else if (readReady) {
                local.add(item.id);
            }
        }
        if (local.size !== readRef.current.length) {
            const next = [...local];
            readRef.current = next;
            setLocalReadIds(next);
            writes.current = writes.current
                .catch(() => undefined)
                .then(() => saveNotificationReads(userId, next))
                .catch(() => {
                    if (accountActive.current)
                        toast.error(
                            'Could not save read status on this device'
                        );
                });
        }
        if (incidents.length) void syncIncidentReads(incidents);
    };
    return (
        <Context.Provider
            value={{
                items,
                ...summary,
                readReady,
                student,
                incidentUnread,
                incidentCountError: student && incidentCount.isError,
                connected: active && connectedToken === accessToken,
                loading: history.isLoading,
                error: history.isError,
                refreshing: history.isRefetching,
                more: Boolean(history.hasNextPage),
                loadingMore: history.isFetchingNextPage,
                markRead,
                refresh,
                loadMore: () => {
                    void history.fetchNextPage();
                },
            }}
        >
            {children}
        </Context.Provider>
    );
}

export function useAppNotifications() {
    return useContext(Context);
}
