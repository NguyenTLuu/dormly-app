# Cấu trúc dự kiến và quyền sở hữu

## Cấu trúc đang chạy sau cleanup C02

| Vị trí | Điểm bắt đầu khi đọc mã |
| --- | --- |
| `src/app/_layout.tsx`, `src/app/index.tsx` | Provider, auth bootstrap, role guard và redirect. |
| `src/app/(auth)`, `src/app/student`, `src/app/operations`, `src/app/admin` | Auth, Student, Operations và route quản trị riêng được mở từ Operations. Các group và stack cũ phục vụ Student và Operations giữ tương thích. `src/app/(operator)/admin/system.tsx` giữ quyền vào màn System Administration từ Operations. |
| `src/navigation`, `src/permissions`, `public` | Điều hướng tương thích, chính sách role và hai trang redirect Dashboard ở static web. |
| `src/components/ui`, `forms`, `layout`, `layout/header`, `feedback`, `data-display` | Shared UI, biểu mẫu, layout, Header và adapter hiện hành, phản hồi và trình bày dữ liệu. |
| `src/features/auth`, `src/features/account`, `src/features/settings` | Triển khai Login, Register, Forgot Password, hồ sơ Student, giấy tờ, đổi mật khẩu và Settings Staff/Admin. Các route hiện tại re-export screen tương ứng. |
| `src/features/tickets` | Screen Tickets của Student và operator, tệp đính kèm, lịch sử và thao tác workflow, API và DTO Tickets, SLA và các KPI theo ticket. Các route và báo cáo tổng hợp tiếp tục dùng các entry hiện hành. |
| `src/features/incidents` | Màn danh sách, tạo và chi tiết Incidents của operator có các tệp riêng. Timeline, liên kết ticket và lịch sử gửi dùng các phần trình bày của feature. Route entries và đích inbox tiếp tục theo đường dẫn hiện hành. |
| `src/features/requests`, `src/features/transfers` | Màn Requests tổng hợp và các tiện ích tìm kiếm; màn gửi, danh sách, chi tiết và duyệt/chuyển phòng. Requests nhập API của Tickets và Transfers. |
| `src/features/residents` | Danh sách, hồ sơ, tài khoản, liên hệ và giấy tờ cư dân. Màn chi tiết dùng các thành phần của Room Assignments. |
| `src/features/rooms`, `src/features/buildings`, `src/features/room-assignments` | Manage, chi tiết phòng, dữ liệu quản lý, editor cấu trúc, thao tác phân phòng và màn phòng/hợp đồng của Student. Route hiện tại trỏ đến các màn feature. |
| `src/features/invoices` | Hai entry danh sách Staff/Admin, chi tiết và biểu mẫu lập/xác nhận hóa đơn, danh sách và chi tiết Student, mô phỏng thanh toán, dữ liệu chứng từ, API và quy tắc hóa đơn dùng chung. |
| `src/features/announcements`, `src/features/notifications` | Bảng tin cho Student và Staff/Admin, tạo và xóa bảng tin, trung tâm soạn và lịch sử thông báo, inbox cá nhân, API và lưu trạng thái đã đọc theo tài khoản. |
| `src/features/dashboard`, `src/features/reports` | Student Home, Operations Dashboard và màn analytics dùng chung cho tổng quan, phòng và vận hành. Reports giữ API tổng hợp, biểu đồ và helper báo cáo. Các chi tiết KPI/SLA tiếp tục do Tickets và Incidents sở hữu. |
| `src/features/users` | Admin registry, kích hoạt tài khoản cư dân, Activity Log và System Administration. Các route hiện tại giữ guard và trỏ tới màn tương ứng. |
| `src/components/forms`, `src/components/layout/header`, `src/components/data-display` | `ManagementFormControls`, `ManagementListControls`, `ListRefreshButton`, `DetailFacts` và `SectionTitle` ở module dùng chung. Các barrel cũ ở `admin` và các nhóm `manager-*`, `student-requests` thuộc phạm vi C02 đã được gỡ. |
| `src/services/api`, `src/services/storage` | Axios client, response envelope, đồng bộ auth session và SecureStore dùng chung. |
| `src/providers` | AuthProvider, AppNotificationsProvider và query client. Thứ tự provider vẫn khai báo ở root layout. |
| `src/theme`, `src/global.css`, `tailwind.config.js` | `dormly-tokens.js` cấp giá trị cho theme React Native và NativeWind. V01 dùng lại màu nền, khoảng cách, bo góc và bóng thẻ tại các điểm tương đương. |

Dùng bảng này để tìm mã đang chạy. Bản đồ bên dưới mô tả đích sau các phase được duyệt. [Route map](ROUTE_MAP.md) · [Quy tắc kiến trúc](ARCHITECTURE.md)

## Tìm phần triển khai

