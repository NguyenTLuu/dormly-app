import { ScreenWrapper } from '@/components/layout/ScreenWrapper';
import { KeyboardAwareScrollView } from '@/components/forms/KeyboardAwareScrollView';
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

export default function AuthKeyboardLayout({
    children,
    contentContainerStyle,
}: {
    children: ReactNode;
    contentContainerStyle?: StyleProp<ViewStyle>;
}) {
    return (
        <ScreenWrapper className="bg-[#F4FAFD]">
            <KeyboardAwareScrollView
                className="flex-1"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                    { flexGrow: 1, paddingBottom: 72 },
                    contentContainerStyle,
                ]}
            >
                {children}
            </KeyboardAwareScrollView>
        </ScreenWrapper>
    );
}
