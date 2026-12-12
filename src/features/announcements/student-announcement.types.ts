export interface StudentAnnouncement {
    id: string;
    title: string;
    content: string;
    priority: string;
    author?: string | null;
    createdAt?: string | null;
}
