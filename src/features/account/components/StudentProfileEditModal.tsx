import { DormlyInput } from '@/theme/theme';
import { LabeledButton } from '@/components/ui/ActionButton';
import { Ionicons } from '@expo/vector-icons';
import React, { useRef } from 'react';
import { KeyboardAwareScrollView as ScrollView } from '@/components/forms/KeyboardAwareScrollView';
import {
    Keyboard,
    Modal,
    Text,
    TextInput,
    TouchableOpacity,
    type TextInputInstance,
    View,
    useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { toast } from 'sonner-native';
import { birthDateInput } from '@/features/account/student-contact.utils';
import { dateInputError, formatDateInput } from '@/utils/date-time-input';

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
    const emailInput = useRef<TextInputInstance>(null);
    const phoneInput = useRef<TextInputInstance>(null);
    const birthInput = useRef<TextInputInstance>(null);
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
        >
            <View className="flex-1 justify-end bg-black/45">
                <View
                    className="bg-[#F4FAFD] rounded-t-[32px] overflow-hidden"
                    style={{
                        maxHeight: Math.max(0, window.height - insets.top - 16),
                        flexShrink: 1,
                    }}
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
                        style={{ flexShrink: 1 }}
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
                                returnKeyType="done"
                                onSubmitEditing={() => Keyboard.dismiss()}
                                editable={!pending}
                                label="Date of birth"
                                icon="calendar-outline"
                                value={form.dob}
                                placeholder="DD/MM/YYYY"
                                keyboardType="number-pad"
                                error={dateInputError(form.dob)}
                                isLast
                                onChangeText={(dob) =>
                                    onChange({ ...form, dob: formatDateInput(dob) })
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
                            <LabeledButton
                                size="form"
                                layoutClassName="flex-1 mr-2"
                                colorStyle="outline"
                                colorFamily="slate"
                                onPress={close}
                                className="items-center"
                            >
                                {({ label: renderLabel }) => (
                                    <>{renderLabel({ children: <>Cancel</> })}</>
                                )}
                            </LabeledButton>
                            <LabeledButton
                                size="form"
                                layoutClassName="flex-1 ml-2"
                                colorStyle="primary"
                                colorFamily="blue"
                                onPress={handleSave}
                                disabled={pending}
                                className="items-center"
                            >
                                {({ label: renderLabel }) => (
                                    <>
                                        {renderLabel({
                                            children: pending ? 'Saving...' : 'Save changes',
                                        })}
                                    </>
                                )}
                            </LabeledButton>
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
    error?: string;
};

const ProfileInput = React.forwardRef<TextInputInstance, ProfileInputProps>(
    function ProfileInput({ label, icon, isLast = false, error, ...props }, ref) {
        return (
            <View className={isLast ? '' : 'mb-4'}>
                <Text className="text-[#475569] text-xs font-bold mb-2">
                    {label}
                </Text>
                <View className="flex-row items-center bg-slate-50 border border-slate-200 dormly-input-frame dormly-input-icon-row">
                    <Ionicons name={icon} size={DormlyInput.iconSize} color="#2563EB" />
                    <TextInput
                        {...props}
                        ref={ref}
                        accessibilityLabel={label}
                        placeholderTextColor="#94A3B8"
                        className="flex-1 text-[#1E293B] dormly-input-text"
                    />
                </View>
                {error ? <Text accessibilityRole="alert" className="mt-1 text-xs text-red-700">{error}</Text> : null}
            </View>
        );
    }
);
