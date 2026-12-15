import { LabeledButton } from '@/components/ui/ActionButton';
import { monthInputFromIso, monthInputToIso } from '@/utils/date-time-input';
import { formatVnd, serviceLabel } from '@/features/account/student-services.utils';
import { invoiceDate } from '@/features/invoices/invoice-management.utils';
import { KeyboardAwareScrollView as ScrollView } from '@/components/forms/KeyboardAwareScrollView';
import type { RoomAssignmentRecord } from '@/features/room-assignments/room-assignment.types';
import type { FeeCategory } from '@/features/invoices/invoice.types';
import { Ionicons } from '@expo/vector-icons';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
const feeCategories: FeeCategory[] = [
    'ROOM_RENT',
    'ELECTRICITY',
    'WATER',
    'SERVICE',
    'OTHER',
];
export default function InvoiceCreateForm({
    assignments,
    selectedAssignment,
    category,
    amount,
    month,
    notes,
    pending,
    onAssignment,
    onCategory,
    onAmount,
    onMonth,
    onNotes,
    onSubmit,
}: {
    assignments: RoomAssignmentRecord[];
    selectedAssignment: string;
    category: FeeCategory;
    amount: string;
    month: string;
    notes: string;
    pending: boolean;
    onAssignment: (value: string) => void;
    onCategory: (value: FeeCategory) => void;
    onAmount: (value: string) => void;
    onMonth: (value: string) => void;
    onNotes: (value: string) => void;
    onSubmit: () => void;
}) {
    return (
        <View className="bg-white border border-slate-100 rounded-2xl p-4 mb-5">
            <View className="flex-row items-center mb-3">
                <View className="w-10 h-10 rounded-full bg-blue-50 items-center justify-center">
                    <Ionicons
                        name="document-text-outline"
                        size={21}
                        color="#2563EB"
                    />
                </View>
                <View className="ml-3">
                    <Text className="text-[#1E293B] font-bold text-base">
                        Create invoice
                    </Text>
                    <Text className="text-[#64748B] text-xs mt-1">
                        Generate a billing record
                    </Text>
                </View>
            </View>
            <Text className="text-[#1E293B] text-xs font-bold">
                Resident / room assignment
            </Text>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="mt-2"
            >
                <View className="flex-row gap-2">
                    {assignments.map((assignment) => (
                        <TouchableOpacity
                            key={assignment.id}
                            disabled={pending}
                            accessibilityRole="radio"
                            accessibilityState={{
                                selected: selectedAssignment === assignment.id,
                            }}
                            onPress={() => onAssignment(assignment.id)}
                            className={`w-48 rounded-xl p-3 ${selectedAssignment === assignment.id ? 'bg-blue-600' : 'bg-slate-100'}`}
                        >
                            <Text
                                className={`text-xs font-bold ${selectedAssignment === assignment.id ? 'text-white' : 'text-slate-700'}`}
                            >
                                {assignment.residentName || 'Resident'}
                            </Text>
                            <Text
                                className={`text-[10px] mt-1 ${selectedAssignment === assignment.id ? 'text-blue-100' : 'text-slate-500'}`}
                            >
                                {assignment.roomName || 'Room'} Â·{' '}
                                {'From ' + invoiceDate(assignment.startDate)}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </ScrollView>
            {assignments.length === 0 ? (
                <Text className="text-slate-500 text-sm mt-2">
                    No room assignments available for billing.
                </Text>
            ) : null}
            <Text className="text-[#1E293B] text-xs font-bold mt-4">
                Amount (VND)
            </Text>
            <TextInput
                editable={!pending}
                accessibilityLabel="Invoice amount in VND"
                value={amount}
                onChangeText={onAmount}
                keyboardType="decimal-pad"
                placeholder="Amount in VND"
                placeholderTextColor="#94A3B8"
                className="bg-white border border-slate-200 px-3 mt-2 text-[#1E293B] dormly-input-text dormly-input-frame"
            />
            {amount &&
                Number.isFinite(Number(amount)) &&
                Number(amount) > 0 && (
                    <Text className="text-blue-700 text-sm mt-2">
                        {formatVnd(Number(amount))}
                    </Text>
                )}
            <Text className="text-[#1E293B] text-xs font-bold mt-4">
                Fee category
            </Text>
            <View className="flex-row flex-wrap gap-2 mt-2">
                {feeCategories.map((item) => (
                    <TouchableOpacity
                        key={item}
                        disabled={pending}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: category === item }}
                        onPress={() => onCategory(item)}
                        className={`px-3 py-3 min-h-11 rounded-xl ${category === item ? 'bg-blue-600' : 'bg-blue-50'}`}
                    >
                        <Text
                            className={`text-xs font-bold ${category === item ? 'text-white' : 'text-blue-700'}`}
                        >
                            {serviceLabel(item)}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>
            <View className="gap-4 mt-4">
                <View>
                    <Text className="text-[#1E293B] text-xs font-bold">
                        Month
                    </Text>
                    <TextInput
                        editable={!pending}
                        accessibilityLabel="Billing month"
                        value={monthInputFromIso(month)}
                        onChangeText={(value) => onMonth(monthInputToIso(value))}
                        placeholder="MM/YYYY"
                        keyboardType="number-pad"
                        placeholderTextColor="#94A3B8"
                        className="bg-white border border-slate-200 px-3 mt-2 text-[#1E293B] dormly-input-text dormly-input-frame"
                    />
                    {month.length === 7 && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? (
                        <Text accessibilityRole="alert" className="mt-1 text-xs text-red-700">
                            Enter a month from 01 to 12.
                        </Text>
                    ) : null}
                </View>
                <View>
                    <Text className="text-[#1E293B] text-xs font-bold">
                        Notes
                    </Text>
                    <TextInput
                        editable={!pending}
                        accessibilityLabel="Invoice notes"
                        multiline
                        textAlignVertical="top"
                        value={notes}
                        onChangeText={onNotes}
                        placeholder="Optional"
                        placeholderTextColor="#94A3B8"
                        className="bg-white border border-slate-200 px-3 mt-2 text-[#1E293B] dormly-input-text dormly-input-frame"
                    />
                </View>
            </View>
            <LabeledButton
                colorStyle="primary"
                colorFamily="blue"
                size="form"
                layoutClassName="mt-4"
                disabled={pending || !selectedAssignment}
                onPress={onSubmit}
                className="items-center"
            >
                {({ label: renderLabel }) => (
                    <>
                        {renderLabel({
                            children: pending ? 'Generating...' : 'Create invoice',
                        })}
                    </>
                )}
            </LabeledButton>
        </View>
    );
}
