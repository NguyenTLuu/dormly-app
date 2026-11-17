import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    Keyboard,
    Modal,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    type KeyboardEvent,
    type ScrollViewInstance,
    type TextInputInstance,
    View,
    useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { toast } from 'sonner-native';
import { birthDateInput } from '@/utils/student-contact';

export interface StudentProfileForm {
    fullName: string;
    studentId: string;
    email: string;
    phone: string;
    dob: string;
    major: string;
}

interface StudentProfileEditModalProps {
    visible: boolean;
    form: StudentProfileForm;
    onChange: (form: StudentProfileForm) => void;
    onClose: () => void;
    onSave: () => void;
    pending?: boolean;
}

export default function StudentProfileEditModal({
    visible,
    form,
    onChange,
    onClose,
    onSave,
    pending = false,
}: StudentProfileEditModalProps) {
    const insets = useSafeAreaInsets();
    const window = useWindowDimensions();
    const viewport = useRef<React.ComponentRef<typeof View>>(null);
    const keyboardTop = useRef<number | null>(null);
    const [keyboardOverlap, setKeyboardOverlap] = useState(0);
    const measureKeyboardOverlap = useCallback(() => {
        viewport.current?.measureInWindow((_x, y, _width, height) => {
            setKeyboardOverlap(keyboardTop.current === null
                ? 0 : Math.max(0, y + height - keyboardTop.current));
        });
    }, []);
    const scroll = useRef<ScrollViewInstance>(null);
    const emailInput = useRef<TextInputInstance>(null);
    const phoneInput = useRef<TextInputInstance>(null);
    const birthInput = useRef<TextInputInstance>(null);
    const focused = useRef<TextInputInstance | null>(null);
    const frame = useRef<number | null>(null);
    const revealFocusedInput = useCallback(() => {
        if (frame.current !== null) cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => {
            frame.current = null;
            if (focused.current)
                scroll.current?.scrollResponderScrollNativeHandleToKeyboard(
                    focused.current,
                    24,
                    true
                );
        });
    }, []);
    useEffect(() => {
        if (!visible) return;
        const show = (event: KeyboardEvent) => {
            keyboardTop.current = event.endCoordinates.screenY;
            measureKeyboardOverlap();
            revealFocusedInput();
        };
        const hide = () => {
            keyboardTop.current = null;
            setKeyboardOverlap(0);
        };
        const subscriptions = [
            Keyboard.addListener('keyboardDidShow', show),
            Keyboard.addListener('keyboardWillChangeFrame', show),
            Keyboard.addListener('keyboardDidHide', hide),
        ];
        return () => {
            subscriptions.forEach(subscription => subscription.remove());
            keyboardTop.current = null;
            setKeyboardOverlap(0);
            if (frame.current !== null) cancelAnimationFrame(frame.current);
            focused.current = null;
        };
    }, [visible, revealFocusedInput, measureKeyboardOverlap]);
    const focusField = (input: TextInputInstance | null) => {
        focused.current = input;
        revealFocusedInput();
    };
    const close = () => {
        Keyboard.dismiss();
        onClose();
    };

    const handleSave = () => {
        if (pending) return;
        if (!form.email.trim() || !form.phone.trim() || !form.dob.trim()) {
            toast.error('Complete all personal information fields');
            return;
        }
        try {
            birthDateInput(form.dob);
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : 'Check your birth date.'
            );
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
            toast.error('Enter a valid email address.');
            return;
        }
        onSave();
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent
            statusBarTranslucent
            onRequestClose={close}
            onShow={measureKeyboardOverlap}
        >
            <View
                ref={viewport}
                collapsable={false}
                onLayout={measureKeyboardOverlap}
                className="flex-1 justify-end bg-black/45"
                style={{ paddingBottom: keyboardOverlap }}
            >
                <View
                    className="bg-[#F4FAFD] rounded-t-[32px] overflow-hidden"
                    style={{ maxHeight: Math.max(0, window.height - keyboardOverlap - insets.top - 16), flexShrink: 1 }}
                    onLayout={revealFocusedInput}
                >
                    <View className="items-center pt-2">
                        <View className="w-10 h-1.5 rounded-full bg-slate-300" />
                    </View>
                    <View className="px-5 pt-4 pb-4 flex-row items-center">
                        <View className="w-11 h-11 rounded-2xl bg-blue-100 items-center justify-center">
                            <Ionicons
                                name="person-outline"
                                size={22}
                                color="#2563EB"
                            />
                        </View>
                        <View className="ml-3 flex-1">
                            <Text className="text-[#1E293B] text-xl font-bold">
                                Edit personal info
                            </Text>
                            <Text className="text-[#64748B] text-xs font-medium mt-0.5">
                                Keep your contact details up to date
                            </Text>
                        </View>
                        <TouchableOpacity
                            activeOpacity={0.7}
                            onPress={close}
                            accessibilityRole="button"
                            accessibilityLabel="Close personal information editor"
                            className="w-10 h-10 rounded-full bg-white items-center justify-center"
                        >
                            <Ionicons name="close" size={20} color="#64748B" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView
                        ref={scroll}
                        style={{ flexShrink: 1 }}
                        onLayout={revealFocusedInput}
                        keyboardShouldPersistTaps="handled"
                        keyboardDismissMode="on-drag"
                        automaticallyAdjustKeyboardInsets={false}
                        automaticallyAdjustContentInsets={false}
                        contentInsetAdjustmentBehavior="never"
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{
                            paddingHorizontal: 16,
                            paddingBottom: Math.max(insets.bottom, 16) + 24,
                        }}
                    >
                        <View className="bg-blue-600 rounded-3xl p-4 flex-row items-center">
                            <View className="w-12 h-12 rounded-2xl bg-white/15 items-center justify-center">
                                <Ionicons
                                    name="id-card-outline"
                                    size={23}
                                    color="white"
                                />
                            </View>
                            <View className="ml-3 flex-1">
                                <Text className="text-white text-base font-bold">
                                    {form.fullName}
                                </Text>
                                <Text className="text-blue-100 text-xs font-medium mt-1">
                                    {form.studentId} - {form.major}
                                </Text>
                            </View>
                        </View>

                        <View className="bg-white rounded-3xl p-4 border border-slate-100 shadow-xl mt-4">
                            <ProfileInput
                                ref={emailInput}
                                onFocus={() => focusField(emailInput.current)}
                                onBlur={() => {
                                    focused.current = null;
                                }}
                                returnKeyType="next"
                                submitBehavior="submit"
                                onSubmitEditing={() =>
                                    phoneInput.current?.focus()
                                }
                                editable={!pending}
                                label="Email address"
                                icon="mail-outline"
                                value={form.email}
                                keyboardType="email-address"
                                autoCapitalize="none"
                                onChangeText={(email) =>
                                    onChange({ ...form, email })
                                }
                            />
                            <ProfileInput
                                ref={phoneInput}
                                onFocus={() => focusField(phoneInput.current)}
                                onBlur={() => {
                                    focused.current = null;
                                }}
                                returnKeyType="next"
                                submitBehavior="submit"
                                onSubmitEditing={() =>
                                    birthInput.current?.focus()
                                }
                                editable={!pending}
                                label="Phone number"
                                icon="call-outline"
                                value={form.phone}
                                keyboardType="phone-pad"
                                onChangeText={(phone) =>
                                    onChange({ ...form, phone })
                                }
                            />
                            <ProfileInput
                                ref={birthInput}
                                onFocus={() => focusField(birthInput.current)}
                                onBlur={() => {
                                    focused.current = null;
                                }}
                                returnKeyType="done"
                                onSubmitEditing={() => Keyboard.dismiss()}
                                editable={!pending}
                                label="Date of birth"
                                icon="calendar-outline"
                                value={form.dob}
                                placeholder="DD/MM/YYYY"
                                isLast
                                onChangeText={(dob) =>
                                    onChange({ ...form, dob })
                                }
                            />
                        </View>

                        <View className="bg-amber-50 rounded-2xl p-3 flex-row items-start mt-4">
                            <Ionicons
                                name="information-circle-outline"
                                size={18}
                                color="#D97706"
                            />
                            <Text className="text-amber-700 text-xs font-medium leading-5 ml-2 flex-1">
                                Update your student ID and major in Student
                                profile &amp; preferences. Contact the dormitory
                                office to correct your name.
                                {'\n'}Changing your email will sign you out.
                                Sign in again with the new email.
                            </Text>
                        </View>

                        <View className="flex-row mt-5">
                            <TouchableOpacity
                                activeOpacity={0.75}
                                onPress={close}
                                className="flex-1 bg-white border border-slate-200 py-4 rounded-2xl items-center mr-2"
                            >
                                <Text className="text-[#64748B] font-bold">
                                    Cancel
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                activeOpacity={0.8}
                                onPress={handleSave}
                                disabled={pending}
                                className="flex-1 bg-blue-600 py-4 rounded-2xl items-center ml-2"
                            >
                                <Text className="text-white font-bold">
                                    {pending ? 'Saving...' : 'Save changes'}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

type ProfileInputProps = React.ComponentProps<typeof TextInput> & {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    isLast?: boolean;
};

const ProfileInput = React.forwardRef<TextInputInstance, ProfileInputProps>(
    function ProfileInput({ label, icon, isLast = false, ...props }, ref) {
        return (
            <View className={isLast ? '' : 'mb-4'}>
                <Text className="text-[#475569] text-xs font-bold mb-2">
                    {label}
                </Text>
                <View className="flex-row items-center bg-slate-50 border border-slate-100 rounded-2xl px-3">
                    <Ionicons name={icon} size={18} color="#2563EB" />
                    <TextInput
                        {...props}
                        ref={ref}
                        accessibilityLabel={label}
                        placeholderTextColor="#94A3B8"
                        className="flex-1 text-[#1E293B] text-sm py-3.5 ml-2"
                    />
                </View>
            </View>
        );
    }
);
