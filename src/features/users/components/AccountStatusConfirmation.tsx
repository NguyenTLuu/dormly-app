import { ManagementConfirm } from '@/components/forms/ManagementFormControls';
import type { AdminUser } from '@/features/users/admin-user.types';
import { toast } from 'sonner-native';

export default function AccountStatusConfirmation({
    account,
    currentStatus,
    busy,
    onConfirm,
    onCancel,
}: {
    account: Pick<AdminUser, 'fullName' | 'email' | 'isActive'>;
    currentStatus: boolean | undefined;
    busy: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}) {
    const name = account.fullName || account.email;
    return (
        <ManagementConfirm
            variant="everyday"
            colorFamily={account.isActive ? 'red' : 'green'}
            title={account.isActive ? 'Deactivate account?' : 'Activate account?'}
            message={
                account.isActive
                    ? `${name} will no longer be able to sign in.`
                    : `${name} will be able to sign in.`
            }
            destructive={account.isActive}
            busy={busy}
            onConfirm={() => {
                if (busy) return;
                if (currentStatus !== account.isActive) {
                    onCancel();
                    toast.error('Account status changed. Review the account and try again.');
                    return;
                }
                onConfirm();
            }}
            onCancel={onCancel}
        />
    );
}
