import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';

import { useAuth } from '@/providers/AuthProvider';
import ManagerHeader from '@/components/layout/header/ManagerHeader';
import SectionTitle from '@/components/data-display/SectionTitle';
import AdminNotificationComposer from '@/features/notifications/components/AdminNotificationComposer';
import NotificationHistory from '@/features/notifications/components/NotificationHistory';
import SectionCard from '@/components/ui/SectionCard';
import ScrollHeaderFilters from '@/components/layout/header/ScrollHeaderFilters';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ManagementListTabs } from '@/components/forms/ManagementListControls';
import {
    Keyboard,
    StatusBar,
    Text,
    View,
    type ScrollViewInstance,
} from 'react-native';

export default function NotificationsScreen() {
    const router = useRouter();
    const { hasRole } = useAuth();
    const canPublish = hasRole('ADMIN');
    const [tab, setTab] = useState<'send' | 'history'>('send');
    const selected = canPublish ? tab : 'history';
    const scroll = useRef<ScrollViewInstance>(null);
    return (
        <ScrollHeaderScope>
            <>
                <StatusBar barStyle="light-content" />
                <HeaderChrome>
                    <ManagerHeader
                        title="Notifications"
                        subtitle="Send notifications and review server history"
                        onBack={() => router.back()}
                    />
                    {canPublish ? (
                        <View className="px-4 py-2">
                            <ManagementListTabs
                                value={selected}
                                options={[
                                    {
                                        value: 'send',
                                        label: 'Send notification',
                                    },
                                    { value: 'history', label: 'Send history' },
                                ]}
                                onChange={(value) => {
                                    Keyboard.dismiss();
                                    setTab(value);
                                    scroll.current?.scrollTo({
                                        y: 0,
                                        animated: false,
                                    });
                                }}
                            />
                        </View>
                    ) : null}
                </HeaderChrome>
                <NotificationHistory
                    render={(parts) => (
                        <HeaderScrollView
                            ref={scroll}
                            keyboardAware
                            className="bg-[#F4FAFD] flex-1"
                            keyboardShouldPersistTaps="handled"
                            stickyHeaderIndices={
                                selected === 'history' ? [2] : undefined
                            }
                        >
                            <View
                                className="mt-2 px-4 pb-8"
                                style={{
                                    display:
                                        canPublish && selected !== 'send'
                                            ? 'none'
                                            : 'flex',
                                }}
                                pointerEvents={
                                    canPublish && selected !== 'send'
                                        ? 'none'
                                        : 'auto'
                                }
                                accessibilityElementsHidden={
                                    canPublish && selected !== 'send'
                                }
                                importantForAccessibility={
                                    canPublish && selected !== 'send'
                                        ? 'no-hide-descendants'
                                        : 'auto'
                                }
                            >
                                {canPublish ? (
                                    <SectionCard>
                                        <SectionTitle
                                            title="Send notification"
                                            icon="send-outline"
                                        />
                                        <AdminNotificationComposer />
                                    </SectionCard>
                                ) : (
                                    <Text className="bg-amber-50 border border-amber-100 rounded-2xl p-4 text-amber-800">
                                        Only an Admin can send notifications.
                                    </Text>
                                )}
                            </View>
                            <View
                                className="px-4 pt-2"
                                style={{
                                    display:
                                        selected === 'history'
                                            ? 'flex'
                                            : 'none',
                                }}
                                pointerEvents={
                                    selected === 'history' ? 'auto' : 'none'
                                }
                                accessibilityElementsHidden={
                                    selected !== 'history'
                                }
                                importantForAccessibility={
                                    selected === 'history'
                                        ? 'auto'
                                        : 'no-hide-descendants'
                                }
                            >
                                {selected === 'history' ? (
                                    <ScrollHeaderFilters label="Notification filters">
                                        {parts.filters}
                                    </ScrollHeaderFilters>
                                ) : (
                                    parts.filters
                                )}
                            </View>
                            <View
                                className="px-4 py-1 bg-[#F4FAFD]"
                                style={{
                                    display:
                                        selected === 'history'
                                            ? 'flex'
                                            : 'none',
                                }}
                                pointerEvents={
                                    selected === 'history' ? 'auto' : 'none'
                                }
                                accessibilityElementsHidden={
                                    selected !== 'history'
                                }
                                importantForAccessibility={
                                    selected === 'history'
                                        ? 'auto'
                                        : 'no-hide-descendants'
                                }
                            >
                                {parts.heading}
                            </View>
                            <View
                                className="px-4 pb-8"
                                style={{
                                    display:
                                        selected === 'history'
                                            ? 'flex'
                                            : 'none',
                                }}
                                pointerEvents={
                                    selected === 'history' ? 'auto' : 'none'
                                }
                                accessibilityElementsHidden={
                                    selected !== 'history'
                                }
                                importantForAccessibility={
                                    selected === 'history'
                                        ? 'auto'
                                        : 'no-hide-descendants'
                                }
                            >
                                {parts.content}
                            </View>
                        </HeaderScrollView>
                    )}
                />
            </>
        </ScrollHeaderScope>
    );
}
