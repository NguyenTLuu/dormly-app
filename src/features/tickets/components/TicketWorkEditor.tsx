import TicketWorkflowPanel from '@/features/tickets/components/TicketWorkflowPanel';
import type { AdminTicketDetail } from '@/features/tickets/operator-ticket.types';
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
