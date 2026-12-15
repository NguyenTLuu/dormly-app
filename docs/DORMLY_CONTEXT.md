# DORMLY Project Context

## Button Color System

Nút semantic dùng component dùng chung với `colorStyle`, `colorFamily` và `size` độc lập. Chọn recipe theo vai trò, giữ lựa chọn UI riêng đã duyệt và giữ hệ màu riêng của Header, input, chip và phân trang. [Quy định và recipe](ui-ux/button-color-system/BUTTON_COLOR_SYSTEM.md).

## Cấu trúc sau cleanup Phase 9

Route trong `src/app` gọi implementation trong `src/features`. Các tính năng giữ API, type, logic và query key theo module sở hữu. Shared UI dùng `src/components`, transport và storage dùng `src/services`, vòng đời phiên và cache dùng `src/providers`. Tìm Header, biểu đồ, màn Detail và các điểm vào nghiệp vụ trong [hướng dẫn tìm phần triển khai](architecture/PROJECT_STRUCTURE.md#tìm-phần-triển-khai).

## Chuẩn UI hiện hành — 2026-12-07

Resident Detail và Room Detail là mẫu mặc định cho cỡ chữ, khoảng cách, bo góc, icon và vùng chạm trong thiết kế hoặc chỉnh UI theo yêu cầu. Xem [chuẩn UI trong UI_DECISIONS.md](UI_DECISIONS.md#chuẩn-cỡ-chữ-và-kích-thước-ui--2026-12-07). Các cỡ chữ đã duyệt riêng tiếp tục áp dụng cho từng màn.

## Typography riêng của Send notification và Send history — 2026-12-03

**Density mới nhất cho Send history:** body/label13, metadata12, heading14; giữ family/weight tham chiếu Send notification. Yêu cầu giảm size này ưu tiên hơn việc match size14 trước đó.

Chuẩn người dùng chọn là kiểu chữ đang có ở tab Send notification. Dùng lại các typography roles/cỡ chữ/độ đậm của tab đó cho giao diện liên quan; không tự chọn font family hoặc kiểu chữ khác. Send notification không gán fontFamily hoặc load font riêng: dùng font hệ thống theo thiết bị. Không mặc định tên font cụ thể khi chưa xác minh thiết bị.

Làm rõ này thay thế cách hiểu trước đó là ép toàn bộ nội dung/filter về regular400. Chuẩn form riêng của Send notification: body14/400, field label14/500, option13/500 hoặc600 khi chọn, caption13/500; section heading14/bold theo Send notification. Giữ source của tab Send notification làm tham chiếu chính; chỉ thay khi người dùng yêu cầu. Không áp lại typography mới bị từ chối từ các báo cáo cũ.

## Compact Ticket Detail sections — 2026-11-28

Manager Ticket Detail: Summary → Description tinted block → Ticket actions → collapsed Attachments/Comments → compact Ticket history header. DetailAccordion defaults closed, keeps children mounted/drafts/uploads, hides accessibility/pointer content and dismisses keyboard when closing. History opt-in compact uses its existing expanded state/focus/query gating/pagination; Student legacy unchanged. Description/Transfer Review Resident reason share DetailTextBlock with full selectable text on a neutral tinted surface.

TicketCommentThread redesign keeps route-owned draft/internal/files/mutation: sender initials/name/visibility/time, readable body bubble, selected files/removal, internal vs student-visible switch, attach/Send controls. Pending locks edits; permission guard/upload limits/refetch remain. TicketFiles preview/download/delete unchanged.14 focused tests pass; full266/267 (1 contrast failure cũ); TS46/lint6 errors+6 warnings baseline unchanged, native QA chưa chạy. Report `docs/ui-ux/reports/PHASE-4-DETAIL-SECTIONS-REPORT.md`.

## SLA modal và compact Refresh — 2026-11-27

Manager Adjust SLA deadlines dùng TicketSlaFields: hai khối First response/Resolution, hiển thị hạn hiện tại, nhập Date (YYYY-MM-DD)/Time (HH:mm) riêng; Save deadlines. Draft trống không tự lấy hạn hiện tại, giữ nguyên semantic blank=keep; ghép về local YYYY-MM-DDTHH:mm và dùng validation/UTC conversion cũ. Reason required/pending/recovery/Student legacy không đổi.

ListRefreshButton dùng surface36×36/icon18 trong transparent touch target48×48, giữ tone/busy/disabled/callback/sticky placement ở Requests/Manage/Resident.28 focused tests pass, full261/262 (1 contrast failure cũ), TS46/lint6 errors+6 warnings baseline không đổi; native QA chưa chạy. Report `docs/ui-ux/reports/PHASE-4-SLA-REFRESH-COMPACT-REPORT.md`.

## Manager ticket action modals — 2026-11-27

Manager TicketWorkflowPanel mở toàn bộ action forms trong TicketActionModal/FormSheet, không còn inline form dưới grid. Student legacy vẫn inline. Assign có search/group Manager-Staff/multi-select, avatar thật từ AdminUser.avatar hoặc chữ cái tên khi thiếu/lỗi ảnh; priority có4 radio rows icon/tint/descriptions. Start/Reject có note và action footer theo màu/icon, error inline và counter. FormSheet thêm opt-in headerLeading/footer, defaults không đổi; footer ngoài keyboard scroller, safe area giữ.

Backend read-only xác nhận START/ASSIGN reason optional; workflowCommand chỉ cho bỏ trống2 loại này, note cung cấp vẫn10–4000. Priority/Reject/SLA vẫn required theo API. AdminUser thêm avatar optional đúng UserResponseDto. Guards/query/idempotency/version giữ; pending không dismiss, uncertain có thể đóng và retry original command từ panel/modal.33 focused tests pass; full259/260 (contrast failure cũ), TS46/lint6 errors+6 warnings baseline không đổi. Native QA chưa chạy. Report `docs/ui-ux/reports/PHASE-4-TICKET-ACTION-MODALS-REPORT.md`.

## Ticket Detail border correction — 2026-11-27

Theo screenshot native,2 card Summary/manager Actions bị viền đen dù class border-blue-50. Đổi riêng2 wrapper sang explicit style borderWidth1/borderColor status.info (#EFF6FF), bỏ border utility classes tương ứng; layout/shadow/logic giữ nguyên, Student legacy không đổi. Không đổi theme/global normal-input border. Full252/253 (1 contrast failure cũ), targeted lint sạch, TS/lint giữ baseline; chưa native visual verification. Report `docs/ui-ux/reports/PHASE-4-TICKET-DETAIL-BORDER-REPORT.md`.

## Manager Ticket Detail information/actions — 2026-11-27

`/admin-details/ticket/[id]` dùng ticket summary gọn theo ảnh: icon40/title16/code/status, lưới2×2 Reported by/Location/Created/Resolution due có divider và full values. TicketWorkEditor opt-in `TicketWorkflowPanel.presentation="manager"`: heading/icon/cycle, buttons icon20/text14/min48, hai cột linh hoạt và UPDATE_DEADLINES full row, Reject đỏ nhạt. Legacy default của Student không đổi; metadata/cảnh báo/forms/commands giữ nguyên.15 workflow tests đạt, full252/253 (1 contrast failure cũ), TS46/lint6 errors+6 warnings baseline không đổi; native QA chưa chạy. Report `docs/ui-ux/reports/PHASE-4-TICKET-DETAIL-REFERENCE-REPORT.md`.

## Reanimated native dependencies warning — 2026-11-27

Bỏ dependency arrays khỏi3 useAnimatedReaction calls (Scope2, Filters1). Reanimated4.7.1 native cảnh báo và bỏ qua tham số này; Worklets Babel plugin của project tự capture closure cho cả native/web. Callbacks/progress/filter behavior không đổi. Header tests19/19 và targeted lint sạch; full251/252,1 test contrast lỗi do border.control hiện slate300 ngoài scope; TS46/lint6 errors+6 warnings không đổi. Không thay palette hoặc tắt warning. Report `docs/ui-ux/reports/PHASE-4-REANIMATED-DEPS-REPORT.md`.

## Review note focus correction — 2026-11-27

Riêng FormField Review note của Transfer Review dùng `focusAppearance="border"`: focus đổi viền hiện có sang xanh, không vẽ outline xanh ngoài viền xám. Shared defaults và kích thước/layout giữ nguyên; error priority/blur behavior dùng implementation có sẵn.252 tests pass, targeted lint sạch; TS/lint giữ baseline; native QA chưa chạy. Report `docs/ui-ux/reports/PHASE-4-TRANSFER-NOTE-FOCUS-REPORT.md`.

## Transfer Review compact correction — 2026-11-27 (hiện hành)

Người dùng giữ thiết kế nhưng yêu cầu giảm kích thước cho hợp tổng quan app. Riêng Transfer Review: tên/heading16, nội dung13–14, button text14; avatar40, heading tile32/icon20; card radius16/padding12/gap12, room/button target min48, note min72. Hai actions ngang từ width360 nếu fontScale≤1.3; text lớn/màn hẹp vẫn stack/wrap. Không sửa shared theme/defaults, logic hay bottom refresh ownership.252 tests pass; targeted2 source lint sạch, TS46/full lint6 errors+6 warnings baseline không đổi; native visual QA chưa chạy. Báo cáo `docs/ui-ux/reports/PHASE-4-TRANSFER-REVIEW-COMPACT-REPORT.md`. Các kích thước radius24/heading18/avatar56 của lượt reference trước được thay thế bởi correction này.

## Transfer Review theo reference — 2026-11-27

`/manager-details/transfer/[id]` dùng ba khối thông tin cư dân/phòng, Resident reason và Decision theo ảnh người dùng. Avatar/status, icon các dòng metadata, radio/icon giường cho phòng đích và hai action xanh/đỏ nhạt; text dài wrap, màn hẹp/chữ lớn xếp actions và facts dọc. Bỏ riêng nút Refresh request and rooms ở cuối; giữ RefreshControl và retry. Main scroller bật keyboardAware cho review note/search, không sửa header shared. Query/mutation/approval/rejection/confirmation và room eligibility/occupancy giữ nguyên qua AST comparison.252 tests pass, targeted2-file lint sạch; TS46/full lint6 errors+6 warnings baseline không đổi. Native visual QA chưa chạy. Report `docs/ui-ux/reports/PHASE-4-TRANSFER-REVIEW-REFERENCE-REPORT.md`.

## Ticket/transfer cards và icon-only Refresh — 2026-11-27

Theo ba ảnh tham khảo của người dùng, Requests `/(admin)/requests` giữ Tickets cam/Transfers xanh hiện có: ticket có ribbon cong/icon vé, title/code/category/badges bên phải và reporter/date dưới divider; transfer có icon swap/status cạnh title, reason và dải Requested/date ở đáy. Không truncation metadata/reason. Refresh dùng chung ở Requests/Manage/Resident đổi thành nút icon-only nền trắng, border/icon theo blue/orange/purple, vẫn có busy spinner/disabled/accessibility label và sticky row cũ. Không đổi header animation, API/query/controller/navigation.252 tests pass, targeted3 source lint pass; TS46 và full lint6 errors+6 warnings baseline không đổi. Native visual QA user-owned chưa chạy. Báo cáo `docs/ui-ux/reports/PHASE-4-REQUEST-CARDS-REFRESH-REPORT.md`.

## Refactor animation header — 2026-11-26 (hiện hành)

Header hiện dùng Reanimated shared progress `clamp(scrollY / measuredDistance, 0, 1)` trên UI Runtime; không timing/spring theo từng event. `HeaderChrome` là overlay cạnh main viewport cố định; khoảng trống đầu nội dung đo từ chênh lệch expanded/compact. Title, subtitle, wave và filters giữ mounted; `compact` chỉ bridge khi vượt mốc 0.5 cho accessibility/filter-button compatibility, không điều khiển hình học. Đo text/actions/custom content và safe area; chiều cao giảm liên tục, reduced motion bỏ fade/translate trang trí.

Giữ 36 consumer hiện có, top tabs/search, sticky title/count + Refresh row và keyboard-aware host cũ. Requests/Manage/Resident vẫn chỉ dùng Refresh button; các màn khác giữ RefreshControl, chỉ gọi refresh nếu gesture bắt đầu ở đầu danh sách khi header mở. Inline filters có footer compensation giữ tổng content extent; filter mở thủ công trong compact chrome phủ nội dung thay vì đổi viewport. Home dùng một title với leadingAction/expandedFooter, giữ avatar/bell/metadata và typography cũ; API children/compactContent vẫn hỗ trợ với fade tuần tự tránh chồng hai cây.

252/252 tests pass. TypeScript exit2 cùng46 diagnostics; full lint exit1 cùng6 errors+6 warnings baseline. Core8 shared files lint exit0. Không chạy native/emulator visual QA; animation feel, refresh gesture và keyboard acceptance thuộc người dùng. Xem `HEADER-ANIMATION-REFACTOR-REPORT.md`. Các mô tả threshold96/layout200ms/fade300ms phía dưới là lịch sử đã được thay thế.

## Manual refresh và header motion — 2026-11-26 (cập nhật hiện hành)

Requests, Manage và Resident bỏ riêng pull-to-refresh, có ListRefreshButton ngang tiêu đề danh sách; cả row dùng native stickyHeaderIndices để bám dưới vùng controls khi cuộn tới; giữ refetch/invalidation cũ. Các màn khác vẫn giữ pull refresh. Button có busy/disabled/progress, màu blue/Requests Tickets orange/Resident Documents purple theo category hiện có.

HeaderMotion dùng Reanimated layout transition200ms ease-in-out và fade300ms đang có, ReduceMotion.System. Áp dụng cho header/title/subtitle/wave, main scroll frame, pinned tabs và filter/search regions; giữ scope/threshold/callbacks của lượt trước, không animate height theo từng pixel cuộn.243 tests pass; native animation feel chưa được xác minh. Report `docs/ui-ux/reports/PHASE-4-MANUAL-REFRESH-HEADER-MOTION-REPORT.md`.

## Header thu gọn khi cuộn — 2026-11-26 (yêu cầu hiện hành)

Người dùng đã yêu cầu áp dụng cho toàn bộ màn dùng header xanh/lượn sóng hiện tại. `DormlyHeader` có compact state: content min56 thay80, title20/26 thay25/32, ẩn subtitle/wave44 và giữ Back/actions/safe area. `ScrollHeaderScope` cô lập từng màn; main scroll dùng Reanimated threshold, không setState mỗi frame.36 consumer files đã nối, gồm hai FlatList và các shared pages. Header trong scroll cũ chuyển ra cố định; top tabs giữ ngoài main scroll.

Manage/Resident giữ search và filter trigger bên dưới tabs theo sketch; compact ẩn filters, nút cạnh search mở lại, lựa chọn/draft không bị xóa. Filter vùng khác dùng `ScrollHeaderFilters`. Resident Accounts/Documents có icon opt-in; Manage tabs vẫn text-only. Room filters bỏ Clear all. Không đổi API/auth/data/contracts/dependencies; đây là scope mới được yêu cầu, không tiếp tục roadmap cũ. Native acceptance chưa thực hiện. Báo cáo `docs/ui-ux/reports/PHASE-4-COLLAPSIBLE-HEADERS-REPORT.md`.

## Quyết định hiện hành — 23/11/2026

**Người dùng đã hủy hiệu lực toàn bộ UI/UX plans/roadmaps cũ.** Chuyển sang sửa từng screen do người dùng yêu cầu; agent chịu trách nhiệm giữ màu sắc/icon/type/spacing/component/interaction đồng bộ với các màn liên quan, không tự rollout batch hoặc chọn màn kế tiếp. Giữ code hiện tại, bug fixes, features và lịch sử báo cáo. Các ghi chú “next batch”, scope đã duyệt và visual specifications phía dưới chỉ là lịch sử, không còn quyền triển khai mới. Đọc [quy tắc hiện hành](ui-ux/CURRENT-UI-WORKFLOW.md) trước mọi UI edit.

## Phase4 A1 Student Home — 2026-11-23

Student Home đã migrate sang Dormly Everyday trong home.tsx và HomeRoomCard/HomeBills/HomeTicketsStatus. Giữ major section order, sáu shortcuts, query/state/clock/refresh/hotline/navigation. Dùng tokens, SectionCard grouped, SemanticBadge, IconButton, AsyncState và HomeQueryFeedback Everyday. Header shared giữ phiên bản hiện tại, Home slot có target48/names và metadata wrap. Final181 tests,11 Home tests và targeted lint pass. TS46 và lint6 errors/6 warnings baseline còn tồn tại. Native UI verification user-owned, Codex không thực hiện. Report docs/ui-ux/reports/PHASE-4-A1-REPORT.md. A2 chưa bắt đầu.

## Design System recovery — 2026-11-23

Phase3 shared tokens/components/adapters đã phục hồi từ lịch sử chỉnh sửa gốc. 31 source/config paths đưa lại khớp SHA-256 snapshot Phase3. Public theme entry có lại DormlyColors/Typography/Spacing/Radius/Layout; adapters mặc định legacy, Everyday opt-in. Bốn header/Dashboard paths giữ phiên bản Concept C hiện tại theo quyết định hoãn header. Final175 tests và54 focused tests pass, TS46 và lint6 errors/6 warnings baseline còn tồn tại. Đây là trạng thái mới thay cho các ghi chú thiếu source ngày19/11. Native UI verification thuộc người dùng. Chi tiết docs/ui-ux/reports/PHASE-3-RECOVERY-REPORT.md. A1 migration Home chưa thực hiện trong lượt phục hồi.

## Product

- DORMLY is a mobile dormitory management prototype with separate student and manager experiences.
- Current UI copy is primarily English.
- Operational screens combine backend React Query data with remaining typed mock flows described below.
- `docs/DORMLY.pdf` exists as a reference, but current code is the source of truth for implemented behavior.

## Technology

- Current dependencies: Expo ^58.0.23, React Native 0.88.1, React 19.3.0, Expo Router ~58.0.30; TypeScript strict mode.
- Expo Router provides file-based routing and typed routes.
- NativeWind/Tailwind classes are the main styling method.
- Ionicons and other `@expo/vector-icons` sets provide icons.
- `sonner-native` is configured globally for toast notifications.
- `moti` and `react-native-reanimated` are installed. Shared native keyboard scrolling now uses `react-native-keyboard-controller` 1.22.7 with the existing Reanimated 4.7.1 runtime.
- `expo-image` is used by several student-facing screens.

## Important Commands

- Install: `npm install`
- Start: `npm run start`
- Type check: `node node_modules\typescript\bin\tsc --noEmit`
- Lint: `npm run lint` or `node node_modules\expo\bin\cli lint`
- Existing Node test suites are under tests/*.test.cjs. Current baseline/validation evidence is recorded per batch; see docs/ui-ux/PHASE-3-I00-I02-IMPLEMENTATION.md.

## Repository Structure

- `src/app/`: Expo Router routes.
- `src/app/(auth)/`: login, student registration, and password reset.
- `src/app/(user)/`: student bottom-tab screens.
- `src/app/(admin-console)/`: admin bottom-tab screens backed by admin APIs.
- `src/app/(admin)/`: manager bottom-tab screens.
- `src/app/manager-details/`: stack detail screens for students, rooms, and tickets.
- `src/app/manager-dashboard-details/`: stack screens linked from the manager dashboard.
- `src/features/dashboard/`: Student Home, Operations Dashboard, Admin Console Overview và các component liên quan.
- `src/features/reports/`: màn analytics, biểu đồ và dữ liệu tổng hợp. `src/components/manager-dashboard/index.ts` giữ các re-export tương thích.
- `src/components/manager-dashboard-actions/`: notification and account-request UI.
- `src/components/manager-requests/`: request lists, filters, and ticket UI.
- `src/components/manager-management/`: room/student management UI.
- `src/data/`: typed mock data and derived dashboard summaries.

## Navigation

- With installed Expo Router 58, import focus/navigation hooks from `expo-router` (theme integrations from `expo-router/react-navigation`). External `@react-navigation/native` hooks use a different context and can crash routed screens.
- Root stack is declared in `src/app/_layout.tsx`; headers are hidden.
- Each registered detail directory (`admin-details`, `manager-details`, `manager-dashboard-details`, `manager-settings-details`, `student-request-details`, `student-profile-details`) declares its own headerless Stack in `_layout.tsx`, so root role guards apply to the directory and all nested screens.
- Root stack registers auth, student tabs, staff tabs, admin tabs, staff details, and staff dashboard details.
- Student bottom tabs: Home, Room, Notification, Profile (4; no Chat).
- Shared STAFF/ADMIN operational tabs: Dashboard, Requests, Manage, Resident, Settings (5).
- Admin bottom tabs: Overview, Users, Tickets, Invoices, Notices.
- Admin ticket details use `/admin-details/ticket/[id]` as a normal stack screen.
- Manager Settings is implemented at `/(admin)/settings`.
- Manager Activity Log uses `/manager-settings-details/activity-log`.
- Dashboard notification bell opens `/manager-dashboard-details/notification-inbox` for personal messages. The Notifications dashboard action opens administration and sending history.
- Dashboard also has a separate Noticeboard action at `/manager-dashboard-details/noticeboard`. Staff/Admin can search, filter and read public announcements; Admin-only create/delete use shared feature components. The console Notices tab reuses this list.
- Manager details are normal stack screens so back navigation preserves the previous screen.
- Student issue, complaint, transfer, and contract details use `/student-request-details/*` stack routes.
- Student document upload and password change use `/student-profile-details/*` stack routes.
- USER-only `/student-services` is a headerless Stack for personal invoice and public announcement lists/details. Student academic/preference editing uses `/student-profile-details/academic`.

## Data and State

- Manager mock data:
    - `manager-management.ts`: rooms, residents, documents, contracts.
    - `manager-dashboard-actions.ts`: notification examples.
    - `student-home.ts`: student identity, room overview, weather/activity, and request-status mock summaries.
    - `student-requests.ts`: remaining student request-form mock options and the dormitory hotline.
    - `student-profile.ts`: student personal-document upload metadata.
    - `manager-app-notifications.ts`: manager-facing app activity and operational alerts.
- Empty rooms intentionally return no active tickets.
- Screen actions generally update local React state only and reset after leaving/reloading the screen.
- Shared Staff/Admin Settings loads the signed-in user through `/api/users/{id}` and persists supported profile fields through `PUT /api/users/{id}`. Activity Log and Manage rooms, residents, and assignments also use backend data.
- Sending a resident notification submits to the backend and refreshes server history; it no longer inserts a synthetic student notification.
- Student issue tickets and room-transfer requests submit through the backend. A room-transfer request contains only the student's reason; management determines the destination room.
- Student transfer list/detail use `/student-request-details/transfers` and `/transfers/[id]`. The backend restricts the collection by owner and the mobile adapter retains the ownership filter before caching. Home and the list show approval and execution separately. Detail shows the recorded destination when present.
- Manager Dashboard and Requests now load backend ticket and transfer-request data through React Query. Their operational grouping is Tickets and Transfers, rather than the former Issue/Complaint/Transfer mock split.
- Manager Resident is a backend-backed bottom tab with Accounts and Documents views. It lists/filter-searches users, toggles account activation, and lists/filter-searches documents grouped by resident for approval or rejection.
- Admin screens load backend users, tickets, invoices, room assignments, and announcements. Admin can toggle/delete users, update ticket status/priority, generate invoices, and create/delete announcements.
- Student Home/Room compose current-room, room-history and building nodes. Roommates use the separate, account-scoped GET /api/users/me/roommates query. Missing or failing roommate data does not hide room details.
- Room overview treats current-room 404 as no assignment, preserves history and skips global roommate/user queries in that state. `hasCurrentRoom` distinguishes empty occupancy from a real assignment; Room/Profile refetch on focus. Other failures still surface errors rather than masquerading as no room.
- Student Profile loads personal/academic data, current room, and document status from the backend through React Query. Contact-detail edits, document upload/replacement, and password changes are backend mutations.
- Contact birth dates require a real DD/MM/YYYY calendar date, including leap-year checks, and cannot be future dates. A changed saved email ends the session and requires sign-in with the new email because the JWT contains the old subject. Logout uses the non-refreshing client with the stored JWT and clears local identity/cache even on server failure.
- Personal-info modal constrains sheet and scroll heights to the keyboard-visible viewport. It uses iOS padding/native Android modal resizing and explicitly scrolls the focused field after focus, keyboard-open and layout changes. Typed native refs support Next/Done navigation; closing dismisses the keyboard and cleans up listeners/animation frames.
- Student academic details and roommate preferences persist through the self-profile PUT endpoint. Blank optional fields clear values; existing legacy inputs are preserved and backend-derived scores are not submitted. The form retains drafts during refresh/errors and displays server-returned saved traits.
- Student invoices read `/api/users/me/invoices`; detail resolves from that self-scoped list with an additional user-ID check. The updated backend enforces owner-or-Staff/Admin access on invoice-by-ID; the frontend still resolves student details through the self collection. No student payment mutation or sample QR is exposed. The removed /pay endpoint is not used; Staff/Admin receipt confirmation uses /confirm-payment. The backend QR remains a placeholder.
- Public noticeboard uses `/api/announcements` and per-ID details, separately from the personal inbox. Announcement priority is available and displayed with Normal/Important/Emergency badges and backgrounds. Invoice/notice queries are account-scoped, refresh on focus and poll only while focused.
- Student documents are separate `CCCD_FRONT`, `CCCD_BACK`, and `TEMPORARY_RESIDENCE` records. Uploads submit as `PENDING`; the UI surfaces approved/rejected status and rejection reasons.
- Personal documents now open the shared authenticated image viewer in personal mode; selection/API validation follows the image-only 5 MB backend contract. Document caches are account-scoped. The shared viewer retains its original staff review behavior by default.
- `/student-request-details/contract` now shows live stay information instead of a fixed mock resident. Independent current/history/location queries preserve historical contracts when no current room exists (404 -> null). Valid stored HTTP(S) contract links open externally without forwarding the app JWT; provider access and link availability remain backend/operator responsibilities. Room Billing displays the current assignment’s billed total for the device’s current month using the existing personal invoice query.
- Student registration requests an email verification code and submits student details plus required Citizen ID and student-card files to the backend as multipart data.
- Student issue tickets submit category, title, description, and optional files to the backend as multipart data. The former separate student complaint form redirects to the unified ticket form.

## Confirmed Limitations

- Auth session handling stores `fullName` and `roles` returned by login/refresh in SecureStore, with JWT claims as the fallback for incomplete backend responses.
- Report Summary no longer offers PDF/Excel export because the backend provides no export endpoint.
- Attachments and document image paths commonly use `mock://` URIs; real media loading is not confirmed.
- Student ticket attachments are uploaded through the backend multipart API; ticket and comment files can be previewed/downloaded and user-uploaded files deleted.
- Notification administration reads paginated server logs and sends resident email through the existing notification API. Account activation reads backend users and academic profiles, then calls the existing user toggle API; rejection/history are not offered because the backend has no account-review contract.
- Some older student screens contain encoding artifacts and legacy styling patterns.


## Current Role Routing (2026-12-10)

- Only USER, STAFF, and ADMIN grant app access; role names accept the backend ROLE_ prefix and case variations.
- USER opens `/student/home`. STAFF and ADMIN open `/operations/dashboard`. The Admin Console uses `/admin/dashboard` and remains ADMIN-only.
- Ticket and invoice details under `/operations` are shared by STAFF and ADMIN. `/admin/system` and the legacy `/admin-details/system` show the existing restricted state to STAFF. Existing notification and noticeboard action guards continue to apply.
- MANAGER and STUDENT no longer grant route access. Unsupported-role accounts see an explanation and a logout action.
- Existing tab bookmarks and student, manager and admin detail URLs remain available. The route map documents both Dashboard bookmarks and other aliases. [Route map](architecture/ROUTE_MAP.md)

## Shared Staff/Admin Ticket And Invoice Integration

- Requests ticket cards open the live `/admin-details/ticket/[id]` Stack screen for STAFF and ADMIN. Workflow buttons follow backend allowedActions. Versioned lifecycle, priority, SLA deadlines and assignment commands persist through Phase 3 APIs; comments keep their existing multipart contract.
- Ticket mutations refresh detail, console lists, the shared Requests list, and dashboard counts. Ticket list loading reads all backend pages.
- Dashboard Billing opens `/admin-details/invoices`; invoice cards open `/admin-details/invoices/[id]`. STAFF and ADMIN can list/filter invoices, generate an invoice, inspect details, and confirm receipt through /confirm-payment with payment method, reference and note.
- Invoice creation resolves assignment labels to real resident/room names, validates a positive amount and YYYY-MM month, and shows assignment-loading failures. The console reuses the same invoice feature screen.
- Shared detail routes permit STAFF/ADMIN; the separate admin-console remains ADMIN-only. Noticeboard reading is shared with Staff; publishing/deletion remain Admin-only. The legacy ticket route redirects to the live ticket/transfer screens.

## Live Room Management And Assignments

- STAFF/ADMIN Manage has Rooms, Residents, and Locations views backed by `/api/building-nodes`, `/api/node-types`, `/api/residents`, and `/api/room-assignments`.
- Room cards use backend UUIDs in `/manager-details/room/[code]`; the parameter name is retained for compatibility. Resident details use `/manager-details/student/[id]` with backend user IDs. Both are live Stack screens showing contact information and current/scheduled/ended assignments.
- Add/edit/delete buildings, floors, and rooms through building-node APIs. Type and parent remain fixed when editing. Capacity, inherited gender policy, status, and description are persisted; the backend DTO has no rent, area, amenities, or bed contract, so those mock fields are not offered.
- Type names and parent relationships determine the hierarchy; seeded Building/Floor/Room levels are 1/3/4. New rooms use ACTIVE; parent locations use ENABLE. Never treat a Floor at level 3 as a room.
- Manual assignment calls `/api/room-assignments/assign-manual`; automatic assignment calls `/assign-auto`, including ENABLE rooms and resident moves. `/move-out` ends the current stay and cancels upcoming bookings while retaining their history. Successful operations invalidate room, stay history, invoice and report data.
- Forms validate calendar dates, room configuration and resident activity. The app can show capacity and gender suggestions from the current snapshot. The backend decides placement and computes occupancy; location create/update only sends editable fields. Deletion requires confirmation and is disabled for nodes with children, occupancy, or assignment history.
- Allocation refusals use `result[].rejectedValue` and display the server reason. `409 ROOM-001` allows retry without losing the draft. A missing response or server error refreshes data so the user can verify the result before submitting again.

## Resident Profile And Automatic Room Selection

- Staff/Admin resident detail combines the live user list, academic profile list matched by profile ID = user ID, personal documents by user ID, and assignment history. Staff can update supported contact fields through `/api/users/{id}`; academic profile editing remains resident-owned because its update endpoint always targets the authenticated user.
- Resident tab USER account cards link to the detail screen. Staff/Admin can preview resident document images from both the Documents review list and the resident detail screen using authenticated file requests. Pending review actions unlock only after the image renders; document status and rejection reasons remain visible in both places.
- The backend document upload contract accepts PNG, JPEG, GIF, and WebP images up to 5 MB; PDF is not supported by this endpoint.
- Automatic assignments start immediately and use the backend to validate capacity, gender policy, overlapping stays and preferences. The frontend keeps cancelled bookings visible in assignment history and excludes empty stay periods from capacity checks.

## Account Activation

- `/manager-dashboard-details/account-requests` now shows inactive USER accounts with academic profiles, loaded from `/api/users` and `/api/users/profile/student-profiles`.
- Staff/Admin can inspect the resident detail and documents, then confirm activation through `/api/users/toggle/{id}`. The app rechecks account activity immediately before toggling and refreshes related user queries afterward.
- Backend data does not distinguish a newly registered account from a previously deactivated resident. The screen labels both as inactive accounts and does not present unsupported rejection or approval-history actions.

## Live Statistics And Audit Log

- Dashboard links to live report, room statistics, and ticket statistics Stack screens. They read current building nodes, assignments, tickets, and transfers; room occupancy uses actual Room nodes and active assignments.
- Analytics endpoints `/api/analytics/overview`, `/residents`, and `/operations` are queried; the UI uses recorded monthly ticket counts when returned. Current backend analytics mixes sample KPIs/trends with a level-3-as-room assumption, while seeded rooms are level 4, so room totals and ticket breakdowns are derived from underlying records instead.
- Settings Activity Log reads one page of up to 10 entries at a time from `/api/audit-logs`. Previous/Next move between pages, and applying or resetting a filter returns to page one. Each card shows the raw action code and entity type. Select filters use distinct values collected from unfiltered audit pages and apply the backend exact-match filters.
- The former Report Summary mock PDF/Excel actions were removed because they did not produce files. The backend has no report-export endpoint in this scope.

## Staff/Admin Transfer Review

- Requests transfer cards open `/manager-details/transfer/[id]`, a live Stack detail screen for STAFF/ADMIN. It reads the transfer by ID and real resident, room, and assignment data.
- Staff/Admin send a single review PATCH. Approval with `toRoomId` asks the server to attempt the move immediately. Approval without a room waits for execution. Rejection requires a review note.
- Approved records show `WAITING`, `FAILED`, `MOVED`, or an unknown legacy outcome separately from the review decision. Staff/Admin can execute or retry approved, uncompleted records with `POST /api/transfer-request/{id}/execute`, reusing or changing the destination. Only `MOVED` confirms success. A conflict refreshes the transfer and affected room/stay caches.

## Notification Sending And History

- Admin previews account emails for selected people, a room/floor/block, all USER accounts, or all ADMIN/STAFF accounts. Location audiences use current room assignments and the building hierarchy.
- Staff/Admin read raw paginated GET /api/notifications/logs and event details with exact recipient, channel, and status filters from notification administration. The dashboard bell opens the personal inbox separately.
- QUEUED/SUCCESS/FAILED/DEAD are server-recorded states, not receipt/read confirmation. Current backend also marks SUCCESS on synchronous Kafka dispatch failure, limiting delivery reliability. No backend changes were made.

## Remaining Staff/Admin API Integration (2026-11-01)

- Ticket details support authenticated image preview and file download/open (PDF uses the device sharing/viewer sheet), confirmed attachment deletion, and up to five image/PDF files of 10 MB each per comment. Attachments on comments are displayed too. Native file copies use the application cache.
- Staff/Admin Settings links to its own password-change Stack route. Admin also sees System administration, accessible from console Users, for role-permission linking and permission management only. Account creation and USER/STAFF/ADMIN role membership editing now live in the operational Resident tab (ADMIN only, own role changes blocked). Navigation and node-type administration remain absent; room management still reads node types for its hierarchy.

### Resident account tools — 2026-11-23 (current)

- `/(admin)/resident` (title Residents): ADMIN có New account trên header và Edit roles tại từng account khác chính mình. STAFF/USER không có các controls này. Accounts vẫn liệt kê dữ liệu `/api/users`, gồm cả STAFF/ADMIN; không giới hạn thành student-only.
- Tạo dùng POST `/api/users`; backend mặc định inactive. Giữ Activate/Deactivate hiện có. Sửa membership dùng PUT `/api/users/{id}` chỉ với `{ roles }`; lựa chọn lấy tên thật từ GET `/api/roles`, hỗ trợ nhiều USER/STAFF/ADMIN và giữ nguyên role khác đã có.
- ADMIN guards tại giao diện/callback không thay server authorization: backend hiện chỉ yêu cầu authenticated cho create/update users, chưa giới hạn ADMIN. Backend read-only, không sửa trong lượt này. Role mới có thể cần đăng nhập lại để cập nhật token.
- System administration chỉ giữ Roles/Permissions; không xóa toàn bộ Admin Console hoặc các route khác. Báo cáo: `docs/ui-ux/reports/PHASE-4-RESIDENT-ACCOUNTS-REPORT.md`. Native UI verification: User-owned manual QA — Not performed by Codex.

### Resident account form refinement — 2026-11-23

- Sau phản hồi và hai ảnh thực tế của người dùng, Residents header dùng action New cùng min-height44/icon19/padding với SLA ở Requests. Accessible label vẫn Create account. Edit roles và View resident profile dùng cùng text16/22 bold; nhóm icon/text Edit roles được căn giữa bằng layout tường minh.
- ResidentAccountEditor bỏ autoFocus, giữ Next qua refs Email→Password→Phone; dùng FormField.focusAppearance=border để focus nằm trong khung thay vì outline ngoài bị cắt bởi scroll. Shared FormField mặc định outline không đổi. FormSheet có titleStyle/headerStyle opt-in, mặc định các modal khác không đổi.
- Role sheet: title20/28 xanh, divider, identity16/email13, guidance tách thành phần Roles, checkbox16 trong control40 có hitSlop4, bỏ stretch. Footer Cancel/Save ngang và wrap. Không sửa API/authorization hoặc keyboard owner; native cần người dùng nghiệm thu. Báo cáo `docs/ui-ux/reports/PHASE-4-RESIDENT-ACCOUNT-POLISH-REPORT.md`.

- Refinement tiếp theo theo yêu cầu: hai account action labels giảm còn14/20; bốn create fields dùng input14/20, padding dọc14, min-height48 và label12/16 theo Change password. Role choices bỏ outer border/background, checkbox14, visual-height32+hitSlop8 và gap16; không đổi state/payload/keyboard behavior. Tham chiếu `docs/ui-ux/reports/PHASE-4-RESIDENT-DENSITY-REPORT.md` cho trạng thái mới, các thông số ở báo cáo trước là lịch sử.
- The composer submits one request per distinct email using POST /api/notifications for EMAIL or WEBSOCKET, or /multi for both. SMS and PUSH require other recipient identifiers and are outside this email-based form.

## Personal In-App Notifications (2026-11-02)

- Authenticated accounts connect with STOMP to /ws/websocket, send the current stored JWT in CONNECT, and subscribe to /user/queue/notifications. Foreground reconnects obtain the latest token; background/logout deactivates the connection.
- Student Notification tab, Home preview and badges use paginated `/api/users/me/notifications`. The backend deduplicates general dispatches across channels and the student WebSocket handler refreshes the canonical list. Student inbox and incident unread counts refresh every 60 seconds while active, on focus and on resume.
- Student incident reads use the server read endpoint and `readAt`. The badge combines the global incident count with unread general notices on loaded pages. General notices retain device-local read flags. The in-screen Unread filter and bulk read apply to loaded items.
- Staff/Admin-only personal inboxes retain paginated `/api/notifications/logs`, a signed-in email and channel check, live event-ID deduplication, device-local read state and the 30-second interval. Send history remains separate. Accounts with both Student and operator roles use the self-scoped inbox.
- Admin composer labels WEBSOCKET as In-app and selects it by default. EMAIL remains separate or can be combined. Backend logs currently lack server-side per-user ownership enforcement; frontend filtering does not replace backend authorization. No backend source was changed.

## Notification Priority (2026-11-06)

- Backend source is at `D:\Study\DormlyBackend` and is read-only for app work. User requires frontend-only changes; report requested features blocked by missing backend support instead of modifying backend.
- Frontend supports Normal blue, Important amber, Emergency red backgrounds/badges in inbox/history and badges/icon colors in Home previews when a response supplies `priority` or `metadata.priority`. The current backend returns neither, so real inbox/history messages remain neutral. Live/history deduplication preserves priority when available.
- All backend priority source changes, the added migration and backend test were reverted at the user's request. No database migration was run by the agent.

## Student Ticket Workflow (2026-11-12)

- Home and Profile link to `/student-request-details/tickets`; cards open `/student-request-details/tickets/[id]` within the existing USER-protected Stack. The list supports search, all five backend status filters, refresh and newest-first order. Home ticket counts use real personal tickets; other Home mock sections remain unchanged.
- Self-scoped `/api/users/me/tickets` list/detail/comment APIs load actual ticket metadata, assignees, resolution notes, public comments and attachments. Queries are account-scoped, refresh on screen focus and poll every 30 seconds while focused. Creating a ticket opens its detail and invalidates ticket lists.
- Users can post text plus up to five PNG/JPEG/GIF/WebP/PDF files of 10 MB each. OPEN, IN_PROGRESS and RESOLVED accept comments; CLOSED/REJECTED lock sending while preserving drafts. Failed sends retain text/files; accepted comments update cache before refresh.
- Student detail reuses `TicketFiles` with an uploader-ID deletion predicate. Authenticated image preview, web download and native cache/share viewing work for ticket and comment attachments. Delete requires confirmation and removes accepted deletions from local query data before refresh. Missing uploader IDs never grant deletion. No backend files were changed.

- Personal info keyboard follow-up (2026-11-13): supersedes the earlier Android-resize/iOS-padding approach. The modal measures its window bottom against the keyboard screen position and reserves only the actual overlap; its sheet is bounded to the remaining viewport and focused inputs scroll into view. Native device verification is still required.

- App input keyboard audit (2026-11-13): form and search scroll hosts share `KeyboardAwareScrollView`, which reserves measured keyboard overlap and reveals focused inputs. Removed duplicate avoidance and delayed scroll-to-end in migrated forms. See `KEYBOARD_INPUT_AUDIT.md` for coverage and remaining device QA.

- Legacy ticket cleanup (2026-11-16): `/manager-details/ticket/[type]/[id]` is now a redirect only. Valid UUID ticket links open `/admin-details/ticket/[id]`; transfer links open `/manager-details/transfer/[id]`; sample/malformed IDs return to Requests. Removed unused legacy request UI, mock request/dashboard/activity datasets, mock-room-ticket helper and local student submission store. Live ticket/transfer screens keep their existing Stack routes and backend mutations.

## Ticket Phase 3 and payment receipt frontend (2026-11-16)

- TicketWorkflowPanel is shared by student and Staff/Admin detail screens. It supports claim/start/resolve/reject, reporter confirm/rework/reopen, Admin reopen review, priority, assignment and SLA deadline adjustments. Human reasons/notes and evidence are collected rather than fabricated. Console cards open detail for mutations instead of blindly advancing status/cycling priority.
- Command requests use expectedVersion and a per-submission Idempotency-Key. Uncertain network/5xx results expose an exact-request retry that preserves the original key, payload, files and version even after background refresh. 409/403/404 refresh detail and actions without automatic resubmission. Create/comment requests keep their source controller contract without blanket version/header requirements.
- Ticket history loads on demand with pagination and account/role-scoped query keys; reopening history includes review reasons. Student rendering excludes internal comments/history. Protected evidence deletion rejection keeps the file and refreshes the ticket.
- Payment forms collect CASH/BANK_TRANSFER, reference (required for transfer, <=100), note (<=500), prevent duplicate submission, preserve input on validation/network errors and refresh on 409 without retry. Stored evidence is read-only for students; old paid records without evidence are explicit. New confirmation paidAt values are displayed as UTC even though backend omits the suffix; legacy rows retain prior interpretation.
- No backend changes or activation were performed. Full SLA/confirmation behavior on pre-existing data requires the backend Phase 3 cutover; UI integration does not create processing cycles or activate a database. See TICKET_PHASE3_FRONTEND.md.

- Legacy tickets without phase3EnabledAt show activation guidance and hide lifecycle/SLA controls that need migrated processing cycles. Admin assignment remains available for cutover preflight; comments retain server allowedActions behavior.

## Invoice interface refinement (2026-11-16)

- Shared Staff/Admin billing now uses a compact collection overview, search, responsive All/Unpaid/Paid/Overdue tabs with counts, explicit sort choices and dense charge/resident/amount rows. Filtering, counts and badges share normalized due-aware status. Outstanding includes Unpaid plus Overdue; status tabs remain mutually exclusive. Focus refresh and a minute clock prevent stale status counts.
- Invoice detail uses a receipt layout with charge amount, status, resident/room, dates, notes and reference, plus structured recorded payment evidence. Record payment stays in a safe-area footer for collectable invoices; existing confirm-payment form/API and conflict handling are preserved. No negative header overlap or sample QR is used.
- Create form remains inside keyboard-aware scrolling; inline errors/retry and preserved drafts are retained. See INVOICE_UI.md for scope, behavior and visual QA.

## Ticket SLA reporting (2026-11-16)

- Kanban frontend is removed: no board route/screen/API adapter/invalidation. Requests remains the ticket work list. Backend is unchanged in this UI task.
- Staff Requests (Tickets group only) and Admin Tickets expose the protected /admin-details/ticket-metrics screen from a shared header SLA button. Analytics retains its report link.
- All ten real metrics are grouped into SLA/Speed/Quality; default TICKET_SLA. Compact selectable rows preserve counts/denominators and missing data versus true zero.
- Filters, methodology, supporting tickets and per-record dates/exclusions expand on demand. Record queries start only on expansion. Preserve LIVE cohort, UTC date validation, paging, account scoping, retries and stale-data protection.
## Payment demo scope (2026-11-16, user-confirmed)

- Backend/database remain read-only. User explicitly deferred real payment gateway integration and requested a mock payment screen.
- Student unpaid/overdue invoice detail links to /student-services/invoices/payment/[id]. This USER-protected screen reads only the owned invoice; bank/cash choices and simulation are local UI state. QR is an explicitly labelled icon placeholder, with no bank details/payment URL. Simulation never updates PAID, submits a payment or writes a transaction. Paid invoices cannot be simulated.
- Existing Staff/Admin recording of money already received through confirm-payment remains bookkeeping, separate from the deferred payment gateway. Real backend activation and live/native acceptance were not performed.

## Backend authorization exception (2026-11-16)

The user authorized backend/configuration/database work only for the Ticket Phase 3 cutover following `ticket-phase3-cutover.md`, including fixes necessary to make this activation operational. This exception does not authorize future backend work: ask the user before any later backend intervention. Real payment integration remains deferred. Cutover evidence is recorded in `TICKET_PHASE3_CUTOVER_2026-11-16.md`.

## SLA report chart presentation (2026-11-16)

The report now uses icon group tabs and selectable chart rows for all ten existing metrics. Rate bars retain a fixed 0–100% axis; speed bars use a separately labelled relative median-time comparison; closure/backlog use real category-count distributions. Missing samples stay distinct from true zero. Routes, APIs, UTC filters, LIVE cohort and on-demand records remain unchanged. See the latest UI_DECISIONS.md and TASK_HISTORY.md entries for presentation and verification.

## Requests search (2026-11-16)

Requests now supports independent ticket/transfer search queries, combined with existing filters and search-aware status counts. Tickets match code/title/reporter/ID; transfers match actual ID/reason and available user/room IDs/review notes (no separate code/title/names in the current DTO). Matching ignores case and Vietnamese accents and requires every entered term. The screen uses shared keyboard-aware scrolling; routes and backend/API contracts are unchanged.

## Student Home live integration (2026-11-17)

Home no longer imports the removed student-home mock dataset. Uses existing user/academic, room overview, personal ticket/transfer and owned invoice APIs, with account-scoped caches and independent error/loading states. Bills & deadlines replaces weather and links to existing invoice detail/list; no payment mutation or fixed monthly fee. Ticket statuses distinguish awaiting confirmation from closed/rejected, suppress cached counts on read failure and expose retry. Identity refreshes on focus, Home supports pull-to-refresh and the local greeting/due state updates each minute. Native authenticated E2E remains separate from render/unit checks.


## Dormly Everyday foundation (2026-11-18)

I00–I02 are implemented additively: canonical primitives/semantic light colors/type/spacing/radius in src/constants/dormly-tokens.js, re-exported through existing constants/theme.ts, plus opt-in dormly-* NativeWind utilities. Legacy theme exports/default utilities remain unchanged. Numeric RN styles supply fontVariant; installed NativeWind does not support tabular-nums on native. No screens/components, routes, API/data/auth/permission logic or dependencies migrated. I03 and Phase4 require new explicit approval. Baseline TSC46 and lint6 errors/6 warnings remain unchanged;125 tests pass. Native/runtime accessibility acceptance is still unverified.


## Current Everyday implementation scope (2026-11-18, I03)

I03 is now approved and implemented, superseding prior pending-I03 statements: three existing headers expose an opt-in everyday variant; their default remains legacy. Only operational Dashboard adopts the variant and pins its blue header above scrolling content, removing its overlap in the same batch. APIs/navigation/query/permission behavior remains unchanged. Native acceptance is pending (no ADB device attached). See docs/ui-ux/PHASE-3-I03-IMPLEMENTATION.md for inventory/validation. I04 and Phase4 still require separate approval.


## Dormly Everyday I04 — shared primitives (2026-11-18)

I04 adds ActionButton/IconButton and DataRow presentation, opt-in adapters in ManagementButton/InfoRow/ActionRow, and SectionCard section/grouped/elevated variants. Legacy defaults and all route/screen/header integrations remain intact. Typography and native numeric fontVariant reuse the existing theme. An isolated SharedPrimitivesShowcase is not registered as a route. See docs/ui-ux/reports/PHASE-3-I04-REPORT.md for validation and native limitations. I05 and Phase4 remain outside approval.


## Dormly Everyday I05 — forms presentation (2026-11-18)

I05 adds FormField/FieldLabel/FieldMessages/FormErrorSummary and FormSheet, with opt-in everyday adapters for ManagementInput/Choice/Sheet/Confirm. Legacy defaults remain; no production form/auth/profile/header/route migration. Native refs/events/selection and existing measured keyboard host are preserved. Features own validation, pending locks, submit and modal dismissal; pending on FormField is visual only unless caller also disables editing. FormsShowcase is isolated, not a route. Report: docs/ui-ux/reports/PHASE-3-I05-REPORT.md. I06 onward/Phase4 require separate approval; I04 native primitives remain unverified.


## Dormly Everyday I06 — search/filter/status (2026-11-18)

I06 adds SearchField, GroupTabs/FilterChip, SemanticBadge and explicit DomainStatusBadge display mappings, plus opt-in adapters for existing search/status/tab components. All production screen consumers still use legacy defaults; no route, query/matching/normalization or feature filter-state migration. StatusBadge still defaults to success only in legacy; Everyday omission is neutral. Ticket Everyday requires explicit status vs priority domain. I04/I05/I06 native fixtures remain unverified. Report: docs/ui-ux/reports/PHASE-3-I06-REPORT.md. I07/I08/Phase4 require separate approval.


## Dormly Everyday I07 — async/feedback presentation (2026-11-18)

I07 adds AsyncState (explicit loading/empty/no-match/error/refresh-error/stale/unavailable/forbidden/not-found) and persistent OperationFeedback (pending/success/error/validation-error/conflict/partial/uncertain), with opt-in adapters in HomeQueryFeedback, ManagementQueryState, ServiceState, TicketFeedback and InvoiceState. Production consumers remain legacy. Features own state precedence, cache, drafts, permissions and retry commands; no query or toast policy changes. AsyncFeedbackShowcase is isolated, not a route. I04–I07 Everyday native fixtures remain unverified. Report: docs/ui-ux/reports/PHASE-3-I07-REPORT.md. This approval supersedes earlier pending-I07 notes; I08/Phase4 remain unapproved/unstarted.


## Phase 3 validation/handoff (2026-11-19)

I00–I07 source implementation was revalidated:174 full tests and54 focused tests pass; targeted ESLint35 files clean. TypeScript45 and lint6 errors/6 warnings match I07 diagnostics. No production source/test/config changes in the validation task. ADB had no device; user chose to continue reporting with native QA pending. I04–I07 fixtures still lack native acceptance; F01/F02/F08 remain deferred. See docs/ui-ux/reports/PHASE-3-VALIDATION-REPORT.md and PHASE-3-SUMMARY.md. Phase status is pending native validation, not fully accepted. I08/Phase4 remain unapproved/unstarted.


## Login keyboard follow-up (2026-11-19)

WITHDRAWN at user request. Current Login/AuthKeyboardLayout/KeyboardAwareScrollView no longer contain focusScrollMode or the measured-mode fix. The shared host uses the original native scroll helper and measured overlap padding; Profile edit modal keeps its separate existing implementation. No KeyboardAvoidingView or react-native-keyboard-controller usage is declared in current source/dependency manifests. Current checkout has120 passing tests/46 TypeScript diagnostics; do not reuse Phase3 historical totals as its current validation. See docs/ui-ux/reports/PHASE-3-QA-LOGIN-ROLLBACK-REPORT.md.

## Shared keyboard controller (2026-11-19 — supersedes rollback architecture notes)

User subsequently approved a library-based keyboard fix with Reanimated. Root KeyboardProvider and the shared KeyboardAwareScrollView now use react-native-keyboard-controller1.22.7 with existing Reanimated4.7.1; Profile edit modal also delegates to this host. One owner handles keyboard-synchronized scroll/insets; no extra KeyboardAvoidingView or manual measurement. Preserve native Next/Done, controlled values, APIs and guards. Horizontal/web keep plain RN scrolling. Login and Register fields verified on Android16/Expo Go; Profile/Staff/Admin native matrix pending. Current121 tests pass; TS46 and lint6 errors/6 warnings unchanged from fresh baseline. See docs/ui-ux/reports/PHASE-3-KEYBOARD-CONTROLLER-REPORT.md. Historical Phase3 components absent from the current checkout are not restored; I08/Phase4 not started.

## A1 feedback và compatibility follow-up — 2026-11-23

QuickAction/DataRow navigation/EverydayChoice inline-only hosts opt out of NativeWind JSX interop để giữ function styles. ActionButton/IconButton/SelectionControls resolve pressed/hovered thành concrete style arrays, giữ className và caller callbacks. patches/react-native-css-interop+0.2.7.patch và patches/sonner-native+0.27.0.patch xử lý eager ImageBackground registration và Reanimated dependency arguments trên native; postinstall hiện có áp dụng patches, không upgrade packages. Student Invoice details được thu gọn theo phản hồi, giữ đủ thông tin/payment/query/navigation. Final186 tests pass; TS46 và lint6 errors/6 warnings giống baseline. Native acceptance pending; xem docs/ui-ux/reports/PHASE-4-A1-FIX-REPORT.md.

## Phase4 / A2 — Operational Requests (2026-11-23)

Requests dùng chung STAFF/ADMIN đã adopt Everyday: GroupTabs, RequestSearchBar Everyday, FilterChip, AsyncState, grouped domain rows và status/priority badges riêng. Row presentation nằm src/components/manager-requests/RequestListRows.tsx. Giữ6 states/defaults,2 queries, search/filter/count order, refresh, exact detail routes và SLA-only-Tickets; shared SLA button thêm Everyday opt-in48, legacy console giữ nguyên. Counts unavailable không fake0; failed refresh giữ cached rows/global error policy cũ. Header/safe area/bottom tabs/patches/API không đổi. Fresh186→196 tests pass; TS46 và lint6 errors/6 warnings output giống baseline; targeted lint3 files pass. Native QA user-owned pending. Report docs/ui-ux/reports/PHASE-4-A2-REPORT.md; dừng trước A3.

## Requests rollback sau A2 — 2026-11-23 (current)

Người dùng không chấp thuận layout A2 vì quá to/nhiều cuộn filters/groups không nổi bật. Hiện Requests trở về layout/search/filters/feedback/transfer/SLA trước A2; hai group tabs flex1 blue/purple cũ. Chỉ giữ TicketRequestRow mới từ manager-requests/RequestListRows.tsx trong card bo góc, file component không đổi. Groups giữ selected a11y semantics; query/search/filter/routes/permissions/patches nguyên vẹn. Legacy target/count limitations quay lại theo UI cũ.196/196 tests pass; TS46 và lint6 errors/6 warnings output giống fresh baseline. Report docs/ui-ux/reports/PHASE-4-A2-ROLLBACK-REPORT.md; native QA user-owned pending, chưa A3.

## Requests group tabs — Dashboard identity (2026-11-23, current)

Theo yêu cầu mới, Tickets dùng Dashboard orange#F97316/tint#FFEDD5, Transfers blue#2563EB/tint#DBEAFE. Hai tab ngang flex1, label14/20 dark ink, selected tint/bottom accent, min48, focus outline/native opacity; chữ lớn đổi icon-label thành cột. Chỉ thay hai group tabs, giữ legacy filters/search/transfer và TicketRequestRow mới.196 tests pass; TS46/lint6 errors+6 warnings giống fresh baseline; native QA user-owned pending. Report docs/ui-ux/reports/PHASE-4-A2-TABS-REPORT.md.

## Icon surfaces follow-up — 2026-11-23

Selected tab icon fills đậm hơn button tint: Tickets#FED7AA, Transfers#BFDBFE; inactive giữ#FFEDD5/#DBEAFE. Home blue quick-action icon đổi sang action.secondaryPressed khi pressed bằng native Pressable render children, normal/Emergency giữ nguyên. Không đổi routes/data/layout/patches.196 tests và16 targeted pass; TS46/lint6 errors+6 warnings byte-identical baseline. Report docs/ui-ux/reports/PHASE-4-ICON-SURFACES-REPORT.md; native QA user-owned pending.

## Phase4 / A3 — Admin Overview (2026-11-23)

Console Overview đã adopt Everyday:6 counts thành Accounts/Operations groups,2→1 columns khi hẹp/chữ lớn,4 compact quick actions giữ routes/subtitles/order. MetricTile thêm presentation everyday opt-in, default legacy unchanged. Missing/non-finite count không giả0, loading/error precedence vẫn ẩn cached metrics/actions; explicit Retry dùng refetch. Data-loaded copy không health guarantee; literal bell3 giữ nguyên/bell→Notices, chỉ touch target48. Query/API/auth/header shell/bottom tabs/patches không đổi.202 tests pass; TS46/lint6 errors+6 warnings output giống baseline. Report docs/ui-ux/reports/PHASE-4-A3-REPORT.md; native QA user-owned pending, dừng trước B1.

## A3 correction — actual operational landing (2026-11-23, current)

Root src/app/index.tsx redirects BOTH ADMIN/STAFF to /(admin)/dashboard (title Admin Dashboard), not /(admin-console)/dashboard (Admin Overview). Prior A3 changed console only, which missed the user-visible target. Correction migrates actual operational Dashboard with existing2 summary metrics/9 links/inbox, Everyday DetailLinkCard opt-in and grouped surfaces. Console A3 preserved separately; do not merge contracts or change redirects to hide scope error. Header only2 numeric SVG offsets fix .57 warning, geometry/colors unchanged.206 tests pass; TS46/lint6 errors+6 warnings baseline retained. Report docs/ui-ux/reports/PHASE-4-A3-CORRECTION-REPORT.md; native QA user-owned pending.

## Operational Dashboard rollback — 2026-11-23 (current)

Người dùng rút thiết kế A3 correction. /(admin)/dashboard và DetailLinkCard đã khôi phục từng byte pre-correction snapshot; metric/cards/rows/feedback/bell legacy trở lại. Giữ SVG numeric offsets0.57, không warning string .57; không đổi Console Overview/MetricTile hoặc Requests/Home refinements.206 tests pass,10 focused pass, targeted lint pass; TS46/lint6 errors+6 warnings baseline giữ nguyên. Report docs/ui-ux/reports/PHASE-4-A3-ROLLBACK-REPORT.md. Không tiếp tục redesign Dashboard hoặc batch khác.


## 2026-11-28 — Ticket Detail: history, files và visibility switch

Chỉ manager `/admin-details/ticket/[id]`: Description dùng lại icon xanh trong tile xanh; comment body là text thường. Các detail sections dùng cùng shadow explicit `0px 2px 8px rgba(15, 23, 42, 0.06)` như Summary/Actions. History compact hiển thị timeline event/actor/time/status/note và reopening review metadata. Switch visibility dùng controlled native `Switch`, giữ default internal và payload hiện có.

`TicketFiles` thêm opt-in `presentation="compact"` cho manager attachments/comment files: row icon/name/type/size và controls; fullscreen image viewer có retry/download/close; PDF/tệp khác dùng document information và native open/download qua luồng authenticated hiện tại. Không embed PDF renderer. Default legacy giữ nguyên cho Student. URL guard, quyền xóa, evidence protection và queries không đổi. Native visual QA chưa chạy. Xem `docs/ui-ux/reports/PHASE-4-TICKET-FILE-POLISH-REPORT.md`.


## Report Summary charts — 2026-12-03

`/manager-dashboard-details/report-summary` vẫn dùng query `['operational-insights']`/getOperationalInsights, roomInsights, manager header và refresh. Chỉ mode report có ReportSummaryContent/ReportCharts: occupancy/status/building bars, grouped monthly created/resolved columns và expandable values. Existing theme/NativeWind, compact density; không thêm dependency. Monthly source fallback ưu tiên operations nonempty → overview; missing không giả0, status lạ không bị bỏ; cached error có disclosure. SLA route không đổi. Hai shared modes rooms/operations giữ legacy. Native QA chưa chạy; xem report `docs/ui-ux/reports/PHASE-4-REPORT-SUMMARY-CHARTS-REPORT.md`.


## Room Statistics — 2026-12-03

Dashboard → Room statistics → `/manager-dashboard-details/room-overview` dùng `RoomStatisticsContent` trong `LiveAnalyticsScreen mode="rooms"`. Bed occupancy có percentage/occupied/total/vacant và total/full-room counts; building comparison dùng tỷ lệ occupied/capacity, mỗi building mở/thu gọn floors độc lập (mặc định đóng), kèm bed/full-room counts. Capacity0 hiện `—`, overcapacity giữ raw value và cảnh báo, chỉ clamp bar geometry. Missing-building/floor breakdown có empty copy riêng.

Giữ query `['operational-insights']`, roomInsights/current assignment logic, header/back/pull refresh/retry và cached-data policy; stale cached figures có disclosure. Existing theme/NativeWind/SectionCard và ComparisonBar, density13–16/percentage20/padding12/radius16/touch48; large-type/narrow summary stack. Report Summary/Ticket Statistics giữ presentation hiện tại. Không thêm dependency hoặc backend change; native visual QA chưa chạy. Xem `docs/ui-ux/reports/PHASE-4-ROOM-STATISTICS-REPORT.md`.


## 2026-12-03 — Room metric emphasis và Ticket Statistics

Room Statistics: Total rooms/Full rooms/Vacant beds dùng `StatisticsMetrics` với nền blue/amber/green, top accent và số20/700; label13, padding12/radius12, ba cột và stack khi width<360 hoặc fontScale>1.3. Không đổi occupancy/building/floor data hoặc controls.

Dashboard → Ticket statistics → `/manager-dashboard-details/issue-complaint-stats` dùng `TicketStatisticsContent`: total tickets; Open/In progress/Resolved metric tiles; pending transfers riêng; status share bars; category bars xếp count giảm dần; monthly Created/Resolved chart và expandable values; SLA CTA giữ route. Ticket accents cam theo Dashboard/Requests, status semantic blue/amber/green/red/slate, shared header xanh. Reuse existing chart/data helpers, không thêm dependency. Missing monthly/zero/unknown statuses/stale states giữ rõ; query/back/pull refresh không đổi. Report Summary giữ UI. Chưa native visual acceptance. Xem `docs/ui-ux/reports/PHASE-4-TICKET-STATISTICS-REPORT.md`.


## 2026-12-03 — Dashboard Notifications redesign

`/manager-dashboard-details/notifications` (Dashboard → Notifications) có Admin tabs Send notification/Send history trong HeaderChrome, dùng ManagementListTabs. Cả2 panes giữ mounted để giữ draft/filter/expanded state; hidden pane chặn pointer/a11y, đổi tab dismiss keyboard và scroll top. Staff chỉ thấy sending history và note quyền gửi. Không đổi personal notification-inbox hoặc bell entry.

Composer chia Recipients/Notification content/Delivery cards, FormField border-focus, priority và channel choices min48, recipient preview và send summary/action. Giữ payload/trim/duplicate guard/pending lock, partial failure/draft và invalidations. History có exact-recipient Apply, channel/server status choices, compact icon-only Refresh, white log cards với channel/status/priority/date và expandable full message/event/source/retry/processed/error details. Known priority dùng palette thật, unknown không đoán; server SUCCESS không đồng nghĩa đã đọc/nhận. Queries/pagination/lazy fresh details giữ nguyên. Text13–16/padding12/radius16; no new dependencies. Native QA chưa chạy. Báo cáo `docs/ui-ux/reports/PHASE-4-NOTIFICATIONS-REDESIGN-REPORT.md`.


## 2026-12-03 — Notifications redesign withdrawn / rollback (hiện hành)

Theo yêu cầu hoàn tác của người dùng, Dashboard Notifications đã khôi phục từng byte4 source files từ snapshot trước redesign. Send form và sending history trở lại cùng một màn cuộn; bỏ2 tabs và presentation mới. Xóa riêng NotificationPresentation.tsx và notifications-screen.test.cjs được tạo trong redesign bị rút. Priority selector/recipient picker/history UI cũ trở lại, API/domain/query không đổi.

Mục Dashboard Notifications redesign ngay trước là lịch sử đã bị rút, không là chỉ dẫn tái triển khai. Report Summary/Room Statistics/Ticket Statistics và mọi source/tests ngoài rollback giữ nguyên hash. Giữ báo cáo lịch sử; xem `docs/ui-ux/reports/PHASE-4-NOTIFICATIONS-ROLLBACK-REPORT.md`. Không stage/commit.


## 2026-12-03 — Notifications tabs và Audience (scope hiện hành)

Người dùng cho phép lại riêng2 Admin tabs Send notification/Send history và redesign Audience tại `/manager-dashboard-details/notifications`. Tabs dùng ManagementListTabs trong HeaderChrome, panes giữ mounted/draft/filter; hidden pane tắt pointer/a11y; chuyển tab dismiss keyboard/scroll top. Staff chỉ history theo quyền cũ. AdminNotificationComposer (title/message/priority/channels/send) và NotificationHistory giữ nguyên từng byte trong batch này; không áp lại redesign toàn màn đã rút.

Audience dùng grid2 cột với icon/selection rõ, stack ở width<360/fontScale>1.3; picker theo phòng/tầng/block có search và full path/radio selection. People search có tên/email và add control. RecipientPreview có số lượng, selected location label, group expand/collapse, danh sách có số thứ tự/scroll giới hạn240 nhưng giữ mọi email; People luôn thấy danh sách và nút Remove riêng min48, disabled khi pending. Text13–14/card radius12/tile28; reuse theme/FormField. Controller/query/current assignment/role/dedup logic không đổi. Không thêm dependencies hoặc actual send. Native QA chưa chạy; xem `docs/ui-ux/reports/PHASE-4-NOTIFICATION-AUDIENCE-TABS-REPORT.md`.


## 2026-12-03 — Notification form compact polish

Theo yêu cầu mới, AudienceChoices giảm minHeight56→48, padding12→horizontal10/vertical8, icon18→16 và label14→13; giữ grid/selection/large-type behavior. In-app/Email dùng NotificationOptionGroup dạng multi-checkbox có blue tint/explicit border, Priority cùng pattern single-radio với Normal blue/Important amber/Emergency red. Label14, option text13, target48/radius12.

Title/Message dùng FormField border-focus với text14/padding12 và minHeight48/90, thống nhất labels/viền/spacing. Giữ defaults, controlled values, gửi/kênh/priority payload/pending guards; NotificationPrioritySelector legacy không sửa. Tabs/Audience sub-pickers/preview/history giữ thiết kế hiện tại. Không dependency hoặc actual send; native QA chưa chạy. Báo cáo `docs/ui-ux/reports/PHASE-4-NOTIFICATION-FORM-POLISH-REPORT.md`.


## 2026-12-03 — Send history compact Residents filters

Send history dùng ManagementFilterPanel cùng Residents, opt-in `compact` xếp group label/options ngang ở width≥360/fontScale≤1.3 (header/icon/chip gọn); mặc định shared panel vẫn layout cũ. Channel/Status mở sẵn, thu gọn riêng từng group, chip horizontal scroll và target48. Recipient giữ exact-match Apply.

NotificationHistory cung cấp render slots filters/heading/content để route có4 direct scroll children; heading/count/ListRefreshButton dùng sticky index2, HeaderScrollView dịch theo spacer sẵn có. Filters dùng ScrollHeaderFilters khi history active, tái sử dụng continuous header collapse/reduced motion; Send pane giữ mounted. Selected filter values, recipient draft và expanded log rows giữ state; filter group disclosure có thể trở về mở khi chuyển tab.

History cards trắng/radius16/padding12/shadow0.06, icon28/glyph18, text14/caption13, badge server status và priority thật. Full selectable message/metadata/error mở rộng; fresh lazy query/pagination/API không đổi. SUCCESS không là read receipt, missing priority neutral; unavailable total hiện `—`. Composer/Audience/other screens giữ scope hiện tại. Native sticky/collapse/keyboard QA chưa chạy; xem `docs/ui-ux/reports/PHASE-4-NOTIFICATION-HISTORY-REPORT.md`.


## 2026-12-03 — Send history text density correction

Theo yêu cầu giảm size sau khi match font, riêng Send history dùng body/label13/18 thay14/20, metadata12/16 thay13/18; list heading giữ14. Font hệ thống và weight theo roles của Send notification giữ nguyên. Local historyTypography trong feature card dùng chung cho history/filter/input/action text; shared theme và Send notification không đổi. Giữ font scaling, vùng chạm48, layout/filters/sticky/header/query/guards. Không dùng lại size lớn hơn để ép đồng nhất khi chưa có yêu cầu. Native QA chưa chạy; xem `docs/ui-ux/reports/PHASE-4-NOTIFICATION-TEXT-SIZE-REPORT.md`.


## 2026-12-03 — Residents filter size và Room Detail

Residents `/(admin)/resident`: Accounts/Documents filter labels/chips và local search text dùng13/18, giữ blue/purple/selection/collapse/query defaults. Không đổi card text hoặc typography shared defaults.

`/manager-details/room/[code]` (node id thực tế) chỉ room branch dùng RoomDetailPresentation: name16/status/full hierarchy path; current/capacity/vacancy và inherited gender/type; full description trong tinted block; Edit/Assign/Delete actions gọn. Current residents/history header14, rows13 và metadata12; preserve profile/room/contract/move-out links, dates/notes/assignedBy và confirmation. ResidentAssignments chỉ opt-in compact từ room detail, default legacy/Resident Detail giữ. Building/floor branch giữ legacy. Query/current assignment/canDelete/editor/confirmation logic không đổi. Không thêm dữ liệu area/rent/amenities mà ManagedNode hiện không có.

Font hệ thống theo lựa chọn hiện hành, body13/caption12/section14/padding12/radius12–16, targets48; no new dependencies. Native QA chưa chạy; xem `docs/ui-ux/reports/PHASE-4-RESIDENT-FILTER-ROOM-DETAIL-REPORT.md`.


## 2026-12-03 — Resident Detail compact redesign

`/manager-details/student/[id]` dùng LiveResidentDetailScreen: identity/avatar thật hoặc initials fallback, status và current room paths từ active assignments tại data.asOf, contact fields và Edit contact/Assign-change actions. Inactive vẫn disable assign. Mọi active room records được hiển thị, không tự chọn một room khi có nhiều assignment; missing room node có fallback riêng.

Academic profile giữ studentCode/major/identityNumber/study period; Living preferences giữ sleep/wake/roommate preference/traits. Personal documents có counts/status/reject reason/date và View file dùng preview hiện có. Review actions vẫn ở Resident tab. History opt-in ResidentAssignments compact như Room Detail, giữ current/scheduled/ended/contract/move-out flows. Queries/role filter/controller/editor/preview/refresh không đổi. Font hệ thống/body13/caption12/heading14/name16/padding12/radius16/targets48, no new dependencies. Native QA chưa chạy; xem `docs/ui-ux/reports/PHASE-4-RESIDENT-DETAIL-REPORT.md`.


## 2026-12-03 — Detail information hierarchy

Resident Detail `/manager-details/student/[id]` và Room Detail `/manager-details/room/[code]` có top accent xanh trên summary; tên16/700, status12/600. Resident current room tách room name14/600 khỏi full hierarchy12; contact group và ResidentField values13/500 giúp phân biệt label/value. Room Location full path13/500 riêng; occupancy ratio16/700 và vacancy16/600 chia2 cột (stack khi width<360/fontScale>1.3), giữ capacity unavailable/overcapacity. Gender/type13/600. Không tăng body13/caption12 hoặc đổi font hệ thống, không thay query/actions/API/shared defaults. Native visual QA chưa chạy. Xem `docs/ui-ux/reports/PHASE-4-DETAIL-HIERARCHY-REPORT.md`.


## 2026-12-03 — Ticket overview Option B / transfer Option A

Ticket Statistics `/manager-dashboard-details/issue-complaint-stats`, mode operations: riêng Ticket overview dùng banner xanh primary với ticket icon/divider/total;3 status pills Open amber/In progress blue/Resolved green với icon/label/count ngang, stack khi width<360 hoặc fontScale>1.3. Pending transfers dùng row riêng có divider/icon xanh như Option A, không dùng nền toàn row Option B. Row vẫn read-only như trước; không thêm chevron giả hoặc navigation chưa có. Giữ heading icon cam và các charts/status/category/monthly/SLA/query/refresh. Không đổi StatisticsMetrics dùng ở Room Statistics. Font hệ thống, body14/caption12/number16 và total20 theo tokens hiện tại; native QA chưa chạy. Báo cáo `docs/ui-ux/reports/PHASE-4-TICKET-OVERVIEW-REPORT.md`.


## 2026-12-03 — Total tickets soft banner correction

Theo phản hồi, riêng Total tickets tại Ticket Statistics đổi nền sang colors.action.secondary, icon/text sang colors.action.onSecondary; divider neutral. Bỏ2 View ellipse absolute tạo wave lỗi. Giữ layout/counts/status/transfer/charts/font/size. Thay thế lựa chọn banner xanh đậm/waves của batch trước. Native QA chưa chạy. Report `docs/ui-ux/reports/PHASE-4-TICKET-OVERVIEW-SOFT-REPORT.md`.


## 2026-12-03 — TotalTicketsBanner specification

Theo pasted task mới, riêng Total tickets dùng local TotalTicketsBanner: calm horizontal SVG gradient #3268B7→#376CB9, minHeight60/radius12/padding16×10, outline ticket24/divider1×30 white50%/dynamic count28/700/tabular/label14/500 trong một foreground row. Single SVG Bézier wave góc dưới phải45%, white opacity0.12, clipped, pointerEvents none và đứng sau content. Không ellipse hoặc interaction. Thay thế banner nhạt không họa tiết của correction trước theo yêu cầu mới. Font hệ thống/scaling giữ; toàn bộ status/pending/charts/SLA source sau banner giữ từng byte. Native visual verification: Not run — user-owned. Báo cáo `docs/ui-ux/reports/TICKET-OVERVIEW-BANNER-REPORT.md`.


## 2026-12-03 — Room Statistics KPI banners

`/manager-dashboard-details/room-overview` mode rooms: Total rooms dùng StatisticsKpiBanner giống Total tickets, business-outline/blue gradient/single SVG wave/count28/label14; Full rooms amber và Vacant beds green thành2 inline icon-label-count pills, caption12/value16, responsive stack width<360/fontScale>1.3. Không phải3 banners cao. Tách local Ticket banner thành shared feature StatisticsKpiBanner; TotalTicketsBanner wrapper giữ nguyên output/gradientId/accessibility label. Occupancy/building/floor/query/refetch/counts không đổi. Native visual verification chưa chạy, do user. Báo cáo `docs/ui-ux/reports/PHASE-4-ROOM-KPI-BANNERS-REPORT.md`.


## 2026-12-03 — Modal Edit room và Assign resident

Room actions tại `/manager-details/room/[code]` mở bottom sheet dùng FormSheet với icon tiêu đề, vùng cuộn và Cancel cùng nút chính cố định. Edit room hiển thị vị trí và loại phòng chỉ đọc, nhóm Room details và Room policies. Assign resident chia bước chọn cư dân, phòng, thời gian và thông tin bổ sung. Chế độ thủ công vẫn chọn sẵn phòng đang xem. Giữ cách chọn tự động và có nhắc khi cư dân đang ở phòng khác. Chỉ bật giao diện này từ Room Detail khi node là phòng. Báo cáo `docs/ui-ux/reports/PHASE-4-ROOM-EDITOR-MODALS-REPORT.md`.


## 2026-12-03 — Cỡ chữ modal theo Room Detail

**Chuẩn cỡ chữ cho thiết kế mới:** lấy Room Detail làm mốc. Dùng font hệ thống, nội dung/nhãn/ô nhập/nút 13sp (dòng 18), chữ phụ và hướng dẫn 12sp (dòng 16), tiêu đề nhóm 14sp (dòng 20), tên chính và tiêu đề modal 16sp (dòng 22). Tạo thứ bậc bằng độ đậm, màu và khoảng cách. Giữ khả năng phóng chữ của hệ thống và vùng chạm hiện có. Quyết định này thay chuẩn size form cũ khi thiết kế mới hoặc sửa UI theo yêu cầu.

Edit room và Assign resident đã dùng thang này, gồm cả danh sách chọn, tìm kiếm và hướng dẫn ngày. Báo cáo `docs/ui-ux/reports/PHASE-4-ROOM-MODAL-TYPOGRAPHY-REPORT.md`.


## 2026-12-03 — Phòng đích cố định khi phân phòng từ Room Detail

Assign resident tại `/manager-details/room/[code]` hiển thị đường dẫn phòng đích chỉ đọc và gửi ID của chính phòng trong route context bằng chế độ thủ công. Modal bỏ chọn phòng và tự động. Nếu phòng không nhận phân công, hiện lý do và khóa nút. Quyết định này thay hành vi chọn sẵn phòng nhưng vẫn cho đổi chế độ trong batch modal trước. Luồng phân phòng tổng quát và Resident Detail vẫn có lựa chọn phương thức. Báo cáo `docs/ui-ux/reports/PHASE-4-ROOM-FIXED-ASSIGNMENT-REPORT.md`.


## 2026-12-03 — Đồng bộ Room Detail và Resident Detail

Edit room dùng nền xanh lá cho ACTIVE, xanh dương cho ENABLE, đỏ nhạt cho DISABLED, giữ nguyên mã. Footer FormSheet trong nhóm editor có hai nút cùng chiều rộng. Resident Detail dùng summary trắng bỏ viền xanh đậm, icon vị trí, thông tin liên hệ với vạch phân cách và card lịch sử cùng kiểu Room Detail. Edit resident contact và Assign / change room dùng bottom sheet theo thang chữ Room Detail. Từ Resident Detail, cư dân là dữ liệu cố định, còn phương thức và phòng đích có thể chọn. Từ Room Detail, phòng đích cố định. Báo cáo `docs/ui-ux/reports/PHASE-4-RESIDENT-ROOM-STYLE-REPORT.md`.


## 2026-12-03 — Academic profile, Living preferences và lịch sử cư dân

Resident Detail tại `/manager-details/student/[id]` nhóm Academic profile thành các cặp hai cột có đường kẻ, chia giờ ngủ và giờ thức, giữ mô tả bạn cùng phòng đầy đủ và hiển thị đặc điểm dạng nhãn. Các cặp xếp dọc trên màn hẹp hoặc chữ lớn. Room assignment history chỉ hiển thị thông tin, bỏ liên kết phòng/hồ sơ và nút trong card. Thao tác phân phòng trên summary dùng hai dòng Assign và Change room. Báo cáo `docs/ui-ux/reports/PHASE-4-RESIDENT-PROFILE-HISTORY-REPORT.md`.


## 2026-12-03 — Modal Manage, Floor Detail và Building Detail

Manage dùng bottom sheet theo Room Detail cho Assign resident, Add location và Edit location. Hàng Cancel và nút chính có cùng chiều rộng và cố định. Add location cho chọn loại và vị trí cha, còn Edit location hiển thị thông tin đó ở đầu dưới dạng chỉ đọc. Assign resident từ Manage giữ chọn cư dân, chọn phòng hoặc tự động. Building/Floor Detail đi qua route hiện có `/manager-details/room/[code]`, dùng summary trắng có đường dẫn, loại, giới tính và badge trạng thái, mô tả riêng cùng danh sách tầng hoặc phòng trực thuộc. Child rows giữ route theo ID và delete giữ guard hiện có. Báo cáo `docs/ui-ux/reports/PHASE-4-MANAGE-LOCATION-REDESIGN-REPORT.md`.


## 2026-12-03 — Phân quyền và nguồn dữ liệu cư dân

Các nghiệp vụ phòng, cư dân, giấy tờ, hóa đơn và người nhận theo cư dân đọc `GET /api/residents`. Admin giữ `GET /api/users` cho quản trị tài khoản và chọn Staff/Admin. Staff được xem hồ sơ, duyệt giấy tờ và phân phòng. Thêm/sửa/xóa vị trí, sửa liên hệ người khác, kích hoạt tài khoản và Activity Log dành cho Admin. Phân phòng tự động gọi backend `assign-auto` vì danh sách cư dân không có trường giới tính. Role MANAGER được hoãn. Xem `docs/ui-ux/reports/PHASE-4-BACKEND-ACCESS-REPORT.md`.

## 2026-12-05 — Đồng bộ Ticket KPI và Incidents

Staff/Admin dùng SLA report tại `/admin-details/ticket-metrics`. Tỷ lệ yêu cầu mở lại và tỷ lệ duyệt tính trên số ticket đủ điều kiện. Record drill-down gửi cùng bộ lọc và `asOf` của summary. Lọc ngày theo giờ Việt Nam và bao gồm toàn bộ ngày kết thúc.

Dashboard mở Incidents cho Staff/Admin để theo dõi sự cố điện, nước và Wi-Fi theo khu vực. API quản lý lưu timeline công khai/nội bộ, link ticket và log giao nhận. Thao tác gửi `Idempotency-Key`, các thay đổi chi tiết/timeline gửi thêm `expectedVersion`. Student xem qua API `/api/users/me/incidents` từ Home, form báo sự cố, inbox hoặc ticket liên quan. Các ticket giữ quy trình độc lập. Role MANAGER vẫn hoãn theo quyết định trước đó. Backend được dùng để đối chiếu hợp đồng và giữ ở chế độ chỉ đọc.

## Header dùng chung toàn ứng dụng — 2026-12-09

Các màn Student, Staff và Admin đã có header dùng kiểu mặc định của `DormlyHeader`. Login, Register và Forgot password sử dụng `AuthKeyboardLayout` với `ScreenWrapper` và `KeyboardAwareScrollView`. Tiêu đề và mô tả của ba màn nằm trong nội dung biểu mẫu.

## Nguồn Monthly ticket activity — 2026-12-09

Ticket Statistics và Report Summary tiếp tục dùng `operations.resolutionTrends` và dự phòng `overview.ticketVolume` khi operations trống. Analytics hiện trả tháng Jan–Dec của năm hiện tại. Mobile lọc theo tháng lịch gồm tháng hiện tại, giữ tháng không có dữ liệu là — và hiển thị phần dữ liệu đã báo cáo. Tỷ lệ kỳ dùng tổng resolved trên tổng created khi có đủ số liệu của kỳ. Tỷ lệ từng tháng tính riêng từ hai số đếm của tháng tương ứng.

## Bộ lọc SLA report — 2026-12-09

`TicketMetricsScreen` giữ bộ lọc đã áp dụng. `MetricFilters` giữ bản nháp khi modal đang mở và dùng query tham chiếu khu vực, người phụ trách theo tài khoản. Giữ quy đổi ngày Việt Nam và quy tắc ngày kết thúc bao gồm cả ngày. Summary và records tiếp tục dùng filter đã áp dụng, records giữ mốc `asOf` từ summary.
