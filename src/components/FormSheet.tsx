import { IconButton } from '@/components/ActionButton';
import { KeyboardAwareScrollView } from '@/components/KeyboardAwareScrollView';
import {
    DormlyColors as colors,
    DormlyRadius,
    DormlySpacing,
    DormlyTypography,
} from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import type { PropsWithChildren, ReactNode } from 'react';
import {
    Modal,
    Text,
    View,
    type ModalProps,
    type ScrollViewProps,
    type StyleProp,
    type TextStyle,
    type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export type FormSheetProps = PropsWithChildren<{
    title: string;
    onClose: () => void;
    busy?: boolean;
    modalProps?: Omit<
        ModalProps,
        | 'visible'
        | 'transparent'
        | 'animationType'
        | 'children'
        | 'onRequestClose'
    >;
    contentContainerStyle?: ScrollViewProps['contentContainerStyle'];
    headerStyle?: StyleProp<ViewStyle>;
    titleStyle?: StyleProp<TextStyle>;
    headerLeading?: ReactNode;
    fixedHeight?: ViewStyle['height'];
    footer?: ReactNode;
}>;

/** Existing measured keyboard host; no second keyboard avoidance layer or dismissal policy. */
export default function FormSheet({
    title,
    onClose,
    busy,
    children,
    modalProps,
    contentContainerStyle,
    headerStyle,
    titleStyle,
    headerLeading,
    fixedHeight,
    footer,
}: FormSheetProps) {
    const insets = useSafeAreaInsets();
    return (
        <Modal
            {...modalProps}
            visible
            transparent
            animationType="slide"
            onRequestClose={() => {
                if (!busy) onClose();
            }}
        >
            <View
                style={{
                    flex: 1,
                    justifyContent: 'flex-end',
                    backgroundColor: colors.scrim,
                    paddingTop: insets.top + DormlySpacing[16],
                    paddingLeft: insets.left,
                    paddingRight: insets.right,
                }}
            >
                <View
                    accessibilityViewIsModal
                    style={{
                        maxHeight: '90%',
                        height: fixedHeight,
                        flexShrink: 1,
                        backgroundColor: colors.surface.default,
                        borderTopLeftRadius: DormlyRadius.modal,
                        borderTopRightRadius: DormlyRadius.modal,
                        paddingHorizontal: DormlySpacing[16],
                        paddingTop: DormlySpacing[16],
                    }}
                >
                    <View
                        style={[
                            {
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: DormlySpacing[12],
                                marginBottom: DormlySpacing[16],
                            },
                            headerStyle,
                        ]}
                    >
                        {headerLeading}
                        <Text
                            accessibilityRole="header"
                            style={[
                                DormlyTypography.detailTitle,
                                {
                                    color: colors.text.primary,
                                    flex: 1,
                                    minWidth: 0,
                                },
                                titleStyle,
                            ]}
                        >
                            {title}
                        </Text>
                        <IconButton
                            accessibilityLabel={`Close ${title}`}
                            disabled={busy}
                            onPress={onClose}
                            icon={(color) => (
                                <Ionicons
                                    name="close"
                                    size={24}
                                    color={color}
                                />
                            )}
                        />
                    </View>
                    <KeyboardAwareScrollView
                        style={
                            fixedHeight === undefined
                                ? undefined
                                : { flex: 1, minHeight: 0 }
                        }
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={[
                            {
                                gap: DormlySpacing[16],
                                paddingBottom: footer
                                    ? DormlySpacing[16]
                                    : insets.bottom + DormlySpacing[16],
                            },
                            contentContainerStyle,
                        ]}
                    >
                        {children}
                    </KeyboardAwareScrollView>
                    {footer ? (
                        <View
                            style={{
                                paddingBottom:
                                    insets.bottom + DormlySpacing[12],
                                paddingTop: DormlySpacing[4],
                            }}
                        >
                            {footer}
                        </View>
                    ) : null}
                </View>
            </View>
        </Modal>
    );
}
