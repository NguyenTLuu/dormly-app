# Bản đồ Expo Router sau Phase 7

Các màn vẫn triển khai trong `src/features`. Đường dẫn chính có tiền tố `/student`, `/operations` hoặc `/admin`. Cột URL cũ liệt kê deep link tương thích; tên group trong ngoặc có thể xuất hiện trong link cũ của Expo Router. Scheme app giữ `dormlyapp`.

## Entry, vùng và quyền

| URL | Quyền và đích |
| --- | --- |
| `/` | Guest vào `/login`. STAFF/ADMIN vào `/operations/dashboard`. USER vào `/student/home`. Nhiều role vẫn ưu tiên Operations. |
| `/login`, `/register`, `/forgot-pass` | Guest. Layout Auth giữ nguyên. |
| `/student` | USER. Chuyển đến Home. Các tab theo thứ tự Home, Room, Notification, Profile. |
| `/operations` | STAFF/ADMIN. Chuyển đến Dashboard. Các tab theo thứ tự Dashboard, Requests, Manage, Resident, Settings. |
| `/admin` | ADMIN. Chuyển đến Overview. Các tab theo thứ tự Overview, Users, Tickets, Invoices, Notices. |
| `/admin/system` | Cùng quyền vào stack với Operations. ADMIN dùng màn quản trị. STAFF nhận thông báo `Admin access required.` và query quản trị bị vô hiệu hóa. |

System Administration dùng group ẩn `(operator)` cho entry `/admin/system` để bảo toàn guard riêng của màn. Account Requests, Activity Log và Noticeboard Create vẫn dành ADMIN, kể cả URL cũ. [Quyền truy cập](ACCESS_CONTROL.md)

## Tương thích Dashboard

`/dashboard` có một route tương thích. ADMIN mở Admin Overview theo kết quả phân giải bare URL cũ. STAFF mở Operations Dashboard. `/(admin)/dashboard` trỏ Operations; `/(admin-console)/dashboard` trỏ Admin cho tài khoản có quyền. Hai bookmark có group được xử lý tại `+not-found.tsx` khi Expo Router nhận link đó, và qua hai trang chuyển hướng trong `public/` cho static web. Hai khu Dashboard chính có URL riêng.

Các tab cũ chuyển hướng sang tab chính tương ứng và giữ query. Các route chi tiết cũ tiếp tục mở cùng screen trong stack tương thích. Chúng giữ path params, query và guard của layout cũ. Legacy ticket kiểm UUID và phân loại ticket/transfer như trước, sau đó trỏ màn chuẩn hoặc Requests. Complaint tiếp tục chuyển về Issue.

## Bản đồ các màn

