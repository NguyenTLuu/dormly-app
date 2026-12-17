# Screen Requirements

> **UI scope hiện hành — 23/11/2026:** User đã hủy toàn bộ plans/roadmaps redesign cũ. Các functional requirements/source contracts trong tài liệu vẫn được giữ; visual migration schedules không còn hiệu lực. Chỉ sửa screen được yêu cầu, giữ consistency với các screen liên quan theo [Current UI workflow](ui-ux/CURRENT-UI-WORKFLOW.md).

## Collapsible current headers — 2026-11-26

- Reanimated4.7.1: useAnimatedReaction trong header/filter không truyền dependency array trên native. Project Worklets Babel plugin tự capture closures; không suppress warning hoặc đổi scroll/filter logic.
- All existing blue/wave DormlyHeader consumers use screen-local ScrollHeaderScope and HeaderScrollView/HeaderFlatList. Main headers stay outside scrolling content; existing Back/rightAction callbacks and safe areas remain.
- Expanded giữ title/subtitle/wave hiện có; compact min content56/title20/26, subtitle/wave vẫn mounted với chiều cao0. Từ26/11/2026, collapse progress liên tục theo scrollY/chênh lệch chrome đo thực tế; không threshold, scroll lock hay timing theo event. HeaderChrome overlay với main viewport cố định và measured leading spacer. Offset âm clamp0; short/empty content chỉ phản ánh offset thực tế, không ép snap. Respect reduced motion; đo text/custom/actions/font scale, giữ safe area/status bar/keyboard host. Home giữ typography20/28→18/24 qua một title duy nhất.
- Keep top tabs pinned for Requests, Manage, Resident, System administration and Console Tickets. Manage/Resident additionally keep search with a compact filter trigger matching the sketch; open filters have a bounded inner scroller on small viewports. Collapse hides presentation without discarding filter values/drafts. Other filter regions use ScrollHeaderFilters and can be reopened.
- Resident Accounts/Documents have opt-in icons; Manage tabs remain text-only. Rooms filter has no Clear all; preserve All choices and building→floor dependency. Native/device acceptance remains pending.

## Refresh controls — 2026-11-26

- Hiện hành27/11 compact correction: ListRefreshButton surface36×36/icon18 trong touch target48×48; tone/busy/refetch/sticky row giữ nguyên. Thay kích thước56×min48/icon24 ghi trong cập nhật trước dưới đây.
- Cập nhật27/11: ListRefreshButton chỉ hiển thị refresh-outline24 hoặc busy spinner trong nút nền trắng56×min48/radius16; vẫn có accessible name/hint, disabled/busy và accent theo screen/category. Requests cards theo reference: ticket ribbon/icon/footer reporter-date; transfer icon/status/reason/calendar-date footer. Chỉ operational Requests, không thay các legacy Student/console cards.
- Operational Requests, Manage and Resident do not attach RefreshControl to the main scroller. A Refresh button sits beside each current list heading; the whole title/count + Refresh row sticks below existing fixed controls once reached during scrolling. Keep original content order; use an opaque native sticky wrapper. Other screens retain pull-to-refresh.
- Requests refreshes both ticket/transfer queries. Manage refetches useRoomManagement. Resident retains its existing four cache invalidations for users/documents/admin users/inactive accounts. Busy state disables repeated taps and shows progress. No new API endpoint or mutation is introduced.
- Match existing category accents: blue default, orange Tickets and purple Documents. Preserve list labels/counts, read errors, Retry paths, filters and header behavior.
- HeaderMotion hiện chỉ là compatibility View, không nested layout/enter/exit animations. Header/pinned filters dùng cùng shared progress trên UI Runtime. RefreshControl còn dùng được nếu gesture bắt đầu tại top với progress0; gesture bắt đầu khi compact chỉ mở header, không gọi refresh. Sticky row indices đã bù leading spacer. Native visual/performance/refresh-indicator acceptance chưa chạy.

## Root and Authentication

- App Icon iOS dùng icon chung `assets/app-icon.png`. Android Launcher Icon dùng ba lớp ảnh riêng trong `assets/`. Splash Android và Launch Screen iOS dùng chung `assets/splash-icon.png` trên nền `#208AEF`, với `imageWidth` bằng 76 trong `app.json`.
- `/`: auth gate; actual root redirects both ADMIN and STAFF to `/(admin)/dashboard` (Admin Dashboard), USER to student Home, and unauthenticated sessions to Login. `/(admin-console)/dashboard` (Admin Overview) is separate and is not the current ADMIN landing. Preserve existing guards/role fallbacks.
- `/(auth)/login`: login UI.
- `/(auth)/register`: requests an email verification code, collects the code and required Citizen ID/student-card files, then submits the backend multipart student registration request.
- `/(auth)/forgot-pass`: requests a password-reset code for a registered email, then submits the code, new password, and confirmation to the backend. The code expires after 10 minutes.
- Authentication behavior beyond UI is not confirmed.
- Auth forms keep focused inputs reachable while the keyboard is visible and move to the next field from the keyboard action where applicable.
- Shared keyboard infrastructure (2026-11-19): native forms/search and Student personal-info modal use the existing shared host backed by react-native-keyboard-controller/Reanimated. Preserve field state, Next/Done, pending/validation and navigation. Avoid duplicate keyboard-height avoidance. Login/Register Android checks passed; native Profile/Staff/Admin/iOS matrix remains pending; see docs/ui-ux/reports/PHASE-3-KEYBOARD-CONTROLLER-REPORT.md.

## Admin Bottom Tabs

- Overview: keeps six real fields (users, activeUsers, openTickets, invoices, unpaidInvoices, announcements) in Everyday Accounts/Operations groups, responsive2→1 columns. Four quick-action routes/subtitles/order remain; unknown metrics show Not available and known zero remains zero. MetricTile Everyday is opt-in; legacy consumers unchanged.
- Users: searches real users, toggles account activity, and deletes non-admin accounts.
- Tickets: lists/filter-searches backend tickets and opens detail for permission-aware, versioned workflow actions. Do not blindly advance status or cycle priority from a card.
- Invoices: lists all invoices and generates a new invoice from a selected backend room assignment, fee category, amount, month, and optional notes.
- Notices: lists announcements and lets admins create or delete announcements with title, content, priority, and current-user author.
- Admin screens support pull-to-refresh; successful API mutations invalidate the affected list and Overview totals.
- The Overview notification bell opens the Notices tab.
- Current Overview AdminHeader rightAction contains the Notices bell (literal badge3 retained, not a new unread count); A3 keeps header/auth/navigation behavior and only enlarges the bell target to48. Earlier documentation mentioning a Log out control is not reflected in this screen source. Data-loaded copy describes the latest successful response, not backend health.

### Admin Ticket Detail

- Show ticket code, title, status, priority, reporter, location, created date, due date, description, attachments, assignees, and comments.
- Provide inline workflow forms based on allowedActions, with actual reasons/notes, evidence uploads and pending-state protection. Admin-only assignment/priority/SLA edits must not appear to Staff.
- Support internal or student-visible comments through the backend ticket comment endpoint.

## Manager Bottom Tabs

### Dashboard

- Show overview metrics only: full rooms, resident students, open issues, open complaints, and active transfers.
- Show separate resolved Issue and Complaint ratings.
- Link to room breakdown, issue/complaint stats, report summary, notifications, and account activation.
- Do not place full operational lists directly on the dashboard.
- Only Admin accounts can publish a resident notification from the Manager Notifications screen. It is sent immediately to all active residents.

### Requests

