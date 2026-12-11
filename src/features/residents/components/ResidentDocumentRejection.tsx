import { LabeledButton } from '@/components/ui/ActionButton';
import { KeyboardAwareScrollView as ScrollView } from '@/components/forms/KeyboardAwareScrollView';
import type { ResidentDocumentItem } from '@/features/residents/manager-resident.types';
import { useState } from 'react';
import { Modal, Text, TextInput, View } from 'react-native';

export function RejectDocumentModal({
    document,
    busy,
    onClose,
    onConfirm,
}: {
    document: ResidentDocumentItem | null;
    busy: boolean;
    onClose: () => void;
    onConfirm: (reason: string) => void;
}) {
    const [reason, setReason] = useState('');
    return (
        <Modal
            visible={Boolean(document)}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View className="flex-1 bg-slate-900/40 items-center justify-center px-6">
                <ScrollView
                    className="bg-white rounded-3xl w-full max-h-[90%]"
                    contentContainerStyle={{ padding: 20 }}
                >
                    <Text className="text-[#1E293B] text-lg font-bold">
                        Reject document
                    </Text>
                    <Text className="text-[#64748B] text-sm mt-1">
                        Give {document?.residentName || 'this resident'} a
                        reason for replacing the file.
                    </Text>
                    <TextInput
                        value={reason}
                        onChangeText={setReason}
                        placeholder="Rejection reason"
                        placeholderTextColor="#94A3B8"
                        multiline
                        className="mt-4 min-h-24 bg-slate-50 border border-slate-200 px-3 text-[#1E293B] dormly-input-text rounded-dormly-input"
                        textAlignVertical="top"
                    />
                    <View className="flex-row gap-3 mt-4">
                        <LabeledButton
                            colorStyle="outline"
                            colorFamily="slate"
                            size="form"
                            layoutClassName="flex-1"
                            onPress={() => {
                                setReason('');
                                onClose();
                            }}
                            className="items-center"
                        >
                            {({ label: renderLabel }) => (
                                <>{renderLabel({ children: <>Cancel</> })}</>
                            )}
                        </LabeledButton>
                        <LabeledButton
                            colorStyle="primary"
                            colorFamily="red"
                            size="standard"
                            layoutClassName="flex-1"
                            disabled={busy || !reason.trim()}
                            onPress={() => {
                                onConfirm(reason.trim());
                                setReason('');
                            }}
                            className="items-center"
                        >
                            {({ label: renderLabel }) => (
                                <>{renderLabel({ children: <>Reject</> })}</>
                            )}
                        </LabeledButton>
                    </View>
                </ScrollView>
            </View>
        </Modal>
    );
}
