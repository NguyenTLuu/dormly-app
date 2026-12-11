export interface AdminAnnouncement {
    id: string;
    title: string;
    content: string;
    priority: string;
    author: string;
    createdAt?: string | null;
}
