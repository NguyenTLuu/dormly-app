import { residentKeys } from '@/features/residents/residents.keys';
import { userKeys } from '@/features/users/users.keys';
import { updateResidentContact } from '@/features/residents/resident-profile.api';
import { useRefreshRoomManagement } from '@/features/rooms/hooks/useRoomManagement';
import type { AdminUser } from '@/features/users/admin-user.types';
import { dateInputError, dateInputFromIso, isoDateInputProps } from '@/utils/date-time-input';
import {
    profileBirthDate,
    residentContactError,
} from '@/features/residents/resident-profile.utils';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner-native';
import { ManagementInput } from '@/components/forms/ManagementFormControls';
import {
    editorBody,
    editorInput,
    RoomEditorNote,
    RoomEditorSection,
    RoomEditorSheet,
} from '@/features/rooms/components/RoomEditorPresentation';
import { managementError } from '@/features/rooms/components/managementError';

export default function ResidentContactEditor({
    user,
    onClose,
}: {
    user: AdminUser;
    onClose: () => void;
}) {
    const [name, setName] = useState(user.fullName || '');
    const [phone, setPhone] = useState(user.phoneNumber || '');
    const [birthDate, setBirthDate] = useState(
        user.dateOfBirth?.slice(0, 10) || ''
    );
    const queryClient = useQueryClient();
    const refreshRooms = useRefreshRoomManagement();
    const mutation = useMutation({
        mutationFn: () =>
            updateResidentContact(user.id, {
                fullName: name.trim(),
                ...(phone.trim() ? { phoneNumber: phone.trim() } : {}),
                ...(birthDate.trim()
                    ? { dateOfBirth: profileBirthDate(birthDate.trim())! }
                    : {}),
            }),
        onSuccess: async () => {
            await Promise.all([
                refreshRooms(),
                queryClient.invalidateQueries({
                    queryKey: residentKeys.directoryRoot,
                }),
                queryClient.invalidateQueries({
                    queryKey: residentKeys.documentsRoot,
                }),
                queryClient.invalidateQueries({ queryKey: userKeys.adminRegistryRoot }),
            ]);
            toast.success('Resident contact updated');
            onClose();
        },
        onError: (error) =>
            toast.error(
                managementError(error, 'Could not update resident contact')
            ),
    });
    const submit = () => {
        const error = residentContactError(
            name,
            phone,
            birthDate,
            Boolean(user.phoneNumber),
            Boolean(user.dateOfBirth)
        );
        if (error) return toast.error(error);
        mutation.mutate();
    };
    const inputPresentation = {
        variant: 'everyday' as const,
        focusAppearance: 'border' as const,
        disabled: mutation.isPending,
        labelStyle: editorBody,
        style: editorInput,
    };
    return (
        <RoomEditorSheet
            title="Edit resident contact"
            icon="create-outline"
            onClose={onClose}
            busy={mutation.isPending}
            action={{
                label: mutation.isPending ? 'Saving…' : 'Save contact',
                onPress: submit,
            }}
        >
            <RoomEditorNote>{user.email}</RoomEditorNote>
            <RoomEditorSection title="Contact details" icon="person-outline">
                <ManagementInput
                    {...inputPresentation}
                    label="Full name"
                    value={name}
                    onChangeText={setName}
                />
                <ManagementInput
                    {...inputPresentation}
                    label="Phone number"
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                />
                <ManagementInput
                    {...inputPresentation}
                    label="Birth date"
                    {...isoDateInputProps(birthDate, setBirthDate)}
                    error={dateInputError(dateInputFromIso(birthDate))}
                    autoCapitalize="none"
                />
            </RoomEditorSection>
        </RoomEditorSheet>
    );
}
