# Quyền truy cập

## Điều hướng hiện hành

| Vùng | Role và hành vi |
| --- | --- |
| Auth | `Stack.Protected` mở khi chưa xác thực. |
| Student | `USER` vào `/student`. Giữ guard tương ứng cho `(user)` và các stack Student cũ. |
| Operations | `STAFF` hoặc `ADMIN` vào `/operations`. Các stack cũ giữ cùng guard. |
| Admin Console | `ADMIN` vào `/admin` và group cũ `(admin-console)`. Account Requests, Activity Log và Noticeboard Create tiếp tục dành Admin. |
| System Administration | `/admin/system` và `/admin-details/system` mở cùng màn từ scope Operations. STAFF thấy thông báo hạn chế. Màn, query và mutation vẫn kiểm ADMIN. |
| Entry | `index` ưu tiên Operations nếu có Staff/Admin, sau đó Student nếu có User. Role ngoài ma trận mở thông báo kèm logout. Giữ hành vi nhiều role và redirect bootstrap. |

`src/permissions/routePolicy.ts` định nghĩa chính sách dùng chung cho root stack, entry redirect và các guard Admin ở layout con. Ticket, ticket metrics và invoice tiếp tục thuộc Operations. Guard áp dụng cho các route tương thích. [Bản đồ route](ROUTE_MAP.md)

## Backend và giới hạn tài nguyên

| Nghiệp vụ | Ràng buộc cần giữ | Bằng chứng nguồn |
| --- | --- | --- |
| Auth, user và RBAC | Đăng ký không nhận role từ client. Registry người dùng, toggle, delete và RBAC quản trị theo Admin. Cập nhật tài khoản/mật khẩu theo chủ sở hữu hoặc Admin, mật khẩu tự đổi yêu cầu old password. | `SecurityConfig`, `UserController`, `AccessContractIntegrationTest`, `NavigationAccessIntegrationTest` |
| Cư dân và giấy tờ | `GET /api/residents` dành Staff/Admin. Giấy tờ cá nhân theo chủ sở hữu, Staff/Admin xem và duyệt qua API được phép. File chứng từ kiểm chủ sở hữu hoặc operator. | `ResidentController`, `UserDocumentController`, `FileServeController`, `ResidentDirectoryIntegrationTest` |
| Vị trí, phòng và phân phòng | Đọc dữ liệu tham chiếu theo endpoint. Tạo/sửa/xóa building node và node type cần Admin. Staff/Admin phân phòng. Self-service dùng tài khoản hiện hành, roommate theo lượt ở hiện hành. Backend quyết định capacity, gender, thời điểm và đồng thời phân phòng. | `BuildingNodeController`, `RoomAssignmentController`, `RoomAssignmentMeController`, `RoomPlacementPolicyTest`, `RoomAssignmentConcurrencyIntegrationTest`, `MyRoommatesIntegrationTest` |
| Ticket và đính kèm | Student dùng `/api/users/me/tickets`, theo reporter và workflow. Staff/Admin có thể xem qua operator policy. Thao tác workflow tiếp tục kiểm assignment, trạng thái và từng action. Internal comments và attachment visibility giữ riêng. Frontend dùng `allowsTicket` với `allowedActions`, giữ assignee, state, reopen và SLA. | `TicketMeController`, `TicketAdminController`, `TicketAccessPolicy`, `TicketActionPolicyTest`, `TicketAttachmentPrivacyIntegrationTest` |
| Incident | `IncidentAccessPolicy` phân biệt operator và resident. API self yêu cầu tài khoản active thuộc ma trận role. Quyền xem theo snapshot phạm vi ảnh hưởng, liên kết reporter hoặc người từng nhận. Cập nhật hiển thị theo audience. Giữ command idempotency, version/transition và ticket link. | `IncidentController`, `StudentIncidentController`, `IncidentFlowApiIntegrationTest`, `IncidentLifecycleApiIntegrationTest`, migration snapshot cư dân |
| Transfer | Student xem yêu cầu của mình. Staff/Admin duyệt và thực hiện theo trạng thái, gồm retry thực thi. Giữ dữ liệu room assignment và quyền kiểm tra phòng đích của backend. | `TransferRequestController`, `TransferRequestExecutionIntegrationTest` |
| Invoice | Student đọc invoice theo chính chủ. Staff/Admin list, create, confirm-payment. Payment demo ở Student không xác nhận thanh toán thật. | `InvoiceController`, `InvoiceAccessPolicy`, `InvoiceAccessIntegrationTest`, `InvoicePaymentConfirmationIntegrationTest` |
| Announcements | Backend cho Staff/Admin tạo/xóa. Frontend giữ guard Admin cho compose và các hành động đang hạn chế trong UI. | `AnnouncementController`, `AccessContractIntegrationTest.staffCanCreateAnnouncement`, layout noticeboard |
| Notifications và audit | Operator send/history theo controller; inbox và counters theo tài khoản, delivery qua user queue. Activity Log yêu cầu Admin. | `NotificationController`, `MyNotificationController`, `AuditLogController`, `MyNotificationsIntegrationTest`, `TicketWebSocketPrivacyIntegrationTest` |

`canManageResidentAccount` diễn đạt điều kiện UI theo role và bản ghi. Giữ predicate hiện có và guards của mutation. Đối chiếu annotation trong controller backend khi sửa quyền. `MANAGER` có thể xuất hiện trong dữ liệu/test nhưng nằm ngoài mat trận route hiện hành.

## Session và role

`AuthProvider` khôi phục phiên từ access JWT và metadata `SecureStore`. Backend refresh trả access token mới với claim `roles`, có thể là danh sách rỗng. `decodeSession` lấy role theo JWT khi có claim và giữ tên hiển thị từ metadata cùng tài khoản. `authSession.ts` tuần tự hóa cập nhật token/identity và phát phiên sau khi lưu. Axios và bootstrap dùng chung refresh single-flight. STOMP dùng token từ phiên đã đồng bộ và nối lại khi token đổi.

Logout vô hiệu hóa phiên cục bộ ngay khi bắt đầu và xóa cache. Request của phiên cũ không được retry bằng token của tài khoản thay thế. Các request login, refresh và logout dùng chung cookie chạy theo thứ tự để tránh response refresh cũ đến sau login mới. Cache được xóa khi chuyển tài khoản. Backend vẫn quyết định quyền truy cập tài nguyên. HTTP 403 tiếp tục được trả cho consumer.
