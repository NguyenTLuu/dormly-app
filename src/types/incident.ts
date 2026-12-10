export const incidentTypes = ['ELECTRICITY', 'WATER', 'WIFI'] as const;
export const incidentStatuses = [
    'INVESTIGATING',
    'IN_PROGRESS',
    'RESTORED',
    'CANCELLED',
] as const;
export const incidentSeverities = ['LOW', 'MEDIUM', 'HIGH'] as const;
export const deliveryChannels = ['IN_APP', 'EMAIL'] as const;
export const deliveryStatuses = [
    'PENDING',
    'SENDING',
    'SENT',
    'RETRY_SCHEDULED',
    'FAILED',
    'SKIPPED',
] as const;
export type IncidentType = (typeof incidentTypes)[number];
export type IncidentStatus = (typeof incidentStatuses)[number];
export type IncidentSeverity = (typeof incidentSeverities)[number];
export type IncidentAction =
    | 'POST_UPDATE'
    | 'ADD_INTERNAL_NOTE'
    | 'START_PROGRESS'
    | 'RESTORE'
    | 'CANCEL'
    | 'REOPEN'
    | 'CHANGE_AREAS'
    | 'EDIT_DETAILS'
    | 'LINK_TICKETS';
export type StudentIncidentState = 'ACTIVE' | 'ENDED';

export interface IncidentArea {
    nodeId: string;
    name: string;
    path: string[];
}
export interface IncidentPerson {
    id: string;
    fullName: string;
}
export interface LinkedIncident {
    id: string;
    code: string;
    title: string;
    status: IncidentStatus;
    nextUpdateDueAt?: string | null;
    estimatedRestoreAt?: string | null;
}
export interface IncidentSummary extends LinkedIncident {
    type: IncidentType;
    areas: IncidentArea[];
    updateOverdue: boolean;
}
export interface OperatorIncidentSummary extends IncidentSummary {
    severity: IncidentSeverity;
    owner: IncidentPerson;
    linkedTicketCount: number;
    createdAt: string;
}
export interface IncidentDetail extends OperatorIncidentSummary {
    version: number;
    allowedActions: IncidentAction[];
    needsReassignment: boolean;
    workaround?: string | null;
    detectedAt: string;
    restoredAt?: string | null;
    cancelledAt?: string | null;
    lastRecipientCount: number;
    replayed: boolean;
}
export interface StudentIncidentSummary extends IncidentSummary {
    affectsMyRoom: boolean;
}
export interface StudentIncidentDetail extends StudentIncidentSummary {
    severity: IncidentSeverity;
    contactName: string;
    workaround?: string | null;
    createdAt: string;
    restoredAt?: string | null;
    cancelledAt?: string | null;
    updates: PublicIncidentUpdate[];
    myLinkedTickets: { id: string; code: string; status: string }[];
}
export interface PublicIncidentUpdate {
    id: string;
    sequence: number;
    kind: string;
    message: string;
    toStatus?: IncidentStatus | null;
    occurredAt: string;
}
export interface OperatorIncidentUpdate extends PublicIncidentUpdate {
    visibility: 'PUBLIC' | 'INTERNAL';
    actor?: IncidentPerson | null;
    recipientCount: number;
}
export interface IncidentLink {
    ticketId: string;
    code: string;
    title: string;
    status: string;
}
export interface IncidentPreview {
    areas: IncidentArea[];
    roomCount: number;
    recipientCount: number;
}
export interface IncidentDelivery {
    userId: string;
    fullName: string;
    roomName?: string | null;
    updateSequence: number;
    channel: (typeof deliveryChannels)[number];
    status: (typeof deliveryStatuses)[number];
    attempts: number;
    lastError?: string | null;
    sentAt?: string | null;
}
export interface IncidentPage<T> {
    content: T[];
    last: boolean;
    number: number;
}
export interface IncidentFilters {
    status?: IncidentStatus;
    type?: IncidentType;
    areaNodeId?: string;
    ownerId?: string;
    updateOverdue?: boolean;
}
export interface IncidentSchedule {
    nextUpdateDueAt: string;
    estimatedRestoreAt: string | null;
    workaround: string | null;
}
export interface OpenIncident extends IncidentSchedule {
    type: IncidentType;
    severity: IncidentSeverity;
    title: string;
    ownerId: string;
    areaNodeIds: string[];
    detectedAt: string;
    message: string;
}
export type IncidentCommand =
    | { action: 'create'; body: OpenIncident }
    | {
          action: 'update';
          id: string;
          body: {
              expectedVersion: number;
              visibility: 'PUBLIC' | 'INTERNAL';
              message: string;
          } & Partial<IncidentSchedule>;
      }
    | {
          action: 'status';
          id: string;
          body: {
              expectedVersion: number;
              targetStatus: IncidentStatus;
              message: string;
          } & Partial<IncidentSchedule>;
      }
    | {
          action: 'areas';
          id: string;
          body: {
              expectedVersion: number;
              areaNodeIds: string[];
              message: string;
          } & IncidentSchedule;
      }
    | {
          action: 'details';
          id: string;
          body: {
              expectedVersion: number;
              title?: string;
              severity?: IncidentSeverity;
              ownerId?: string;
              reason: string;
          };
      }
    | { action: 'link'; id: string; body: { ticketIds: string[] } }
    | {
          action: 'unlink';
          id: string;
          ticketId: string;
          body: { reason: string };
      };

export interface IncidentMetricsFilter {
    from: string;
    to: string;
    type?: IncidentType;
    areaNodeId?: string;
}
export const incidentMetrics = {
    FIRST_NOTICE: 'Detection to first notice',
    CREATED_TO_FIRST_NOTICE: 'Creation to first notice',
    FIRST_TICKET_TO_NOTICE: 'First linked ticket to notice',
    UPDATE_PROMISES: 'Update promises',
    RESTORE: 'Detection to restoration',
} as const;
export type IncidentMetric = keyof typeof incidentMetrics;
export interface IncidentDuration {
    medianSeconds: number | null;
    sampleCount: number;
}
export interface IncidentMetricsSummary {
    asOf: string;
    incidentCount: number;
    cancelledCount: number;
    firstNotice: IncidentDuration;
    createdToFirstNotice: IncidentDuration;
    firstTicketToNotice: IncidentDuration;
    restore: IncidentDuration;
    updatePromises: {
        met: number;
        missed: number;
        eligibleCount: number;
        rate: number | null;
    };
    affectedResidentCount: number | null;
    affectedResidentSampleCount: number;
    notifiedResidentCount: number;
    readResidentCount: number;
    notices: { channel: string; status: string; count: number }[];
}
export interface IncidentMetricRecord {
    incidentId: string;
    code: string;
    status: string;
    updateId?: string | null;
    startAt?: string | null;
    endAt?: string | null;
    dueAt?: string | null;
    seconds?: number | null;
    included: boolean;
    reason?: string | null;
    affectedResidentCount?: number | null;
}
