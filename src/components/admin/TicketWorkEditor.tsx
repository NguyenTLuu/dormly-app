import TicketWorkflowPanel from '@/components/ticket-workflow/TicketWorkflowPanel';
import type { AdminTicketDetail } from '@/types/admin';
export default function TicketWorkEditor({
    ticket,
    onSaved,
}: {
    ticket: AdminTicketDetail;
    onSaved: () => unknown | Promise<unknown>;
}) {
    return (
        <TicketWorkflowPanel
            presentation="manager"
            ticket={ticket}
            onChanged={onSaved}
        />
    );
}