| Nội dung | Module sở hữu | Đường dẫn |
| --- | --- | --- |
| Shared Header | Layout | `src/components/layout/header/DormlyHeader.tsx` |
| Header animation | Layout | `src/components/layout/header/useDormlyHeaderMotion.ts`, `src/components/layout/header/ScrollHeaderScope.tsx` |
| Header shadow và collapse | Layout | `src/components/layout/header/HeaderChrome.tsx`, `src/components/layout/header/HeaderScrollView.tsx` |
| Ticket History | Tickets | `src/features/tickets/components/TicketHistory.tsx` |
| Ticket Workflow | Tickets | `src/features/tickets/components/TicketWorkflowPanel.tsx` |
| Monthly Ticket Chart | Tickets | `src/features/tickets/components/ticket-metrics/MonthlyTicketActivity.tsx` |
| Resident Detail | Residents | `src/features/residents/screens/ResidentDetailScreen.tsx`, `src/features/residents/components/ResidentDetailContent.tsx` |
| Academic Profile, Living Preferences | Residents, Account | `src/features/residents/components/ResidentProfileSections.tsx`, `src/features/account/screens/StudentAcademicScreen.tsx` |
| Room Detail | Rooms | `src/features/rooms/screens/RoomDetailScreen.tsx`, `src/features/rooms/components/RoomDetailContent.tsx` |
| Bed Occupancy | Reports, Rooms | `src/features/reports/components/RoomStatisticsContent.tsx`, `src/features/rooms/components/RoomDetailContent.tsx` |
| Current Residents, Room Assignment History | Rooms, Residents, Room Assignments | `src/features/rooms/screens/RoomDetailScreen.tsx`, `src/features/residents/screens/ResidentDetailScreen.tsx`, `src/features/room-assignments/components/ResidentAssignments.tsx`, `src/features/room-assignments/components/RoomAssignmentItem.tsx` |
| Transfer Review | Transfers | `src/features/transfers/screens/TransferReviewScreen.tsx` |
| Activity Log | Users | `src/features/users/screens/ActivityLogScreen.tsx` |
| Design tokens | Theme | `src/theme/dormly-tokens.js`, `src/theme/theme.ts`, `tailwind.config.js` |
| API client và auth session | Services | `src/services/api/axiosClient.ts`, `src/services/api/authSession.ts`, `src/providers/AuthProvider.tsx` |
| Route permissions | Permissions | `src/permissions/routePolicy.ts`, `src/app/_layout.tsx` |
| Query key factories | Feature sở hữu, Providers | Ví dụ `src/features/tickets/tickets.keys.ts` và `src/features/rooms/rooms.keys.ts`. Scope tại `src/providers/queryScope.ts`. |

## Cấu trúc đích

```text
src/
  app/
    (auth)/
    student/
      (tabs)/
      account/
      requests/
      services/
    operations/
      (tabs)/
      dashboard/
      details/
      invoices/
      settings/
      ticket/
    admin/
      account-requests.tsx
      activity-log.tsx
    _layout.tsx
    index.tsx
  features/
    auth/             # login, register, reset, token model
    account/          # student profile, documents, đổi mật khẩu hai vùng
    settings/         # settings và staff self-profile
    dashboard/        # Student Home, Operations Dashboard
    requests/         # Requests tổng hợp Tickets/Transfers
    tickets/          # work request, list/detail, workflow và KPI/SLA ticket
    incidents/        # operator, student, incident commands và metrics
    transfers/        # request, review, execute, retry, history
    residents/        # directory, chi tiết học vụ/liên hệ/giấy tờ
    rooms/            # quản lý và chi tiết phòng
    buildings/        # cây vị trí và node editor
    room-assignments/ # phân phòng, move-out, roommate và lịch sử
    invoices/         # student view, operator view, payment evidence/demo
    announcements/    # student và operator noticeboard
    notifications/    # inbox, read state, compose, delivery logs
    reports/          # báo cáo đa nghiệp vụ và analytics
    users/            # account registry, activation, audit log, RBAC UI
  components/
    ui/
    forms/
    layout/header/
    feedback/
    data-display/
  services/
    api/
    storage/
  permissions/
  providers/
  theme/
  hooks/
  types/
  utils/
  global.css
```

Chỉ tạo thư mục khi có tệp thật. `requests` giữ orchestration danh sách kết hợp và search, tránh đưa transfer vào tickets. `rooms`, `buildings` và `room-assignments` có API và quyền chỉnh sửa khác nhau, nhưng cùng batch để bảo toàn Manage và invalidation. Dashboard và Reports có consumer chung, nên chuyển chung batch. Ticket KPI thuộc Tickets, incident KPI thuộc Incidents và Report Summary thuộc Reports. Hồ sơ Student và quản trị tài khoản là hai bề mặt với DTO và quyền khác nhau.

`screens/`, `components/` và `hooks/` tùy kích thước feature. Cây trên thể hiện đích sau Phase 7. Chi tiết entry, guard và back stack xem [Route map](ROUTE_MAP.md).
