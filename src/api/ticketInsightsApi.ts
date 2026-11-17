import { axiosClient } from './axiosClient';
import type { ApiResponse } from '@/types/api';

import type {
    MetricsFilter,
    MetricsResponse,
    MetricRecord,
    TicketMetric,
} from '@/types/ticketInsights';
export async function getTicketMetrics(
    filter: MetricsFilter
): Promise<MetricsResponse> {
    const { data } = await axiosClient.get<ApiResponse<MetricsResponse>>(
        '/api/tickets/metrics',
        { params: { ...filter, cohort: 'LIVE' } }
    );
    return data.result;
}
export async function getMetricRecords(
    filter: MetricsFilter,
    metric: TicketMetric,
    page: number
) {
    const { data } = await axiosClient.get<
        ApiResponse<{ content: MetricRecord[]; number: number; last: boolean }>
    >('/api/tickets/metrics/records', {
        params: { ...filter, cohort: 'LIVE', metric, page, size: 20 },
    });
    return data.result;
}
