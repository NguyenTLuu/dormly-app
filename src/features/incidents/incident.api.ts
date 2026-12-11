import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import type { ApiResponse } from '@/services/api/api.types';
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
} from '@/features/incidents/incident.types';

const operator = '/api/incidents';
const student = '/api/users/me/incidents';
const resource = (id: string) => operator + '/' + encodeURIComponent(id);
async function read<T>(url: string, params?: object) {
    return apiResult((await axiosClient.get<ApiResponse<T>>(url, { params })).data);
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
    return apiResult((
        await axiosClient.post<ApiResponse<IncidentPreview>>(
            operator + '/recipient-preview',
            { areaNodeIds }
        )
    ).data);
}

export async function sendIncidentCommand(
    command: IncidentCommand,
    key: string
) {
    const config = { headers: { 'Idempotency-Key': key } };
    if (command.action === 'create') {
        return apiResult((
            await axiosClient.post<ApiResponse<IncidentDetail>>(
                operator,
                command.body,
                config
            )
        ).data);
    }
    const url = resource(command.id);
    switch (command.action) {
        case 'update':
            return apiResult((
                await axiosClient.post<ApiResponse<IncidentDetail>>(
                    url + '/updates',
                    command.body,
                    config
                )
            ).data);
        case 'status':
            return apiResult((
                await axiosClient.post<ApiResponse<IncidentDetail>>(
                    url + '/status',
                    command.body,
                    config
                )
            ).data);
        case 'areas':
            return apiResult((
                await axiosClient.put<ApiResponse<IncidentDetail>>(
                    url + '/areas',
                    command.body,
                    config
                )
            ).data);
        case 'details':
            return apiResult((
                await axiosClient.patch<ApiResponse<IncidentDetail>>(
                    url,
                    command.body,
                    config
                )
            ).data);
        case 'link':
            return apiResult((
                await axiosClient.post<ApiResponse<IncidentLink[]>>(
                    url + '/ticket-links',
                    command.body,
                    config
                )
            ).data);
        case 'unlink':
            return apiResult((
                await axiosClient.post<ApiResponse<IncidentLink[]>>(
                    url +
                        '/ticket-links/' +
                        encodeURIComponent(command.ticketId) +
                        '/unlink',
                    command.body,
                    config
                )
            ).data);
    }
}
