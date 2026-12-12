import { IconButton } from '@/components/ui/ActionButton';
import { KeyboardAwareScrollView } from '@/components/forms/KeyboardAwareScrollView';
import {
    DormlyColors as colors,
    DormlyRadius,
    DormlySpacing,
    DormlyTypography,
    type ButtonColorFamily,
} from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import type { PropsWithChildren, ReactNode } from 'react';
import {
    Modal,
    Platform,
    Text,
    View,
    type ModalProps,
    type ScrollViewProps,
    type StyleProp,
    type TextStyle,
    type ViewStyle,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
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
    closeColorFamily?: ButtonColorFamily;
    fixedHeight?: ViewStyle['height'];
    avoidKeyboard?: boolean;
    footer?: ReactNode;
}>;

/** The scroll host follows the focused input. An opted-in iOS sheet can also lift its fixed footer. */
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
    closeColorFamily,
    fixedHeight,
    avoidKeyboard,
    footer,
}: FormSheetProps) {
    const insets = useSafeAreaInsets();
    const liftSheet = avoidKeyboard && Platform.OS === 'ios';
    const SheetViewport = liftSheet ? KeyboardAvoidingView : View;
    const closeColors = closeColorFamily
        ? { colorStyle: 'ghost' as const, colorFamily: closeColorFamily }
        : { colorStyle: undefined, colorFamily: undefined };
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
            <SheetViewport
                {...(liftSheet ? { behavior: 'height' as const, automaticOffset: true } : {})}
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
                            {...closeColors}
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
            </SheetViewport>
        </Modal>
    );
}