| URL cũ | URL chính | Tệp route chính |
| --- | --- | --- |
| `/(admin)/dashboard` | `/operations/dashboard` | `src/app/operations/(tabs)/dashboard.tsx` |
| `/(admin)/management` | `/operations/management` | `src/app/operations/(tabs)/management.tsx` |
| `/(admin)/requests` | `/operations/requests` | `src/app/operations/(tabs)/requests.tsx` |
| `/(admin)/resident` | `/operations/resident` | `src/app/operations/(tabs)/resident.tsx` |
| `/(admin)/settings` | `/operations/settings` | `src/app/operations/(tabs)/settings.tsx` |
| `/(admin-console)/announcements` | `/admin/announcements` | `src/app/admin/(tabs)/announcements.tsx` |
| `/(admin-console)/dashboard` | `/admin/dashboard` | `src/app/admin/(tabs)/dashboard.tsx` |
| `/(admin-console)/invoices` | `/admin/invoices` | `src/app/admin/(tabs)/invoices.tsx` |
| `/(admin-console)/tickets` | `/admin/tickets` | `src/app/admin/(tabs)/tickets.tsx` |
| `/(admin-console)/users` | `/admin/users` | `src/app/admin/(tabs)/users.tsx` |
| `/(user)/home` | `/student/home` | `src/app/student/(tabs)/home.tsx` |
| `/(user)/notification` | `/student/notification` | `src/app/student/(tabs)/notification.tsx` |
| `/(user)/profile` | `/student/profile` | `src/app/student/(tabs)/profile.tsx` |
| `/(user)/room` | `/student/room` | `src/app/student/(tabs)/room.tsx` |
| `/admin-details/invoices/[id]` | `/operations/invoices/[id]` | `src/app/operations/invoices/[id].tsx` |
| `/admin-details/invoices` | `/operations/invoices` | `src/app/operations/invoices/index.tsx` |
| `/admin-details/system` | `/admin/system` | `src/app/(operator)/admin/system.tsx` |
| `/admin-details/ticket-metrics` | `/operations/ticket-metrics` | `src/app/operations/ticket-metrics.tsx` |
| `/admin-details/ticket/[id]` | `/operations/ticket/[id]` | `src/app/operations/ticket/[id].tsx` |
| `/manager-dashboard-details/account-requests` | `/admin/account-requests` | `src/app/admin/account-requests.tsx` |
| `/manager-dashboard-details/incidents/[id]` | `/operations/dashboard/incidents/[id]` | `src/app/operations/dashboard/incidents/[id].tsx` |
| `/manager-dashboard-details/incidents/create` | `/operations/dashboard/incidents/create` | `src/app/operations/dashboard/incidents/create.tsx` |
| `/manager-dashboard-details/incidents` | `/operations/dashboard/incidents` | `src/app/operations/dashboard/incidents/index.tsx` |
| `/manager-dashboard-details/incidents/metrics` | `/operations/dashboard/incidents/metrics` | `src/app/operations/dashboard/incidents/metrics.tsx` |
| `/manager-dashboard-details/issue-complaint-stats` | `/operations/dashboard/issue-complaint-stats` | `src/app/operations/dashboard/issue-complaint-stats.tsx` |
| `/manager-dashboard-details/noticeboard/[id]` | `/operations/dashboard/noticeboard/[id]` | `src/app/operations/dashboard/noticeboard/[id].tsx` |
| `/manager-dashboard-details/noticeboard/create` | `/operations/dashboard/noticeboard/create` | `src/app/operations/dashboard/noticeboard/create.tsx` |
| `/manager-dashboard-details/noticeboard` | `/operations/dashboard/noticeboard` | `src/app/operations/dashboard/noticeboard/index.tsx` |
| `/manager-dashboard-details/notification-inbox` | `/operations/dashboard/notification-inbox` | `src/app/operations/dashboard/notification-inbox.tsx` |
| `/manager-dashboard-details/notifications` | `/operations/dashboard/notifications` | `src/app/operations/dashboard/notifications.tsx` |
| `/manager-dashboard-details/report-summary` | `/operations/dashboard/report-summary` | `src/app/operations/dashboard/report-summary.tsx` |
| `/manager-dashboard-details/room-overview` | `/operations/dashboard/room-overview` | `src/app/operations/dashboard/room-overview.tsx` |
| `/manager-details/room/[code]` | `/operations/details/room/[code]` | `src/app/operations/details/room/[code].tsx` |
| `/manager-details/student/[id]` | `/operations/details/student/[id]` | `src/app/operations/details/student/[id].tsx` |
| `/manager-details/ticket/[type]/[id]` | `/operations/details/ticket/[type]/[id]` | `src/app/operations/details/ticket/[type]/[id].tsx` |
| `/manager-details/transfer/[id]` | `/operations/details/transfer/[id]` | `src/app/operations/details/transfer/[id].tsx` |
| `/manager-settings-details/activity-log` | `/admin/activity-log` | `src/app/admin/activity-log.tsx` |
| `/manager-settings-details/change-password` | `/operations/settings/change-password` | `src/app/operations/settings/change-password.tsx` |
| `/student-profile-details/academic` | `/student/account/academic` | `src/app/student/account/academic.tsx` |
| `/student-profile-details/change-password` | `/student/account/change-password` | `src/app/student/account/change-password.tsx` |
| `/student-profile-details/documents` | `/student/account/documents` | `src/app/student/account/documents.tsx` |
| `/student-request-details/complaint` | `/student/requests/complaint` | `src/app/student/requests/complaint.tsx` |
| `/student-request-details/contract` | `/student/requests/contract` | `src/app/student/requests/contract.tsx` |
| `/student-request-details/incidents/[id]` | `/student/requests/incidents/[id]` | `src/app/student/requests/incidents/[id].tsx` |
| `/student-request-details/incidents` | `/student/requests/incidents` | `src/app/student/requests/incidents/index.tsx` |
| `/student-request-details/issue` | `/student/requests/issue` | `src/app/student/requests/issue.tsx` |
| `/student-request-details/tickets/[id]` | `/student/requests/tickets/[id]` | `src/app/student/requests/tickets/[id].tsx` |
| `/student-request-details/tickets` | `/student/requests/tickets` | `src/app/student/requests/tickets/index.tsx` |
| `/student-request-details/transfer` | `/student/requests/transfer` | `src/app/student/requests/transfer.tsx` |
| `/student-request-details/transfers/[id]` | `/student/requests/transfers/[id]` | `src/app/student/requests/transfers/[id].tsx` |
| `/student-request-details/transfers` | `/student/requests/transfers` | `src/app/student/requests/transfers/index.tsx` |
| `/student-services/announcements/[id]` | `/student/services/announcements/[id]` | `src/app/student/services/announcements/[id].tsx` |
| `/student-services/announcements` | `/student/services/announcements` | `src/app/student/services/announcements/index.tsx` |
| `/student-services/invoices/[id]` | `/student/services/invoices/[id]` | `src/app/student/services/invoices/[id].tsx` |
| `/student-services/invoices` | `/student/services/invoices` | `src/app/student/services/invoices/index.tsx` |
| `/student-services/invoices/payment/[id]` | `/student/services/invoices/payment/[id]` | `src/app/student/services/invoices/payment/[id].tsx` |

Cột URL cũ dùng group để xác định rõ tab. Link cũ bỏ group cũng còn hoạt động, gồm `/home`, `/room`, `/notification`, `/profile`, `/requests`, `/management`, `/resident`, `/settings`, `/users`, `/tickets`, `/invoices` và `/announcements`.

## Tham số và điều hướng

- Student inbox mở `/student/requests/incidents/[id]`. Các link chéo Ticket/Incident chọn đúng vùng theo đối tượng. Deep link cũ từ thông báo vẫn vào cùng tài nguyên.
- ID hóa đơn, ticket, transfer, notice, incident, user và room code tiếp tục đi qua `params`. Các dạng Inbox, Ticket và Invoice được kiểm tra với path params mã hóa cùng query.
- Các call site giữ thao tác push, replace, back và lựa chọn fallback. Màn Staff Invoice tiếp tục dùng callback back riêng. Tệp tab nguyên bản giữ tên, thứ tự, icon và badge.
- Back gesture, cold start native và mở link từ notification trên thiết bị thuộc kiểm tra thủ công của người dùng.
