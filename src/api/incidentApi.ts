import { axiosClient } from './axiosClient';
import type { ApiResponse } from '@/types/api';
import type {
    IncidentCommand,
    IncidentDelivery,
    IncidentDetail,
    IncidentFilters,
    IncidentLink,
    IncidentMetric,
    IncidentMetricRecord,
    IncidentMetricsFilter,
    IncidentMetricsSummary,
    IncidentPage,
    IncidentPerson,
    IncidentPreview,
    OperatorIncidentSummary,
    OperatorIncidentUpdate,
    StudentIncidentDetail,
    StudentIncidentState,
    StudentIncidentSummary,
} from '@/types/incident';

const operator = '/api/incidents';
const student = '/api/users/me/incidents';
const resource = (id: string) => operator + '/' + encodeURIComponent(id);
async function read<T>(url: string, params?: object) {
    return (await axiosClient.get<ApiResponse<T>>(url, { params })).data.result;
}
const paging = (page: number) => ({ page, size: 20 });

export const getIncidentOwners = () =>
    read<IncidentPerson[]>(operator + '/owner-candidates');
export const getIncidents = (filters: IncidentFilters, page: number) =>
    read<IncidentPage<OperatorIncidentSummary>>(operator, {
        ...filters,
        ...paging(page),
    });
export const getIncident = (id: string) => read<IncidentDetail>(resource(id));
export const getIncidentUpdates = (id: string, page: number) =>
    read<IncidentPage<OperatorIncidentUpdate>>(
        resource(id) + '/updates',
        paging(page)
    );
export const getIncidentLinks = (id: string) =>
    read<IncidentLink[]>(resource(id) + '/ticket-links');
export const getIncidentDeliveries = (
    id: string,
    page: number,
    filters: {
        channel?: IncidentDelivery['channel'];
        status?: IncidentDelivery['status'];
        updateId?: string;
    }
) =>
    read<IncidentPage<IncidentDelivery>>(resource(id) + '/deliveries', {
        ...filters,
        ...paging(page),
    });
export const getMyIncidents = (state: StudentIncidentState, page: number) =>
    read<IncidentPage<StudentIncidentSummary>>(student, {
        state,
        ...paging(page),
    });
export const getMyIncident = (id: string) =>
    read<StudentIncidentDetail>(student + '/' + encodeURIComponent(id));
export const getIncidentMetrics = (filters: IncidentMetricsFilter) =>
    read<IncidentMetricsSummary>(operator + '/metrics', filters);
export const getIncidentMetricRecords = (
    filters: IncidentMetricsFilter,
    asOf: string,
    metric: IncidentMetric,
    page: number
) =>
    read<IncidentPage<IncidentMetricRecord>>(operator + '/metrics/records', {
        ...filters,
        asOf,
        metric,
        ...paging(page),
    });

export async function previewIncidentRecipients(areaNodeIds: string[]) {
    return (
        await axiosClient.post<ApiResponse<IncidentPreview>>(
            operator + '/recipient-preview',
            { areaNodeIds }
        )
    ).data.result;
}

export async function sendIncidentCommand(
    command: IncidentCommand,
    key: string
) {
    const config = { headers: { 'Idempotency-Key': key } };
    if (command.action === 'create') {
        return (
            await axiosClient.post<ApiResponse<IncidentDetail>>(
                operator,
                command.body,
                config
            )
        ).data.result;
    }
    const url = resource(command.id);
    switch (command.action) {
        case 'update':
            return (
                await axiosClient.post<ApiResponse<IncidentDetail>>(
                    url + '/updates',
                    command.body,
                    config
                )
            ).data.result;
        case 'status':
            return (
                await axiosClient.post<ApiResponse<IncidentDetail>>(
                    url + '/status',
                    command.body,
                    config
                )
            ).data.result;
        case 'areas':
            return (
                await axiosClient.put<ApiResponse<IncidentDetail>>(
                    url + '/areas',
                    command.body,
                    config
                )
            ).data.result;
        case 'details':
            return (
                await axiosClient.patch<ApiResponse<IncidentDetail>>(
                    url,
                    command.body,
                    config
                )
            ).data.result;
        case 'link':
            return (
                await axiosClient.post<ApiResponse<IncidentLink[]>>(
                    url + '/ticket-links',
                    command.body,
                    config
                )
            ).data.result;
        case 'unlink':
            return (
                await axiosClient.post<ApiResponse<IncidentLink[]>>(
                    url +
                        '/ticket-links/' +
                        encodeURIComponent(command.ticketId) +
                        '/unlink',
                    command.body,
                    config
                )
            ).data.result;
    }
}
