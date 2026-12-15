# React Query, API và trạng thái dữ liệu

Tra định nghĩa khóa tại `src/features/<feature>/<feature>.keys.ts` và phạm vi truy cập tại `src/providers/queryScope.ts`. `src/providers/queryClient.ts` đặt query retry 1, staleTime 30.000 ms, refetchOnWindowFocus false và mutation retry 0. Các override, enabled, cursor và cách refetch vẫn ở từng điểm gọi.

## Quan hệ cache cần bảo toàn

| Sự kiện / nguồn | Khóa và consumer chủ yếu |
| --- | --- |
| Ticket action, comment, reopen | Detail operator `admin-ticket`, student `student-ticket`; refresh manager/admin list, dashboard, operational insights, history, reopens, metrics và inbox theo call site. Ticket history chứa identity, reporter scope và id. |
| Incident command | Cache detail theo user và id. Predicate làm mới incident list/detail và unread/inbox, ticket detail, KPI và student-service incident. Có guard nhận kết quả theo tài khoản đang mount và retry giữ cùng idempotency key. |
| Transfer review/execute | `manager-transfer` detail và `manager-transfers`, làm mới room management và student-service transfers, transfer detail, stay-current và stay-history. Student submit invalidate transfer cá nhân và list manager. |
| Room assignment và resident mutations | `room-management`, resident directory, hồ sơ/lịch sử student, thông tin Student Room, notification recipients và danh sách liên quan. Dời hook và mọi invalidator cùng cụm. |
| Invoice create/confirm | `admin-invoices`, `admin-invoice`, `admin-dashboard`, `student-service`. Confirm ghi response mới vào detail. Giữ vai trò Staff/Admin và student view. |
| Noticeboard write | Invalidate list `admin-announcements`, detail `noticeboard`, `admin-dashboard` và `student-service`. Key list operator đã có userId, invalidation prefix cố ý bao phủ các biến thể. |
| Notifications | `personal-notifications` và `personal-incident-unread` chứa userId. STOMP đánh tín hiệu tải lại, phân trang không chèn payload trùng. Mark-read cập nhật cache incident và count, trạng thái thường ghi theo account vào storage. Operator history dùng `notification-logs` với filters và `notification-log` với eventId. |
| Quản trị user và staff profile | Thay đổi user/toggle tác động `admin-users`, resident list, activation, dashboard và notification recipient. Đổi staff profile ghi key cá nhân và làm mới danh sách liên quan. |
| Logout, refresh lỗi hoặc đổi tài khoản | `authSession.ts` vô hiệu hóa phiên cũ và chặn retry xuyên tài khoản. `AuthProvider` gọi `queryClient.clear()` khi mất phiên hoặc đổi userId. Inbox ngắt STOMP cũ theo vòng đời phiên. |

## Query keys sau Q01

Các truy vấn vận hành trước đây dùng khóa chung, như `manager-tickets`, `operational-insights`, `room-management` và `admin-invoices`, nay chứa định danh tài khoản cùng tập role đã chuẩn hóa. Role không phụ thuộc thứ tự. Các truy vấn operator cần phân biệt scope, như Incident detail hoặc KPI, giữ vị trí userId, ID và bộ lọc hiện có rồi bổ sung role. Những khóa self-service tiếp tục chứa userId và thông tin tài nguyên tương ứng. Resident directory giữ riêng nhánh Admin registry và nhánh danh bạ theo cờ Admin đã có.

Prefix giữ nguyên để các điểm invalidation tiếp tục bao phủ nhóm list hoặc detail tương ứng. Cache write dùng cùng factory với producer, gồm scope và ID nếu có. Bộ lọc, số trang của Activity Log và `asOf` của drill-down vẫn thuộc query key. Infinite query tiếp tục nhận cursor qua `pageParam`.

Refresh Incident Detail gọi refetch trực tiếp cho detail và dùng `incidentKeys.related(userId, id)` cho updates, links và deliveries. Incident command tiếp tục làm mới các nhóm Ticket, KPI và inbox liên quan. Các prefix `admin-room-assignments` và `room-analytics` được giữ trong refresh phòng theo hành vi hiện có.

## Quyền sở hữu API sau Q02

- Feature sở hữu lời gọi HTTP và DTO. Màn System Administration dùng `system-administration.api.ts` cho roles/permissions. Ticket Files dùng `ticket-attachment.api.ts` cho kiểm tra đường dẫn, tải Blob và xóa tệp. Màn hình vẫn chọn thông báo, trạng thái chờ và hành vi điều hướng.
- Rooms, Invoices và Student Stay gọi adapter Buildings để đọc cây tòa nhà. Rooms và Invoices dùng adapter Room Assignments. Residents dùng adapter Users cho danh sách tài khoản, toggle trạng thái và danh sách role. Danh bạ cư dân tiếp tục dùng `/api/residents`.
- Adapter dùng `apiResult` để lấy nguyên giá trị `result` từ `ApiResponse<T>`. `apiErrorBody` lấy body gốc từ lỗi Axios để consumer áp dụng thông báo dự phòng hiện hành. Các feature tiếp tục xử lý mã HTTP, mã lỗi, phân trang và DTO nghiệp vụ theo hợp đồng của chúng.
- Notification pagination dạng trực tiếp, download Blob và các mutation trả `void` giữ cách xử lý riêng. Student Ticket và Ticket Workflow dùng chung bước thêm tệp vào multipart. Luồng operator và tải giấy tờ cư dân giữ quy tắc riêng của từng endpoint.
