# Hợp đồng API Dormly

Đối chiếu HTTP method, tham số và body trong các module API của `src/features/` với controller và DTO của backend. Dùng thêm `SecurityConfig`, service và integration test để xác minh quyền truy cập. Backend mặc định từ chối route không khớp matcher.

| Chủ sở hữu đề xuất | Endpoint / hành vi cần giữ |
| --- | --- |
| Auth | `/api/v1/auth` login, register, refresh, logout, forgot password và `/api/request-code`. Giữ cookie refresh, Bearer access, mã request, lỗi validation và refresh single-flight. |
| Account, Settings | Profile cá nhân, academic, giấy tờ multipart và đổi mật khẩu. Manager self-service tại `/api/users/me`. Luồng đổi mật khẩu Student/Operations dùng hai entry và giữ back. |
| Users | `/api/users`, `PATCH /api/users/toggle/{id}`, roles/permissions/navigations và `/api/audit-logs`. Activity Log giữ tham số phân trang/lọc hiện tại. |
| Residents | `GET /api/residents`, học vụ và giấy tờ theo user, document review và file riêng tư. Giữ mapper phân biệt resident directory và account registry. |
| Buildings, Rooms, Room Assignments | `/api/building-nodes`, `/api/node-types`, `/api/room-assignments`, assign-auto, assign-manual, move-out. `/api/users/me/current-room`, room history và roommates giữ selector của phiên. Phân phòng và status/lịch sử dùng contract sau các migration room assignments và recount. |
| Tickets | `/api/users/me/tickets`, `/api/tickets`, history, reopen, comments, attachments và `/api/tickets/metrics`. Giữ dạng paged, multipart parts, visibility, `allowedActions`, `expectedVersion`, idempotency và download authenticated. `TicketDetailResponseDto` mang allowed actions; `TicketReadService` lấy từ action policy. |
| Incidents | `/api/incidents`, `/api/users/me/incidents`, metrics, owner candidates, updates, linked tickets, delivery. Giữ `Idempotency-Key`, `expectedVersion`, lỗi conflict và command replay. `IncidentService` kiểm version/giao dịch, `IncidentAudience` và migration snapshot giữ tính nhất quán với inbox. |
| Transfers | `/api/transfer-request`, status và execute theo controller. `TransferRequestResponseDto.executionStatus` tách kết quả thực thi với kết quả review. Migration `track_transfer_execution` và test execution mô tả các trạng thái retry. |
| Invoices | `/api/invoices`, detail và confirm-payment, cùng `/api/users/me/invoices`. `InvoiceAccessPolicy` và `InvoiceService` kiểm owner/operator. Giữ payload payment/evidence và response sau confirm theo migration payment confirmation. Student payment là demo. |
| Announcements | `/api/announcements` cho list/detail và operator mutations. Giữ giới hạn action hiện trên frontend. `getPublicAnnouncements` là tên wrapper, vẫn dùng client và quyền theo backend. |
| Notifications | `/api/notifications` send/multi/logs, `/api/users/me/notifications` inbox paged và trạng thái incident đã đọc. Một số operator response là Map hoặc Page trực tiếp. STOMP dùng `/user/queue/notifications`, notification read local theo account cho mục thường. |
| Dashboard, Reports | `/api/analytics/overview`, residents và operations. Dashboard tổng hợp các endpoint ticket/users/invoice/announcement hiện hành. Giữ kỳ thời gian, unit và cách tính KPI. |

`ApiResponse<T>.result` là pattern phổ biến. Giữ các endpoint trả Page trực tiếp, binary/file response, No Content hoặc Map nếu có. Khi tách `adminApi.ts`, chuyển export theo bảng trên, giữ pagination của `getAdminTickets`, multipart của `addAdminTicketComment` và lỗi Axios. `studentServicesApi.ts` có invoices và announcements. Dời call sang hai feature cùng consumers, giữ hook tổng hợp cho màn Services đến khi P6 migrate khóa. Audit log hiện đi qua `operationalInsightsApi.ts` và có thể tách sang Users khi dời Activity Log.

Bằng chứng contract đến từ controller, DTO, policy, service, migration và nội dung các test tương ứng. Các bảng cú pháp nhận diện là mốc audit, cần đối chiếu dynamic URL, status code, defaults và mapping field trực tiếp khi sửa mỗi endpoint. Phase 0 không gọi API live và không chạy suite backend.
