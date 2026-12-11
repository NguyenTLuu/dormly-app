import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import type { ApiResponse } from '@/services/api/api.types';
import { getResidentDirectory } from '@/features/residents/manager-resident.api';
import { getBuildingNodes } from '@/features/buildings/building-node.api';
import { getRoomAssignments } from '@/features/room-assignments/room-assignment.api';
import type { RoomAssignmentRecord } from '@/features/room-assignments/room-assignment.types';
import type { AdminInvoice, FeeCategory, PaymentConfirmation } from './invoice.types';
import { paymentInput } from './invoice-payment.utils';

export async function getAdminInvoices(): Promise<AdminInvoice[]> {
    const response =
        await axiosClient.get<ApiResponse<AdminInvoice[]>>('/api/invoices');
    return apiResult(response.data);
}

export async function getInvoiceDetail(id: string): Promise<AdminInvoice> {
    const response = await axiosClient.get<ApiResponse<AdminInvoice>>(
        `/api/invoices/${id}`
    );
    return apiResult(response.data);
}

export async function recordInvoicePayment(
    id: string,
    input: PaymentConfirmation
): Promise<AdminInvoice> {
    const response = await axiosClient.post<ApiResponse<AdminInvoice>>(
        `/api/invoices/${id}/confirm-payment`,
        paymentInput(input)
    );
    return apiResult(response.data);
}

export async function getInvoiceAssignmentOptions(): Promise<
    RoomAssignmentRecord[]
> {
    const [assignments, users, nodes] = await Promise.all([
        getRoomAssignments(),
        getResidentDirectory(),
        getBuildingNodes(),
    ]);
    const usersById = new Map(users.map((user) => [user.id, user]));
    const nodesById = new Map(nodes.map((node) => [node.id, node]));
    return assignments.map((assignment) => ({
        ...assignment,
        residentName:
            usersById.get(assignment.userId)?.fullName || assignment.userId,
        roomName:
            nodesById.get(assignment.roomNodeId)?.name || assignment.roomNodeId,
    }));
}

export async function createAdminInvoice(input: {
    roomAssignmentId: string;
    feeCategory: FeeCategory;
    amount: number;
    month: string;
    notes?: string;
}): Promise<void> {
    await axiosClient.post('/api/invoices', input);
}
