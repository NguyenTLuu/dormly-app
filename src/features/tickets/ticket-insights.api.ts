import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import type { ApiResponse } from '@/services/api/api.types';

import type {
    MetricsFilter,
    MetricsResponse,
    MetricRecord,
    TicketMetric,
} from '@/features/tickets/ticket-insights.types';
export async function getTicketMetrics(
    filter: MetricsFilter
): Promise<MetricsResponse> {
    const { data } = await axiosClient.get<ApiResponse<MetricsResponse>>(
        '/api/tickets/metrics',
        { params: { cohort: 'LIVE', ...filter } }
    );
    return apiResult(data);
}
export async function getMetricRecords(
    filter: MetricsFilter,
    metric: TicketMetric,
    page: number,
    asOf: string
) {
    const { data } = await axiosClient.get<
        ApiResponse<{ content: MetricRecord[]; number: number; last: boolean }>
    >('/api/tickets/metrics/records', {
        params: { cohort: 'LIVE', ...filter, asOf, metric, page, size: 20 },
    });
    return apiResult(data);
}
