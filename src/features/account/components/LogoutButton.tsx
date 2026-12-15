import FormSheet from '@/components/forms/FormSheet';
import ActionButton from '@/components/ui/ActionButton';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';

export default function LogoutButton({ onSignOut }: { onSignOut: () => Promise<void> }) {
    const [visible, setVisible] = useState(false);
    const confirmed = useRef(false);
    const close = () => setVisible(false);

    function confirm() {
        if (confirmed.current) return;
        confirmed.current = true;
        close();
        void onSignOut();
    }

    return (
        <>
            <ActionButton
                size="form"
                label="Log out"
                colorStyle="saturated"
                colorFamily="red"
                onPress={() => { if (!confirmed.current) setVisible(true); }}
                icon={(color) => <Ionicons name="log-out-outline" size={18} color={color} />}
            />
            {visible ? (
                <FormSheet
                    centered
                    title="Log out?"
                    closeColorFamily="slate"
                    onClose={close}
                    footer={(
                        <View className="gap-dormly-8">
                            <ActionButton size="form" label="Log out" colorStyle="saturated" colorFamily="red" onPress={confirm} />
                            <ActionButton size="form" label="Cancel" colorStyle="outline" colorFamily="slate" onPress={close} />
                        </View>
                    )}
                >
                    <Text className="text-[13px] leading-[18px] text-dormly-text-secondary">
                        You’ll need to sign in again to access your account.
                    </Text>
                </FormSheet>
            ) : null}
        </>
    );
}
