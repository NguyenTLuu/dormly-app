export interface AdminUser {
    id: string;
    email: string;
    fullName: string;
    avatar?: string | null;
    phoneNumber?: string | null;
    isActive: boolean;
    roles: string[];
    gender?: string | null;
    dateOfBirth?: string | null;
    createdAt?: string | null;
    updatedAt?: string | null;
}