- Top tabs: Tickets and Transfers, using full-width peer tabs with Dashboard category colors (Tickets orange #F97316, Transfers blue #2563EB), selected tint/dark labels/focus and min48 targets. Compact legacy search/filter layout remains after the user withdrew A2. Group tab labels/selected semantics remain.
- Tickets load backend ticket categories, priorities, and statuses; Transfers load backend room-transfer statuses. Original filter chips/defaults/count derivation are preserved. Keep independent group search/status and Tickets category/priority state.
- Retain the new TicketRequestRow component for ticket information/status/priority; Transfers use the original TransferCard. SLA remains Tickets-only, with legacy presentation. A2 Everyday controls/AsyncState/unavailable-count presentation have been withdrawn; legacy limitations remain. Native acceptance is user-owned.
- Cards show live API summaries. Tickets and transfers open their live detail routes; legacy ticket detail links redirect to the live detail screens.
- Transfer cards separate review status and execution outcome. Staff/Admin can approve with a destination to attempt the move immediately, or approve and choose a room later. Rejection requires a reason. Reviewed requests show reviewer, date, note, and the live current room. Approved requests also show destination and execution result, and can be executed/retried while incomplete.

### Manage

- Rooms, Residents, and Locations views load real backend data with heading-level manual Refresh and loading/error/retry states; pull-to-refresh is disabled for Manage.
- Rooms use a two-column grid, search, and dependent building/floor filters derived from backend node types and parents.
- Manage dùng 12dp giữa hai cột Rooms và giữa các hàng của Rooms, Residents và Locations.
- Locations supports creating and editing buildings, floors, and rooms; details provide confirmed deletion when no children or assignment references exist.
- Residents searches real USER accounts with a 300 ms debounce and opens live contact/room history details.
- Resident Detail uses a compact identity/current-room/contact summary, academic profile, living preferences, personal documents and room assignment history. Preserve active/inactive assign guards, all academic values, authenticated document preview and existing contact/assignment editors; missing data must be explicit.
- Assign resident supports manual/automatic assignment with optional end date, contract URL and notes. Manual assignment accepts a chosen start and can show capacity/gender hints. Backend validates the placement for both modes, including ENABLE rooms. Show structured refusal reasons and keep drafts on failure. Treat allocation-busy as retryable and refresh before another attempt when the outcome is uncertain. Move-out retains cancelled upcoming stays in history.
- Current assignments offer confirmed move-out; current, scheduled, and ended stays remain visible in history after mutations.
- Room detail uses compact summary/location/occupancy/gender/type, a full readable description and grouped actions. Current/history assignments use compact rows with profile/room/contract links and existing move-out confirmation. Keep building/floor legacy and shared assignment-list defaults.

#### Manage cards refinement (2026-11-25, native acceptance pending)

- Scope is `/(admin)/management`, title Manage. Rooms retain two cards per row; room/location/status precede a people icon with occupied/capacity and gender. Keep unknown capacity distinct from zero and preserve full accessibility descriptions.
- Residents inside Manage emphasize the assigned room/location and Active/Inactive; keep name/email, no-room fallback and existing detail navigation. The separate Resident bottom tab is unchanged.
- Locations use Edit and Details buttons with icons and readable labels; deletion remains in the detail route with its existing guards/confirmation. Preserve queries, filters, refresh, editors, assignment logic and routes. This is a local visual refinement pending user review, not a new system-wide decision or roadmap authorization.

#### Compact cards and grouped filters follow-up (2026-11-25, native acceptance pending)

- Room occupancy and gender share one footer row. Locations group name/status/path/type more compactly and center icon/text inside two neutral Edit/Details buttons with minimum48dp height; existing callbacks remain.
- Rooms/Residents/Locations selection uses pale blue with dark blue text; Assign resident/Add location use pale blue icon buttons. These styles are local to Manage; shared controls and Resident card presentation remain unchanged.
- Rooms use a grouped Filters panel with Clear all and icon-labelled Building / Block and Floor horizontal chip rows. Selected chips have pale blue fill/checkmarks; scroll indicators remain visible. Labels stack at width<360 or fontScale>1.2. Clear all resets only block/floor, preserving search; selecting a block still resets floor.

#### Manage category colors (2026-11-26, rejected; superseded by blue correction below)

- Local category mapping: Rooms blue `#2563EB`, Residents violet `#7C3AED`, Locations teal `#0F766E`. Tabs use category icons (bed/people/business), solid selected fill with white icon/text, and tinted inactive fill with category ink/border; retain selected semantics, focus outline, wrapping labels and minimum80dp height.
- Existing section labels/counts use matching category ink/icons. Assign resident uses violet tint; Add location uses teal tint. This is local categorization in Manage, pending user review; cards, filters, shared header/controls and global tokens remain unchanged.

#### Manage compact blue correction (2026-11-26, current user decision)

- User rejected violet/teal colors and added tab/title icons. Restore compact text-only Rooms/Residents/Locations tabs (minimum48dp) inside the previous white segmented container: selected blue100/blue800, plain section headings, Assign resident/Add location blue50. Do not reapply the rejected category palette or80dp icon tabs.
- Location Edit uses blue600 fill/border with white icon/text; Details uses blue50 fill, blue200 border and blue700 icon/text. Preserve existing action icons, centered wrappers, minimum48dp, callbacks and detail-only deletion; Room/Resident cards and grouped filters remain unchanged. Native acceptance of the correction remains pending.

#### Shared text tabs and collapsible filters (2026-11-26, current)

- Manage and Resident top tabs follow Requests tint/dark-label/bottom-accent styling, minimum48dp and focus/selected semantics, without icons. Manage remains blue; Resident Accounts remains blue and Documents purple. Requests itself is unchanged.
- Both screens use shared grouped filters: icon/label/chevron header, horizontal chips and dividers. Each group starts expanded; collapsing does not reset selections or disable applied filters. Closed groups show the selected label.
- Manage retains building/floor options, block→floor reset and Clear all preserving search. Resident retains account status/role and review status/document type options, query logic and existing defaults, including PENDING review status. Native render acceptance is pending.

### Resident

- ADMIN-only New account trên header; ADMIN-only Edit roles cho account khác chính mình. Giữ Accounts/Documents, search/filter, activation, profile route và document review hiện có. Không thay tab Residents bên trong Manage.
- Trong Accounts, Edit roles và View resident profile dùng Standard và chia đều một hàng khi cả hai được hiển thị. Trong Documents, View file nằm dưới trạng thái ở cột phải, bên cạnh thông tin tài liệu. Approve và Reject vẫn yêu cầu xem tệp trước.
- Form tạo kiểm tra name/email/password6–20/phone optional10–15 chữ số (tối đa15 ký tự kể cả dấu+), chọn một hoặc nhiều USER/STAFF/ADMIN từ registry. Account mới inactive; kích hoạt bằng control sẵn có. Form sửa membership gửi riêng roles, giữ role khác ngoài ba role chuẩn; không đổi profile/password/active.
- Không đóng khi đang lưu, chặn gửi liên tiếp; loading/error registry có trạng thái riêng, lỗi server giữ draft và cho retry. Quyền server chưa được bổ sung trong backend read-only; native acceptance do người dùng.
- Resident account refinement: header New cùng kích thước SLA Requests, Edit roles cân giữa và cùng typography với View resident profile. Sheet phải phân biệt title/identity/guidance, role options gọn có checkbox semantics/vùng chạm48 tính cả hitSlop, không stretch. Create form không tự mở keyboard, focus border nằm trong khung scroll; giữ Next chain và state khi nhập.

- Add a Resident bottom tab with Accounts and Documents top tabs.
- Accounts load backend users, search name/email/phone/role, filter role and active status, and activate or deactivate accounts.
- Documents load backend documents grouped by user, search resident/type, filter document type and review status, and preview authenticated document images before approving or rejecting pending documents with a required rejection reason.

### Settings

- Final manager tab is labeled Settings.
- Load the signed-in Staff/Admin user profile from the backend. Edit name, phone, and birth date; display email and role read-only. Save through the user update API.
- Link to a dedicated Activity Log screen with time, actor name, and Manager/Student/System role filters.
- Provide logout action.

## Manager Detail Screens

- `/manager-details/room/[code]` loads a backend location by UUID, shows hierarchy/type/status/gender policy and room occupancy, edits supported fields, lists child locations and current/history assignments, and provides assignment/deletion actions.
- `/manager-details/student/[id]` shows real resident contact/account information and assignment history, with manual/automatic assignment and move-out actions.
- Resident detail also shows the matched academic profile and personal-document statuses, with an image preview for each personal document. Staff/Admin can edit name, phone and birth date through the account API; academic fields remain resident-owned.
- Unsupported mock rent, area, amenities, emergency-contact and contract details are not fabricated in these live screens.
- Legacy `/manager-details/ticket/[type]/[id]` preserves old links via redirects to live ticket/transfer detail for valid UUIDs. Unknown types and sample/invalid IDs return to Requests. It renders no mock detail or local status controls.
- `/manager-details/transfer/[id]` reviews real transfer requests and room assignments. Approval and execution use the backend transfer endpoints and only MOVED confirms completion. Presentation cập nhật27/11: ba card identity/facts, reason và decision; radio rooms có bed icon, note và action xanh/đỏ nhạt. Không nút refresh ở cuối; giữ pull-refresh/retry và confirmation flow. Main scroller keyboard-aware; text dài và large font được wrap/stack. Compact correction27/11: heading/name16, supporting13–14, avatar40, icon18–20 (avatar glyph24), card padding12/radius16, button text14/min target48 và note min72; giữ shared defaults.
## Manager Ticket Detail presentation — 2026-11-27

- Thẻ thông tin dùng đầu thẻ nền sóng, trạng thái chữ hoa, badge Priority bên dưới trạng thái và hai hàng có viền. Created và Resolution due dùng định dạng `MMM d, yyyy · h:mm AM/PM` theo giờ thiết bị. Hạn legacy giữ chú thích hiện hành.

Cập nhật28/11: Description nằm trên Ticket actions, full text trong tinted block như Resident reason của manager Transfer Review. Attachments/Comments mặc định collapsed, giữ mounted state/draft; history compact header vẫn lazy fetch khi expanded+focused. Manager comment UI gồm sender/visibility/time/body bubble và controlled composer/file removal/internal switch/Send; giữ API/permissions/upload limits. Student defaults không đổi.

Manager SLA modal dùng hai thẻ First response và Resolution với hạn hiện tại, ô ngày DD/MM/YYYY, ô giờ HH:mm và nút Save deadlines. Để trống cả hai ô sẽ giữ hạn hiện tại. Giá trị hợp lệ vẫn được đổi từ giờ thiết bị sang UTC.

`/admin-details/ticket/[id]` summary giữ code/title/status và4 facts Reported by/Location/Created/Resolution due trong grid2×2 có divider, full wrapping values. TicketWorkEditor opt-in manager presentation cho TicketWorkflowPanel: icon actions, two-column flexible buttons, SLA full row và cycle dưới heading. Allowed actions/role gates/forms/API giữ nguyên; reporter/Student consumers giữ legacy default. Typography gọn13–16, target min48; Description/attachments/comments/history đã được cập nhật riêng theo scope28/11 ở trên. Action forms manager hiện mở trong FormSheet modal, với error/recovery và footer; Student vẫn inline. Assign search/group/multi-select/initials-avatar; priority radio rows/descriptions. START/ASSIGN có thể không gửi reason theo backend, provided note vẫn10–4000; Priority/Reject/SLA tiếp tục required. Pending không dismiss; uncertain dismiss vẫn giữ original retry ở panel.

## Dashboard Detail Screens

### Room Overview

- Show occupied/vacant beds, full-room totals, and actual building/floor occupancy from current assignments and node hierarchy.
- Room Statistics uses compact bed occupancy and room totals, building capacity bars and independently expandable floor comparisons (initially collapsed). Total rooms/Full rooms/Vacant beds have distinct tinted tiles with emphasized values. Keep raw overcapacity values, unavailable zero-capacity percentage, explicit empty/stale states and existing refresh/back/query behavior.

### Issue & Complaint Stats

- Show ticket status/category counts, pending transfers, and the backend's recorded monthly created/resolved ticket counts. Omit unsupported mock ratings and complaint trend values.
- Ticket Statistics shows compact highlighted overview metrics, status share bars (including unknown states), categories ranked by count, and a monthly activity chart with 3/6/12-month filtering, totals, an overall resolution rate, and a monthly rate table. Preserve SLA navigation, data/refresh/back contracts, missing-vs-zero and cached-error disclosure.

### Report Summary

- Show a live room/request summary and monthly ticket counts when analytics provides them. Do not show mock export buttons.
- Report Summary visualizes occupancy, ticket status, monthly created/resolved comparisons and building occupancy with direct values. The monthly chart supports horizontal scrolling and an expandable text alternative; missing months/counts are not fabricated, zero capacity is unavailable, and cached refresh failures are disclosed. Keep SLA navigation and existing data/refresh contracts. 

### Activity Log

- Show paginated backend audit entries with the exact action code and entity type on each card.
- Action and entity filters use select controls populated from recorded backend values; selecting a value applies the exact-match filter immediately. Include an All choice for each filter.

### Notifications

- Dashboard notification bell opens the signed-in account's in-app inbox. The Notifications dashboard action opens sending/history separately.
- Dashboard Noticeboard opens `/manager-dashboard-details/noticeboard` for Staff/Admin, separately from Notifications. Search title/content/author, filter priority, refresh on focus/pull, and open `/noticeboard/[id]` for full content. Admin creates at `/noticeboard/create` and confirms deletion in detail; Staff has read-only access. The console Notices tab reuses the shared list. Publishing does not automatically send a personal notification.
- Admin submits title, message, priority, audience and compatible channels through the notification endpoints; Staff can inspect history. Preserve input on failure or zero recipients.
- Admin Notifications separates Send notification/Send history with pinned tabs and mounted draft/filter state. Audience choices use a compact grid; people/location sub-pickers show explicit selection and full names/paths. Email preview keeps the full recipient list with group expand/collapse and separate per-person removal. Keep all recipient derivation/send contracts. Audience choices use compact48dp targets; channels/priority share a selection pattern, and Title/Message use consistent labeled fields with border-focus.
- History uses server pagination and exact recipient/channel/status filters. Expanding an entry refreshes its full message, event ID, error, retries, source, and processing time.
- Send history uses compact Residents-style collapsible filter groups, header-aware filter collapse, and a sticky title/count with icon-only Refresh. Keep the system typeface/weights of Send notification, with the user-requested smaller history sizes: body/labels13, secondary metadata12 and list heading14. Preserve font scaling and48dp targets. Status/channel cards expand for full content and server metadata; filter values and log state survive tab changes. Do not interpret SUCCESS as receipt/read confirmation.
- Frontend supports recorded priority backgrounds/badges: Normal blue, Important amber, Emergency red, with shared Home preview badges. Current backend omits priority in logs/WebSocket, so this cannot appear for real received messages until the API supplies it. Keep missing/unknown priorities neutral; report this limitation without changing backend.
- Draft scheduling, deletion, read status, and a personal inbox are not offered without backend support.

### Account Activation

- Load inactive USER accounts with academic profiles from backend user/profile APIs, with pull-to-refresh and error/retry states.
- Link to resident profile and documents. Confirm activation through the existing account toggle API.
- Do not show Pending/Approved/Rejected history or rejection actions until the backend exposes an account-review contract.

## Student Bottom Tabs

- Home: personalized greeting and student overview, current room summary, mock weather and activity suggestion, redesigned status summaries, and the three latest notifications.
- Home quick actions link to the unified issue-ticket form and the dormitory hotline.
- Room: current room, occupancy/fee, room-related actions, roommates/history.
- Room History and Roommates load from the authenticated student's room-assignment data; room and resident display names are resolved through building-node and user APIs.
- Student Home, Room và Profile mở Stay & contract tại `/student/requests/contract`. Thẻ của kỳ ở hiện tại và các kỳ ở khác dùng icon giường, nhãn vị trí, badge trạng thái có chấm màu, các hàng Start, End và Assigned by, khối Contract nền xanh nhạt và mã tham chiếu có thể sao chép. Ngày giờ hiển thị theo giờ thiết bị ở dạng `HH:mm:ss dd/MM/yyyy`. Hàng thông tin xếp dọc khi chiều rộng dưới 360dp hoặc `fontScale > 1.3`. Lịch sử vẫn hiển thị khi sinh viên chưa có phòng hiện tại. Hiển thị ghi chú khi có, giải thích liên kết hợp đồng thiếu hoặc không hợp lệ, và mở liên kết HTTP(S) hợp lệ không chứa thông tin đăng nhập ở ngoài app.
- Current Room tại `/student/room` có minh họa cửa, nhãn Current Room dạng viên thuốc, sóng xanh nhạt ở góc, nút Stay & contract viền xanh cỡ Standard và hai chỉ số Occupancy, Billing (this period) có vạch ngăn. Dưới 390dp, nút hợp đồng xuống hàng. Hai chỉ số vẫn nằm cạnh nhau từ 360dp và xếp dọc dưới ngưỡng đó. Khi `fontScale > 1.3`, cả nút và chỉ số đều xếp dọc. Billing hiển thị tổng hóa đơn cá nhân của kỳ phân phòng và tháng hiện tại theo giờ thiết bị, gồm mọi trạng thái thanh toán. Trạng thái trống và lỗi có nhãn riêng.
- Trên tab Room, cả hàng Create issue ticket mở màn chọn danh mục tại `/student/requests/issue`. Hàng dùng viền cam nhạt và mũi tên trắng trên nền tròn màu cam theo cùng kiểu My transfer requests. Vùng cuộn có khoảng đệm 24dp dưới Roommates trước thanh tab.
- Room issue actions offer Electric, Water, Internet, and Facility and open a detailed report form.
- The unified issue-ticket form collects backend-supported category, title, description, and optional file attachments. Backend currently assigns priority to Medium.
- Ticket category tại `/student/requests/issue` dùng sáu hàng radio có icon và mô tả. Hàng được chọn dùng nền xanh nhạt và viền xanh. Chỉ báo dùng icon radio bật/tắt 20dp theo Ticket Action. Tiêu đề nhóm dùng 14/20sp, tên danh mục 13/18sp, hướng dẫn và mô tả 12/16sp. Mô tả dưới tên danh mục dùng màu chữ phụ với độ đậm màu giảm nhẹ. Form yêu cầu chọn danh mục trước khi gửi.
- Form Create issue ticket dùng khoảng cách 14dp giữa thẻ danh mục, thẻ Title/Description/Attachments và Submit. Title và Description cách nhau 8dp trong thẻ. Vùng Add attachments rộng toàn thẻ, dùng viền nét đứt, giới hạn 5 tệp và khóa mở lặp khi hộp chọn đang hoạt động.
- Student transfer requests explain the reason for a room change; management selects a suitable destination room during review.
- Chi tiết Student tại `/student/requests/transfers/[id]` dùng các thẻ thông tin, lý do và kết quả duyệt theo bố cục Transfer Review. Nút View current room căn phải, dùng Primary xanh cỡ Primary/Form, có mũi tên bên phải và mở `/student/room`.
- My transfers tại `/student/requests/transfers` liệt kê yêu cầu của sinh viên hiện tại, có tìm kiếm, lọc theo trạng thái và làm mới. Thẻ dùng bố cục Requests của Admin với icon chuyển phòng, mã rút gọn, badge trạng thái, lý do và ngày gửi ở chân thẻ. Thẻ Student hiển thị thêm ghi chú duyệt khi có. Màn chi tiết tiếp tục hiển thị nơi ở ban đầu, kết quả duyệt, phòng đích và kết quả chuyển thực tế khi có dữ liệu. Kiểm tra quyền sở hữu trên backend và frontend tiếp tục được áp dụng.
- Trạng thái chuyển phòng trên Home mở My transfers. Room và Profile cũng có lối vào danh sách. Nút New transfer request dùng cỡ Primary/Form để mở form lý do hiện có. Gửi thành công quay về danh sách.
- Student request form content must begin below the colored header without overlapping it.
- Notification: load the current account's WEBSOCKET messages, show title/body/time, All/Unread filters, local read flags, refresh and older-page loading. Recover missed messages from server logs when reopening the app.
- Student Home previews the three newest personal inbox items. The notification badge includes all unread incidents reported by the server plus unread general notices in the loaded pages. The Student inbox shows both general notices and incident updates, polls in the foreground, and saves incident read status on the server. The in-screen Unread filter and bulk action use loaded items.
- Thẻ trong inbox cá nhân dùng nền trắng khi đã đọc và nền xanh nhạt kèm dấu chấm khi chưa đọc. Mỗi thẻ có icon theo mức ưu tiên, thời điểm với icon đồng hồ và chevron mở nội dung. Khi mở thông báo incident hợp lệ ở Student, nút View incident timeline dùng Ghost xanh, cỡ Compact và căn phải trong thẻ.
- Nút Read loaded messages dùng Ghost xanh, cỡ Standard và căn phải trong hàng bộ lọc. Khi cần xuống dòng, nút vẫn căn phải.
- Home ticket totals use the signed-in resident's backend tickets. A separate My tickets button in Quick actions and Profile's My tickets action open the personal list Stack route. Your status has no My tickets header link.
- Thẻ My tickets của Student dùng dải cam, icon vé và badge giống Tickets trong Admin Requests. Chân thẻ hiển thị ngày tạo và hạn xử lý nếu có. Toàn thẻ mở chi tiết ticket của Student.
- Ticket details của Student tại `/student/requests/tickets/[id]` dùng thẻ tóm tắt theo bố cục Admin, thêm dòng Assigned to ở chân thẻ. Mô tả và phản hồi quản lý nằm ở các thẻ riêng. Tệp đính kèm, hội thoại và lịch sử có đề mục thu gọn. Vẫn dùng quyền và thao tác của người tạo ticket.
- Tệp đã gửi trong Student Ticket Detail và Conversation dùng hàng tệp gọn như Admin. Conversation dùng vùng Add attachments theo bố cục Create issue ticket, với định dạng hỗ trợ, bộ đếm và viền nét đứt màu xanh dương.
- Ticket actions của Student có tiêu đề nền sóng, badge chu kỳ, các hàng thời hạn theo định dạng `HH:mm:ss dd/MM/yyyy` và ô thông tin theo trạng thái. Confirm completed work và Request rework chỉ hiển thị chữ, lần lượt dùng Primary blue và Outline blue. Request rework mở form ngay trong thẻ với vùng Attachments viền nét đứt, định dạng tệp, bộ đếm và nút Submit màu xanh dương. Quyền và quy tắc gửi dùng luồng hiện hành.
- `/student-request-details/tickets`: personal ticket list with search, status filters, newest-first sorting, loading/error/empty states, pull-to-refresh and Create ticket.
- `/student-request-details/tickets/[id]`: self-owned ticket metadata, description, status/priority, assignees, due/resolved/closed dates, resolution note, attachments and public conversation. Refresh on focus/pull and periodically while focused. Unavailable/forbidden tickets show an explanatory state.
- Comment sending requires nonblank text, retains drafts on error and is disabled for CLOSED/REJECTED. Ticket/comment uploads accept at most five PNG/JPEG/GIF/WebP/PDF files, each up to 10 MB. Creation opens the saved detail; successful mutations refresh ticket queries.
- Images preview in-app; files download on web or open through the native share/viewer sheet. Only attachments with the signed-in user as uploader expose confirmed Delete; this also applies to comment files. Backend enforces final access checks.
- Profile: personal information, current room, documents, settings, and a keyboard-aware contact-edit modal backed by the authenticated user's profile APIs.
- In Edit personal info, email/phone/birth-date fields must stay reachable above the keyboard, including after keyboard-type changes. Constrain the bottom sheet and ScrollView to the visible modal area, reveal the focused field with extra clearance, and leave Save/Cancel reachable by scrolling. Next moves email -> phone -> birth date; Done and closing dismiss the keyboard. Avoid double keyboard resizing on Android.
- Contact birth dates must be valid DD/MM/YYYY dates (including leap years) and not future dates; invalid input must not be converted to null or sent. Successful saved email changes must end the old session and prompt login with the new email. Logout must not refresh the old-subject JWT.
- Trong Account Settings của Student, icon và mũi tên của các hàng điều hướng dùng màu đen. Nút Log out dùng cỡ Primary/Form với Soft Saturated red và nằm cuối vùng cuộn của Profile, ngay dưới thẻ Account Settings. Student Profile và Operations Settings của Staff/Admin dùng chung popup ở giữa màn hình với Cancel và Log out. Chỉ thao tác xác nhận mới gọi `signOut()`.
- Student Home/Room/Profile use personal current-room and room-history plus building nodes. A future stay is not treated as current. Home and Room load roommates independently using GET /api/users/me/roommates. Room displays name, avatar or initials, independent error/retry, and an empty state when alone. Profile reads only the room overview. Network/auth failures remain errors. Refresh on screen focus.
- Profile document actions open a dedicated screen for viewing, uploading or replacing Citizen ID Front, Citizen ID Back, and Temporary Residence files. View submitted document opens the stored image with authentication, loading/error/retry/close states. Show backend review status, last-update time and rejection reason. Uploads support only PNG/JPEG/GIF/WebP up to 5 MB; PDF is unsupported. Scope document query keys by account.
- Profile Change Password opens a dedicated validated form backed by the authenticated user's password API.
- Student request forms must keep focused fields and submit actions reachable while the keyboard is visible.
- Several student actions appear UI-only; backend behavior is not confirmed.


## Current Role Routing (2026-10-23)

- Only USER, STAFF, and ADMIN grant app access; role names accept the backend ROLE_ prefix and case variations.
- USER opens /(user)/home (formerly the student tab group). STAFF and ADMIN open /(admin)/dashboard (formerly the manager tab group), titled Admin Dashboard.
- The separate pre-existing administration console is retained at /(admin-console) for ADMIN only. The admin-details ticket and invoice Stack routes are shared by STAFF and ADMIN. Notification publishing remains ADMIN-only.
- MANAGER and STUDENT no longer grant route access. Unsupported-role accounts see an explanation and a logout action.
- Existing student-* and manager-* detail routes, feature folders, and backend student-profile contracts retain their technical names. Detail screens remain Stack routes.

## Shared Staff/Admin Tickets And Invoices

- Staff/Admin open live ticket details from Requests and update status, priority, due date, assignees, and text comments. Refresh both shared and console queries after successful changes.
- Staff/Admin access invoices from Dashboard Billing; list/filter, create from a real room assignment, inspect details, and record received payment with confirmation. Show loading/error/retry states and retain Stack back navigation.

## Student Self-Service

- `/student-services/invoices` and `/invoices/[id]` show only the signed-in resident's invoices, outstanding total, search/status filters, fee/month/room/due/paid information and notes. Refresh on focus/pull and periodically while focused. Detail resolves through the self collection; unavailable IDs show an explanatory state. Actual payment and verified payment QR need backend support and are not offered.
- `/student-services/announcements` and `/announcements/[id]` show public announcements with search, priority filters, newest-first order, recorded priority badges/backgrounds and selectable full content. Handle loading, refresh failure, empty results and removed announcements. Personal inbox stays separate.
- `/student-profile-details/academic` reads/creates/updates the authenticated student's academic profile, identity number, years, sleep/wake times, five living-preference levels and friend wishes. Validate lengths, HH:mm times, year order and levels 1–5. Preserve unrelated stored inputs; do not submit derived scores. Keep drafts on errors/refetch, refresh Profile after save and show backend-provided saved traits. This records preferences without assigning a room.
- Màn Student profile & preferences tại `/student/account/academic` có icon cho tiêu đề Academic details, Daily schedule, Living preferences, Roommate wishes và Saved preference summary. Daily schedule dùng hai ô ngang khi đủ rộng và xếp dọc khi màn hẹp hoặc chữ lớn. Clear preference trong Living preferences dùng Ghost xanh và căn phải. Chip trong Saved preference summary có viền và icon theo nhóm thói quen.
- All three features have Home Quick actions and Profile entry points. Keep the four user tabs and existing manager routes. Backend remains read-only.

## Extended Staff/Admin Features

- Staff/Admin can open/download/delete ticket attachments and submit image/PDF comment attachments, including internal comments. Confirm deletions and preserve selected files when submission fails.
- Settings provides self password change. Admin-only System administration provides role-permission linking and permission management; its Users section is removed. Account creation and role assignment belong to the operational Resident tab, with ADMIN-only controls and self-role protection. Do not expose navigation or node-type administration in System administration.
- Admin notification composer supports searchable account-email selection, one room/floor/block, all USER accounts, or all ADMIN/STAFF accounts. Preview resolved emails before sending via In-app, Email, or both. Logs remain server-status records, without delivery/read guarantees.

- Personal info keyboard follow-up (2026-11-13): supersedes the earlier Android-resize/iOS-padding approach. The modal measures its window bottom against the keyboard screen position and reserves only the actual overlap; its sheet is bounded to the remaining viewport and focused inputs scroll into view. Native device verification is still required.

- App input keyboard audit (2026-11-13): form and search scroll hosts share `KeyboardAwareScrollView`, which reserves measured keyboard overlap and reveals focused inputs. Removed duplicate avoidance and delayed scroll-to-end in migrated forms. See `KEYBOARD_INPUT_AUDIT.md` for coverage and remaining device QA.

## Phase 3 frontend contract (2026-11-16)

- Use expectedVersion and Idempotency-Key for ticket command endpoints; preserve one command across uncertain retries. Source controller field names take precedence over handoff examples: resolutionNote for resolve; decision/reason/assigneeIds for reopening review; START goes through PATCH status.
- Students can confirm resolved work, request rework or submit a reopening request when allowed. Show server confirmation/reopening deadlines and pending review status. Staff can claim/start/resolve/reject only when allowed; Admin can review reopening, assign active staff, change priority and adjust UTC SLA deadlines from validated local input. Deadline blanks mean unchanged, not clear.
- Lifecycle reasons/notes accept 10–4000 characters; evidence follows existing five-file/10-MB image/PDF validation. Reopening approval requires an active assignee; exclude the reporter from choices. Refresh after 409 instead of automatically repeating with a new version.
- History and reopening reviews are available in detail; load additional history pages on demand. Evidence may be undeletable even for its uploader; handle backend 409 without removing it locally.
- Staff/Admin invoice receipt uses POST /api/invoices/{id}/confirm-payment with CASH/BANK_TRANSFER and verified reference/note; expose only for UNPAID/OVERDUE. Student invoices show stored receipt evidence without a mutation. QR remains unverified and is not offered as payment integration.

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

## SLA report visual hierarchy (2026-11-16)

- Use icon-labelled SLA/Speed/Quality tabs and selectable chart rows. Preserve all ten metric actions and the existing on-demand record list.
- Rate plots use server ratios; speed plots use actual medians with a relative scale, not implied deadline performance. Closure/backlog distributions use actual category counts. Do not replace missing data with zero or fabricate trends/targets.
- Preserve zero/missing distinctions, accessible value labels, real denominators/exclusions, narrow/large-text layouts and the keyboard-aware filter form.

## Requests search (2026-11-16)

- Show a search field below the Tickets/Transfers group tabs, retain query separately per group and expose an accessible clear control.
- Search actual available ticket code/title/reporter/ID and transfer ID/reason/user-room identifiers/review notes. Use case/accent-insensitive multi-term matching, combine with existing filters, update status counts and show a result count/clear-or-status empty-state recovery.
- Keep input/results usable with keyboard via shared KeyboardAwareScrollView. No backend mutation or API-per-keystroke behavior.

## Student Home completion (2026-11-17)

- Show current account name, student code and major from user/academic API data; never sample identity. Missing fields/loading/error must be explicit; error offers retry.
- Show live room/location and resident count using the room overview; no assigned room is distinct from read failure. Remove fixed/sample rent.
- Replace weather with read-only Bills & deadlines: owned unpaid/overdue total and earliest outstanding due invoice, actual currency/date/status and links to existing invoice routes. Unknown due date is labelled as missing. Success with no outstanding invoices differs from request failure.
- Ticket summary uses actual status groups: active, awaiting confirmation, closed, rejected; preserve unknown states separately. Failed refresh hides cached counts instead of showing zero or stale success. Keep retry/My tickets navigation.
- Retain six quick actions and existing notification/transfer sections. Home refreshes independently, updates local time while focused, and uses a two-column quick-action layout only on small/large-text devices.

## Operational Admin Dashboard — rollback (2026-11-23, current)

The default ADMIN/STAFF operational Dashboard uses the exact legacy layout before A3 correction at the user's request. Original manager-tickets/manager-transfers summary,9 links, metrics/card/row styles, async presentation, refresh and actual unread bell→personal notification-inbox remain. Do not reapply the rejected Everyday operational layout. The separate Console Overview is unchanged by this rollback. Shared header numeric SVG offsets0.57 remain fixed; no visual header redesign. Native acceptance is user-owned.


## 2026-11-28 — Ticket Detail: history, files và visibility switch

Chỉ manager `/admin-details/ticket/[id]`: Description dùng lại icon xanh trong tile xanh; comment body là text thường. Các detail sections dùng cùng shadow explicit `0px 2px 8px rgba(15, 23, 42, 0.06)` như Summary/Actions. History compact hiển thị timeline event/actor/time/status/note và reopening review metadata. Switch visibility dùng controlled native `Switch`, giữ default internal và payload hiện có.

`TicketFiles` thêm opt-in `presentation="compact"` cho manager attachments/comment files: row icon/name/type/size và controls; fullscreen image viewer có retry/download/close; PDF/tệp khác dùng document information và native open/download qua luồng authenticated hiện tại. Không embed PDF renderer. Default legacy giữ nguyên cho Student. URL guard, quyền xóa, evidence protection và queries không đổi. Native visual QA chưa chạy. Xem `docs/ui-ux/reports/PHASE-4-TICKET-FILE-POLISH-REPORT.md`.


## 2026-12-03 — Residents filter typography

Accounts/Documents filter labels/chips and their search inputs use13sp/18 line height with the existing system font, selection colors and filter behavior. Other Resident text sizes remain unchanged.

## 2026-12-05 — Ticket KPI và Incidents

- SLA report tại `/admin-details/ticket-metrics` hiển thị hai tỷ lệ mở lại theo ticket, closure chưa rõ nguồn và nhóm backlog theo priority, tuổi, khu vực và assignee. Giữ kết quả theo mốc `asOf` khi tải các trang record. Bộ lọc có ngày, category, priority, khu vực, assignee/unassigned và live/demo.
- Staff/Admin mở danh sách từ Dashboard tại `/manager-dashboard-details/incidents`. Các route `create`, `[id]` và `metrics` xử lý lập sự cố, timeline, vòng đời, ticket liên quan, log gửi và KPI. Quyền thao tác chi tiết đọc từ `allowedActions`. Lỗi phiên bản làm mới dữ liệu trước khi gửi lại. Mất xác nhận giữ nguyên payload và key cho nút thử lại trên màn hiện tại.
- Student mở `/student-request-details/incidents` để xem Active/Ended. Route `[id]` chỉ hiển thị nội dung công khai và ticket cá nhân. Home và form tạo ticket gắn nhãn sự cố ảnh hưởng đến phòng. Inbox và ticket có link theo ID do backend trả về. Nút gửi ticket vẫn hoạt động khi danh sách sự cố rỗng hoặc lỗi.
- Màn Dormitory incidents của Student dùng hai tab trạng thái Active/Ended và thẻ bấm toàn hàng. Thẻ có icon dịch vụ, mã và tên sự cố, badge trạng thái, ảnh hưởng đến phòng, khu vực và thời điểm dự kiến nếu có. Khối thời điểm có nền vàng khi cập nhật quá hạn. Mỗi tab có thông báo trống riêng.

## 2026-12-07 — Danh sách Incidents cho Admin/Staff

Mở từ Dashboard → Incidents tại `/manager-dashboard-details/incidents`. New incident là thao tác chính, Metrics là thao tác phụ. Search có thể xóa nhanh. Filters hiển thị số bộ lọc đã bật. Thẻ sự cố là vùng chạm mở chi tiết và hiển thị loại, trạng thái, mức độ, khu vực, liên hệ, ticket liên kết và lịch cập nhật. Cụm nút và tìm kiếm xếp dọc dưới 360dp hoặc khi `fontScale > 1.3`. Số mục trên màn đếm các thẻ đang hiển thị. Tìm kiếm tiếp tục dùng các trang đã tải.

Hai thẻ đầu của Incident details (Staff/Admin) được gộp thành một thẻ tổng quan. Thẻ hiển thị loại, trạng thái, mức độ, liên hệ, khu vực, ticket, thời điểm phát hiện và lịch cập nhật. Hàng Latest notification mở tab Deliveries. Các dữ liệu bổ sung như Workaround và trạng thái cần đổi liên hệ vẫn hiện khi áp dụng.

Tab Linked tickets dùng một thẻ có số lượng và danh sách ticket với badge trạng thái. Chạm hàng mở ticket. Khi có quyền, Link tickets mở popup chọn nhiều ticket theo mẫu Add affected area, với dấu cộng và danh sách Selected tickets cho phép bỏ chọn. Icon Unlink của từng ticket đã liên kết mở popup nhập lý do.

Tab Updates dùng cùng hàng timeline với Ticket History. Khoảng đệm giữa các mốc được tăng từ 12 lên 16dp trong Incident details của Staff/Admin. Nội dung sự cố, người thực hiện, thời điểm, trạng thái và số người nhận tiếp tục lấy từ dữ liệu của incident.

Incident details của Student tại `/student/requests/incidents/[id]` dùng một thẻ tổng quan có icon theo loại, badge trạng thái, mức độ và ảnh hưởng đến phòng. Thông tin liên hệ, khu vực, lịch cập nhật và hướng dẫn tạm thời dùng cách trình bày của các màn chi tiết. Your linked tickets mở các ticket của chính Student. Public timeline dùng hàng Ticket History, chỉ hiện nội dung công khai từ dữ liệu Student và có trạng thái trống.

Tab Deliveries đặt icon giao phát, người nhận, phòng và số cập nhật ở đầu thẻ, với badge trạng thái cố định ở góc trên bên phải. Tên và thông tin người nhận có thể xuống dòng trong cột bên trái. Dưới đường phân cách là kênh, số lần thử và thời điểm gửi nếu có, mỗi mục có icon riêng. Thông tin đọc dùng màu chữ chính để dễ đọc. Lỗi giao phát vẫn hiện trong thẻ nếu có. Nút Filters mở popup với icon trước Channel, Delivery status và Update. Lựa chọn Update đang bật có viền xanh Dormly. Chỉ Apply filters thay đổi bộ lọc của danh sách.

Incident actions dùng nút Start work Primary/Form toàn hàng khi khả dụng. Các nút còn lại dùng Standard và Soft Saturated, xếp theo cặp và chuyển sang một cột dưới 360dp hoặc khi `fontScale > 1.3`. Mỗi hành động trong `allowedActions` mở popup giữa màn hình với hiệu ứng fade. Edit incident details và Change affected areas dùng giao diện các trường tương ứng từ New incident. Add internal note, Mark restored và Cancel incident có chiều cao theo nội dung.

## 2026-12-07 — Thu gọn điều khiển danh sách Incidents

Riêng danh sách Admin/Staff, nút thao tác và các ô nhập dùng padding dọc 6dp. Nút và vùng nhập có chiều cao tối thiểu 48dp và vẫn tăng theo cỡ chữ. Các lựa chọn và ô tìm trong phần Filters dùng biến thể compact.

## 2026-12-07 — Cỡ chữ New incident và Incident metrics

Nhãn, nội dung, ô nhập và nút của hai màn dùng 13/18sp. Tiêu đề nhóm dùng 14/20sp, chú thích 12/16sp và mã incident đứng đầu bản ghi dùng 16/22sp. Các nút và lựa chọn compact giữ vùng tương tác tối thiểu 48dp và khả năng phóng chữ. Header điều hướng giữ chuẩn chung.

Trên New incident, Type hiển thị ba lựa chọn có icon Electricity, Water và Wi-Fi. Các lựa chọn xếp dọc dưới 360dp hoặc khi `fontScale > 1.3`. Title có ô nhập kèm ví dụ, Severity dùng các hàng radio Low, Medium và High với mô tả tác động. Ba phần dùng icon MaterialCommunityIcons, với khoảng cách 16dp mỗi phía quanh đường ngăn 1dp. Lựa chọn Type và Severity đang bật dùng viền xanh Dormly; Type nhận diện bằng nền và viền xanh. Publish incident giải thích việc thông báo cho cư dân ở khu vực bị ảnh hưởng.

Contact và Add affected area có icon người và ghim vị trí ở tiêu đề, dùng các hàng danh sách của bộ chọn người nhận Notifications. Contact chọn một mục. Vùng ảnh hưởng hỗ trợ thêm hoặc xóa từng mục, ẩn các mục đã chọn khỏi danh sách thêm và giữ giới hạn 50 khu vực. Preview recipients tiếp tục dùng các khu vực đã chọn.

Kết quả Preview recipients của New incident tách số người nhận, số phòng và danh sách khu vực. Detected at, Message, Next update, Estimated restoration và Workaround dùng cùng kiểu tiêu đề icon và hiển thị lỗi tại ô khi bấm Publish. Ba mốc thời gian có ô ngày và giờ riêng, nhập số theo `DD/MM/YYYY` và `HH:mm` (24 giờ, giờ Việt Nam), tự chèn dấu phân cách và báo ngày hoặc giờ không hợp lệ khi nhập đủ số. Detected at bắt buộc và không được ở tương lai. Next update bắt buộc và phải ở tương lai. Estimated restoration tùy chọn và phải ở tương lai nếu nhập. Message cần 10–4.000 ký tự và Workaround tùy chọn tối đa 2.000 ký tự sau khi bỏ khoảng trắng đầu cuối.

## 2026-12-14 — Nhập ngày giờ toàn ứng dụng

Ô ngày dùng `DD/MM/YYYY`, ô giờ dùng `HH:mm` (24 giờ), kỳ hóa đơn dùng `MM/YYYY`, và năm học dùng bốn chữ số. Các ô dùng bàn phím số, tự chèn dấu phân cách khi cần và kiểm tra giá trị nhập. Trường cần cả ngày và giờ dùng hai ô riêng. Phân phòng vẫn cho nhập ngày mà bỏ giờ, lấy 00:00 theo giờ thiết bị. Bộ lọc SLA cho phép thêm giờ theo giờ Việt Nam, hoặc nhập ngày để lấy trọn ngày. Dữ liệu gửi và cơ chế xử lý múi giờ giữ theo từng nghiệp vụ.

## 2026-12-07 — Bộ lọc danh sách Incidents

Status, Type và Update time hiển thị thành ba dải chip cuộn ngang theo mẫu Tickets. Nút hình bộ lọc 48dp cạnh ô tìm kiếm mở hai mục Area và Contact. Nút có nhãn trợ năng và đổi nền khi đang mở hoặc có bộ lọc nâng cao được áp dụng. Hai mục hiển thị lựa chọn hiện tại, giữ tìm kiếm với danh mục dài và tự đóng phần chọn sau khi áp dụng. Clear filters xóa cả bộ lọc nhanh và bộ lọc nâng cao.

## 2026-12-07 — Chip lọc nhanh gọn trên Incidents

Status, Type và Update time dùng chip chữ 12/16sp, padding dọc 4dp, ngang 10dp và nền hiển thị cao tối thiểu 30dp. Vùng bấm giữ 48dp. Ba nhóm cùng bo góc 14dp. Lựa chọn đang bật dùng màu theo giá trị cùng viền cùng tông đậm hơn nhẹ, không có dấu tick. Nút lọc nâng cao tiếp tục mở Area và Contact.

## App-wide filter chip standard (2026-12-07)

Use the current filter chip specification in [UI_DECISIONS.md](UI_DECISIONS.md#chuẩn-chip-lọc-ngang) for Incidents and other filter chips. The previous Incidents dimensions are historical.

## 2026-12-07 — Khoảng cách các hàng lọc Requests

Category, Priority và Status dùng lề trên 4dp. Các chip giữ kích thước và vùng chạm theo chuẩn chung.

## 2026-12-07 — Manage Filters và Ticket Actions

Manage dùng tiêu đề nhóm Building / Block và Floor cỡ 13/18sp, weight 700 như Resident. Trong Ticket Detail của Staff/Admin, các nút Actions có viền 1dp, nhãn 13/18sp và icon thao tác. Start work dùng xanh, Reject ticket dùng đỏ, các thao tác phụ dùng nền trắng. Footer modal giữ biến thể hành động tương ứng, Cancel có viền trung tính. Các quy tắc quyền và luồng xử lý giữ nguyên.

## 2026-12-07 — Modal Metrics và Filters của Incidents

Nút Metrics ở danh sách Admin/Staff mở bottom sheet Incident metrics với Area và Contact cùng hàng. Area có khoảng ngày, loại, khu vực, KPI và bản ghi cùng mốc `asOf`. Contact tra cứu sự cố theo đầu mối hiện tại qua API danh sách phân trang. API KPI hiện chưa có bộ lọc theo contact. Route Metrics cũ dùng cùng nội dung.

Nút Filter cạnh ô tìm mở bottom sheet Area/Contact, có ô tìm trong từng tab và nút Done. Thay đổi lựa chọn áp dụng ngay. Clear filters xóa cả bộ lọc nhanh lẫn bộ lọc nâng cao. Đóng modal giữ giá trị đang áp dụng trên danh sách.

## 2026-12-07 — Hàng chọn Area và Contact trong modal Incidents

Hai modal dùng cùng kiểu danh sách với màn gửi thông báo. Các hàng nằm trong một khung có đường phân cách, icon bên trái và dấu chọn bên phải. Mỗi tab chọn tối đa một giá trị theo API hiện có.

## 2026-12-07 — Viền focus và chiều cao modal Incidents

Ô nhập trên Incidents đổi màu ngay trên viền hiện có khi focus. Hai modal Filters và Metrics lấy chiều cao 88% vùng khả dụng. Nội dung cuộn trong modal để chuyển tab không làm đổi chiều cao. Tab được chọn dùng xanh đậm. Danh sách Area/Contact tách khỏi ô tìm và Show more bằng khoảng cách 12dp, Show more dùng chữ đậm và giữ vùng chạm 48dp.

## 2026-12-09 — Nội dung Incident Metrics

Resident impact tách Affected, Notified và Marked as read thành các ô số, xếp dọc trên màn hẹp hoặc chữ lớn. Affected đếm theo cặp sự cố–cư dân. Notified và Marked as read đếm cư dân duy nhất. Timing and delivery tách thời lượng trung vị, cam kết cập nhật và giao nhận. Metric records dùng chip cuộn ngang và dòng mở rộng, giữ Included/Excluded, lý do, số đo, mốc thời gian và liên kết sự cố. Record chỉ tải khi mở và dùng cùng `asOf` với summary.

## 2026-12-09 — Assignment history và header chi tiết

Room assignment history của Resident Detail và Assignment history của phòng dùng card trắng, danh tính và trạng thái ở đầu, khối Assignment period nền xanh nhạt, dấu Open-ended và dòng Assigned by có vạch phân cách. Resident history duy trì dạng chỉ đọc. Room Detail giữ Move out, liên kết hồ sơ và hợp đồng theo điều kiện hiện có. Danh sách Current residents giữ cách hiển thị hiện hành.

Resident Detail, Room Detail và danh sách Incidents dùng kiểu Back mới. Nền nút 28dp, vùng chạm 48dp, icon chevron 18dp và bo góc 8dp. Header đầy đủ có subtitle và sóng, header thu gọn ẩn cả hai. Incidents hiện subtitle Manage electricity, water and Wi-Fi incidents, và icon Metrics bên phải mở modal từ header.

## 2026-12-09 — Tinh chỉnh nút Back, Current residents và Metrics

Cập nhật quy cách của mục Assignment history và header chi tiết ở trên. Back trong Resident Detail, Room Detail và Incidents dùng mặt tròn 40dp với chevron khi mở rộng, 32dp với mũi tên trái khi thu gọn. Vùng chạm vẫn 48dp. Room Detail dùng cùng thẻ cho Current residents và Assignment history. Assigned by có weight 600. Thời điểm dùng DD/MM/YYYY HH:mm theo múi giờ thiết bị. Move out giữ điều kiện hiển thị và xác nhận. Metrics trong header Incidents dùng nút icon kèm chữ và viền trắng theo mẫu Requests/Resident.

## Header toàn ứng dụng — 2026-12-09

Ở màn dùng `HeaderChrome`, bóng gradient 8dp và viền dưới 0.5dp nằm ở mép dưới toàn bộ cụm sticky. Cả hai hiện dần từ 50% đến 100% tiến trình thu gọn.

Áp dụng [chuẩn header chung](UI_DECISIONS.md#chuẩn-header-toàn-ứng-dụng--2026-12-09) cho các màn Student, Staff và Admin đã có header. Login, Register và Forgot password dùng bố cục xác thực ban đầu, với logo và tiêu đề trong nội dung cuộn.

## Admin Dashboard — cập nhật cỡ chữ 2026-12-09

Admin Dashboard `/(admin)/dashboard` áp dụng [chuẩn chữ theo vai trò](UI_DECISIONS.md#cỡ-chữ-admin-dashboard--2026-12-09) của Resident Detail và Room Detail cho nội dung. Màn này phục vụ Staff và Admin. Admin Overview thuộc nhóm `(admin-console)` có bố cục riêng.

## Monthly ticket activity — 2026-12-09

Tại Ticket Statistics và Report Summary, lựa chọn 3, 6 hoặc 12 tháng cập nhật biểu đồ, Total created, Total resolved và Ticket resolution rate theo cùng khoảng. Ticket resolution rate bằng tổng resolved chia tổng created trong cả kỳ và hiện — khi kỳ thiếu dữ liệu hoặc tổng created bằng 0. Bên dưới, bảng Monthly resolution rates hiện Month, Created, Resolved và Rate (%) với tỷ lệ riêng từng tháng. Tháng thiếu dữ liệu hoặc có created bằng 0 hiện — ở cột tỷ lệ. Tỷ lệ có thể vượt 100% khi resolved gồm ticket từ tháng trước. Nếu API thiếu một phần số liệu, mỗi thẻ cộng các tháng có dữ liệu và ghi rõ số tháng đã báo cáo.

## SLA report — modal bộ lọc 2026-12-09

Tại `/admin-details/ticket-metrics`, mở bộ lọc từ nút Filters cạnh dòng tóm tắt ở đầu vùng cuộn báo cáo. Apply filters áp bản nháp hợp lệ và đóng modal. Reset filters áp bộ lọc mặc định và đóng modal. Đóng bằng nút X hoặc Back của hệ điều hành bỏ bản nháp. Mở lại hiển thị bộ lọc đang áp dụng. Modal cuộn độc lập với báo cáo và giữ footer thao tác.

## Settings — chuẩn cỡ chữ và nút 2026-12-09

Thực hiện trên `/(admin)/settings`. Áp dụng chuẩn giao diện cho My Profile, System Settings và Log out. Staff và Admin giữ quyền điều hướng, lưu hồ sơ và đổi mật khẩu theo logic đang dùng.

## Chuẩn ô nhập toàn ứng dụng

Ô nhập và ô tìm kiếm dùng chữ 14/20sp, đệm dọc trong ô 14dp mỗi bên, khung tối thiểu 50dp gồm viền, bo góc 16dp và viền mặc định 1dp slate-200. Áp dụng cả Login, Register, Forgot password. Ô nhiều dòng và cỡ chữ lớn được phép tăng chiều cao.

## System Administration và Activity Log — 2026-12-10

Settings của Admin mở `/admin-details/system` và `/manager-settings-details/activity-log`. Role có nút Edit ngang tên. Activity Log hiển thị tối đa 10 sự kiện mỗi trang cùng phạm vi bản ghi, nút Previous/Next và số trang. Sheet Action/Entity cao 82% vùng modal. Mỗi lần đổi hoặc đặt lại bộ lọc đều quay về trang đầu. Thẻ giữ mã thô và màn hình giữ thao tác làm mới. Tiêu đề nhóm và hàng điều hướng của Settings dùng nền icon tròn 40dp.

## Student Home — 2026-12-12

Tab Home của Student tại `/student/home` lần lượt hiển thị phòng hiện tại, sáu lối tắt, hóa đơn, tình trạng yêu cầu và thông báo. Thẻ Your room dùng viền xanh nhạt 1dp, nền chuyển sắc từ xanh nhạt về trắng và lớp sóng ở góc trên bên phải, tên phòng nổi bật, icon giường bên phải và dải ba mục Block, Floor, số cư dân có icon riêng. Khi đã có phòng, chân thẻ đặt Stay & contract viền xanh và View room nền xanh cạnh nhau, cùng cỡ Standard. Dải thông tin và nút xếp dọc khi màn rộng dưới 360dp hoặc `fontScale > 1.3`. Quick actions dùng sáu thẻ trắng viền mảnh, icon trên ô màu nhạt và mũi tên chỉ hướng. Thẻ xếp hai cột, chuyển thành một cột khi rộng dưới 350dp, khi `fontScale > 1.3`, hoặc khi đồng thời rộng dưới 375dp và `fontScale > 1.15`. Bills & deadlines đặt tổng tiền và số hóa đơn chưa trả trong khối tóm tắt, dùng màu đỏ nhạt và badge đếm khi có hóa đơn quá hạn. Thẻ hóa đơn ưu tiên có dải hạn thanh toán riêng cùng trạng thái. View all mở danh sách hóa đơn, còn thẻ hóa đơn mở chi tiết. Your status có thẻ sự cố nền sóng xanh nhạt với nút mở danh sách màu xanh, thẻ Tickets với lưới 2×2 có icon tròn và nút My tickets, cùng thẻ chuyển phòng viền xanh nhạt. Bốn ô ticket xếp một cột khi rộng dưới 360dp hoặc `fontScale > 1.3`. Nút Check the completed work xuất hiện khi có ticket chờ xác nhận và dùng Soft Saturated xanh dương, cỡ Standard. Thẻ chuyển phòng hiển thị trạng thái gần nhất và đổi mũi tên thành icon thử lại khi tải lỗi. New notifications hiển thị ba thông báo gần nhất trong các ô có icon theo mức ưu tiên, thời điểm và mũi tên. Ô chưa đọc có nền xanh nhạt và dấu chấm dựa trên trạng thái từ inbox. View all và từng ô mở màn Notification. Header thu gọn, kéo để làm mới, trạng thái chờ, trống, lỗi và nội dung đã tải vẫn theo luồng hiện có.
