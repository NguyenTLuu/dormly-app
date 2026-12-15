# UI Decisions

## Chuẩn cỡ chữ và kích thước UI — 2026-12-07

Lấy **Resident Detail** (`/manager-details/student/[id]`) và **Room Detail** khi node là phòng (`/manager-details/room/[code]`) làm mẫu mặc định khi thiết kế mới hoặc chỉnh UI theo yêu cầu. Dùng font hệ thống và giữ khả năng phóng chữ của thiết bị. Nếu màn đang sửa có lựa chọn riêng đã được duyệt, giữ lựa chọn đó trong phạm vi tương ứng.

| Vai trò chữ | Cỡ / dòng | Độ đậm tham chiếu |
| --- | --- | --- |
| Chú thích, metadata, nhãn mô tả và hướng dẫn | 12 / 16sp | 500 cho caption trên các màn Detail |
| Nội dung, nhãn form và nút | 13 / 18sp | Nội dung 400, giá trị cần đọc nhanh hoặc option thường 500, nút và option đã chọn 600 |
| Tiêu đề nhóm | 14 / 20sp | 600 trên card, 700 trong modal |
| Tên chính trong card và tiêu đề modal | 16 / 22sp làm mốc cho UI mới | 700. Tên phòng và cư dân ở hai màn hiện dùng `DormlyTypography.body` (16 / 24 mặc định, 17 / 25 trên iOS). Modal dùng đúng 16 / 22. |

- Card chính dùng padding và khoảng cách nội bộ 12dp, bo góc 16dp. Khối phụ trong card dùng padding và bo góc 12dp. Hai màn cách các khối chính trong vùng cuộn 14dp.
- Dùng khoảng cách 4dp giữa chữ liên quan, 8dp giữa icon và chữ, 12dp giữa các cụm thông tin. Badge tham chiếu đệm ngang 8dp, dọc 4dp, bo góc 8dp.
- Đường ngăn giữa các cụm dữ kiện dùng `FactDivider`, dày 1dp theo cả hai hướng và dùng màu viền trung tính. Đặt đường ngăn thành phần tử riêng. Cụm dữ kiện trong thẻ tổng quan dùng khoảng cách 12dp đến đường ngăn. Các phần biểu mẫu có thể dùng khoảng cách riêng theo bố cục đã duyệt.
- Dùng mẫu **Add affected area** của New incident cho các danh sách chọn nhiều mục tương tự. Dùng hàng có icon và dấu cộng để thêm, loại mục đã thêm khỏi danh sách chọn, hiển thị danh sách Selected riêng có nút gỡ và giữ giới hạn theo nghiệp vụ. Trong Incidents dùng lại `IncidentAudienceMultiChoice`.
- Timeline của Updates trong Incident details dùng cùng hàng `HistoryEventItem` với Ticket History, với icon tròn, đường nối dọc và bố cục nội dung theo từng mốc.
- Icon đầu nhóm thường 18dp trong ô 28 × 28dp, bo góc 8dp. Avatar Resident 40dp. Icon giường chính 22dp trong ô 36 × 36dp. Icon nút thường 18dp.
- Nút thao tác và ô nhập tham chiếu có chiều cao vùng chạm tối thiểu 48dp. Với cụm thông tin hoặc nút đang dùng hai cột ở hai màn mẫu, xếp dọc khi chiều rộng dưới 360dp hoặc `fontScale > 1.3`. Cho chữ xuống dòng khi cần.
- Dùng các kích thước này cho nội dung, card, form và modal. Với header điều hướng và thành phần dùng chung, kiểm tra mẫu hiện có và phạm vi trước khi đổi.

Mã tham chiếu gồm [ResidentDetailContent.tsx](../src/features/residents/components/ResidentDetailContent.tsx), [RoomDetailContent.tsx](../src/features/rooms/components/RoomDetailContent.tsx) và [RoomEditorPresentation.tsx](../src/features/rooms/components/RoomEditorPresentation.tsx).

### Chuẩn nút và ô nhập

Dùng thang chữ của Resident Detail và Room Detail. Áp dụng bảng mật độ dưới đây cho nút có nhãn trong toàn ứng dụng.

| Mật độ | Chiều cao mặt tối thiểu | Chiều rộng tối thiểu | Bo góc | Đệm ngang mỗi bên | Đệm dọc mỗi bên |
| --- | --- | --- | --- | --- | --- |
| Compact | 32dp | 72dp | 10dp | 16dp | 6dp |
| Standard | 40dp | 88dp | 12dp | 16dp | 8dp |
| Primary/Form | 48dp | 96dp | 12dp | 20dp | 12dp |

- Dùng font hệ thống 13/18sp, weight 600. Icon đi cùng nhãn thường 18dp. Màu và độ rộng viền của nút recipe lấy từ `colorStyle`, `colorFamily` và trạng thái. Kích thước vẫn dùng `DormlyButton`.
- Ưu tiên tỷ lệ rộng/cao 2:1–2.5:1 cho nút nhãn ngắn. Tỷ lệ 1:1 dành cho nút chỉ có icon. Dùng `minWidth` và `minHeight` để nút tăng theo nhãn hoặc cỡ chữ hệ thống.
- Mặt nút và vùng chạm được tính riêng. Vùng chạm tối thiểu 48 × 48dp. Dùng khung bọc hoặc `hitSlop` trong phạm vi khung để các vùng chạm liền kề không chồng nhau.
- Dùng Compact cho Edit, View, Details, Add và thao tác phụ trong thẻ hoặc danh sách. Ưu tiên đặt cùng hàng với nội dung khi đủ chỗ. Nút cùng nhóm và cùng vai trò dùng cùng chiều cao, bán kính, chữ và khoảng cách.
- Dùng `ActionButton` với `size="compact"`, `size="standard"` hoặc `size="form"`. `LabeledButton` và `ButtonLabel` trong cùng module cung cấp cùng kích thước cho touchable có nội dung riêng. Nơi gọi chọn mật độ rõ ràng. `IconButton`, Refresh, Back và `FilterChip` dùng quy chuẩn riêng. Liên kết chữ, tab, lựa chọn, hàng điều hướng và thẻ bấm có bố cục riêng.
- Với nút có icon và nhãn đặt cạnh nhau, giữ `flex-row` khi chuyển `LabeledButton` sang recipe. Chỉ xếp icon trên nhãn khi bố cục màn hình chủ đích dùng cột. Nút xóa announcement trên màn chi tiết và trong bước xác nhận dùng `size="form"`. Hai CTA Assign resident và Add location trên Manage dùng cỡ Primary/Form với recipe Outline blue.
- Trong Ticket Action, Edit location, Add location và Assign resident, nút đóng dùng Ghost slate. Ô icon tiêu đề dùng màu Borderless cùng family với CTA xác nhận.

| Thành phần | Chữ | Kích thước mặc định |
| --- | --- | --- |
| Ô nhập một dòng hoặc ô tìm kiếm | 14sp, dòng 20sp | Khung gồm viền cao tối thiểu 50dp, bo góc 16dp, đệm dọc trong ô 14dp mỗi bên. Hỗ trợ icon trong ô. |
| Nhãn field và lựa chọn | 13sp, dòng 18sp. Nhãn và lựa chọn đã chọn dùng weight 600, lựa chọn thường dùng weight 500 | Lựa chọn bấm được cao tối thiểu 48dp, padding dọc 6dp. |
| Chú thích và hướng dẫn | 12sp, dòng 16sp | Đặt cạnh nội dung cần giải thích. |

- **Thứ bậc nút.** `primary` cho CTA chính, `saturated` cho quyết định nghiệp vụ, `outline` cho thao tác phụ cần viền, `borderless` cho tiện ích nhẹ, `ghost` cho thao tác chữ. Chọn độc lập family `blue`, `green`, `red`, `slate` hoặc `amber`. Dùng [Button Color System](ui-ux/button-color-system/BUTTON_COLOR_SYSTEM.md) làm chuẩn hiện hành.
- **Thao tác chữ trong nội dung.** `View history` / `Current only` và `Open contract` dùng Ghost blue, `Move out resident` dùng Ghost red. Ghost chỉ đổi opacity của chữ và icon khi nhấn. Giữ vùng chạm, nhãn trợ năng và xác nhận Move out. Các banner retry mang màu ngữ nghĩa, Header, input, chip, bảng phân trang và các control chuyên biệt giữ quy tắc riêng.
- **Form và tìm kiếm:** dùng `FormField` hoặc `ManagementInput` với nhãn rõ ràng, kèm trạng thái focus và lỗi. Dùng `SearchField` cho ô tìm có icon và nút xóa khi có nội dung. Dùng `ManagementChoice` với `variant="everyday"` và `compact` cho lựa chọn dạng này, đồng thời truyền cỡ chữ 13/18sp.
- **Cỡ chữ và vùng chạm:** dùng font hệ thống. Đặt `minHeight` để nút và field tăng chiều cao khi nhãn dài hoặc cỡ chữ tăng. Ô nhiều dòng tăng theo nội dung. Khi chiều rộng dưới 360dp hoặc `fontScale > 1.3`, xếp dọc các cụm nút hoặc cụm ô tìm và nút lọc đang đặt ngang.
- **Cách áp dụng.** Chọn `size` theo bố cục, chọn recipe đầy đủ cho màu và dùng `style` tại màn cho layout. Với ô nhập, kiểm tra `labelStyle` và style chữ theo bảng. Các ghi chú màu nút đời trước bên dưới giữ làm lịch sử.

Mẫu trong mã nguồn gồm [danh sách Incidents](../src/features/incidents/screens/OperatorIncidents.tsx), [form New incident](../src/features/incidents/components/IncidentForm.tsx) và [Incident metrics](../src/features/incidents/screens/IncidentMetricsScreen.tsx).

### Nút có nhãn trên header

Dùng `HeaderActionButton` cho Metrics, SLA, New, Add, Edit và các thao tác có nhãn tương tự trên header xanh. Mặt nút cao tối thiểu 36dp, rộng tối thiểu 72dp và thường tối đa 100dp. Đệm ngang 10dp, dọc 6dp, bo góc 10dp, nền trong suốt, viền trắng 1dp với opacity 35%. Căn giữa cụm icon trắng 16dp và chữ hệ thống trắng 13/18sp, weight 600, cách nhau 6dp.

- Ưu tiên tỷ lệ rộng/cao 2:1–2.5:1, tối đa 2.8:1 nếu nhãn hiển thị đầy đủ ở font scale mặc định. Nút lấy chiều rộng theo nội dung, giữ nguyên cỡ chữ và cho phép xuống dòng khi cần.
- Khi cỡ chữ tăng, mở giới hạn chiều rộng theo màn hình. Có thể dùng `allowWideLabel` khi nhãn dài. Header dùng bố cục xuống hàng sẵn có trên màn hẹp hoặc cỡ chữ lớn.
- Khung chạm cao tối thiểu 48dp, tách mặt nút. Giữ mặt nút cùng kích thước khi header mở rộng hoặc thu gọn. Back và Notification dùng nút icon tròn riêng.

### Bóng thẻ danh sách

Dùng `DormlyShadow.listItem` với `boxShadow: 0px 2px 8px rgba(15, 23, 42, 0.06)` hoặc class `shadow-dormly-card` lấy từ cùng token cho thẻ độc lập trên nền màn hình, bao gồm Roles và Permissions. Đặt bóng trên khung ngoài cùng có nền và bo góc, giữ viền nhạt để các thẻ dễ phân biệt. Các hàng phân cách bên trong một thẻ, chip và trường nhập giữ nền phẳng.

### Chuẩn chip lọc ngang

Dùng hình học của chip **Incidents** và mật độ của chip **Manage** cho các chip lọc trong ứng dụng. Mỗi màn quy định màu khi chọn theo ngữ nghĩa riêng.

Dải trạng thái Invoices dùng một hàng cuộn ngang với chip rộng theo nhãn và số lượng. Mặt chip và vùng chạm dùng kích thước chuẩn bên dưới. Manage và Requests lấy khoảng cách trực quan 8dp từ thanh tìm kiếm đến bộ lọc của Residents làm mẫu. Với dải chip Requests, tính cả phần đệm của vùng chạm vào khoảng cách này.

| Thuộc tính | Thông số |
| --- | --- |
| Chữ | 13sp, dòng 18sp, weight 500 thường và 700 khi chọn |
| Mặt chip | Cao tối thiểu 32dp, padding dọc 4dp và ngang 12dp |
| Vùng chạm | Tối thiểu 48 × 48dp, mặt chip căn giữa theo chiều dọc |
| Viền và bo góc | Viền 1dp, bo góc 14dp |
| Khoảng cách | 8dp giữa các chip |

Nhãn chip viết hoa chữ đầu câu. Giữ cách viết chuẩn của chữ viết tắt, tên như Wi-Fi và mã định danh như A301.

Dùng `FilterChip` trong `SelectionControls.tsx`. Nền trắng và viền trung tính cho chip chưa chọn. Truyền `selectedPalette` theo màn cho nền, chữ và viền khi chọn. Giữ font hệ thống, trạng thái focus và nhãn trợ năng. Các dải có thể cuộn ngang hoặc xuống hàng theo bố cục hiện có.

### Viền của lựa chọn trong bộ lọc

Lựa chọn lọc đang bật dùng nền xanh nhạt và viền xanh Dormly 1dp ngay trên viền hiện có. Mục chưa chọn dùng viền trung tính. Giữ viền xanh sau khi bỏ focus và khi nhấn lại mục đang chọn. Với danh sách radio mới dùng `ManagementChoice` phiên bản `everyday`, bật `selectedBorder` để lấy màu `DormlyColors.selection.foreground`. `focusAppearance="border"` chỉ điều khiển ô tìm kiếm, nên cần kiểm tra riêng màu viền của hàng được chọn, hàng chưa chọn và trạng thái đang nhấn. Delivery filters → Update là mẫu áp dụng.

## Resident input border — 2026-11-23 (current)

Theo yêu cầu giảm viền ngoài, contained-focus FormField tại New account dùng border1dp thay2dp cả focused/unfocused; giữ xanh focus, đỏ error và không outer outline. Typography/padding không đổi; total outer height giảm2dp theo border. Chỉ account editor đang opt-in border mode; default consumers khác không đổi.

## Quyết định ưu tiên cao nhất — 23/11/2026

Tất cả plans/phase roadmaps/header concepts/visual specs trước đây đã bị người dùng hủy hiệu lực triển khai. Sửa từng screen theo yêu cầu mới, đồng bộ màu/icon/typography/spacing/radius và cách tương tác giữa screens; không tự redesign các màn khác. UI hiện tại và các lựa chọn người dùng thực sự chấp thuận là cơ sở, không mặc định dùng lại layout đã bị từ chối chỉ vì source/spec tồn tại. Các quyết định lịch sử bên dưới được giữ để truy vết. [Current UI workflow](ui-ux/CURRENT-UI-WORKFLOW.md).

## Student Home Everyday A1 — 2026-11-23

Home dùng semantic canvas, gutter16/section24/card16/radius16, grouped surfaces ít decoration. Quick actions giữ labels/icons/order/destinations và rule width<360 && fontScale>1.2, Pressable đổi fill khi nhấn, min-height112 và labels wrap. Ticket status reflow một cột khi hẹp/chữ lớn; Awaiting confirmation dùng warning, Closed success. Transfer error dùng Retry và tone neutral, giữ callback/refetch. Inbox giữ cached preview khi read failure như source cũ, message excerpt3 dòng và priority Everyday. Bills giữ normalization/formatter/due semantics, numeric style không cắt tiền. Header toàn app tiếp tục hoãn, chỉ cải thiện controls/metadata trong Home slot. Report docs/ui-ux/reports/PHASE-4-A1-REPORT.md.

## Phase3 recovery — 2026-11-23

Đã phục hồi source tokens và primitives gốc, gồm ActionButton/IconButton, DataRow, FormField/FormSheet, SearchField/SelectionControls, SemanticBadge/DomainStatusBadge, AsyncState/OperationFeedback và adapters. Legacy defaults và opt-in Everyday là hợp đồng hiện hành. NativeWind namespaced tokens dùng canonical dormly-tokens.js, public exports từ constants/theme. Giữ headers hiện tại, việc hoàn thiện header tiếp tục hoãn. Các nguyên tắc trong Phase3 specs áp dụng cho việc migrate A1 sắp tới. Báo cáo docs/ui-ux/reports/PHASE-3-RECOVERY-REPORT.md.

## Header Concept C implemented

Header dùng chung nằm tại `src/components/layout/header/DormlyHeader.tsx`. ManagerHeader/AdminHeader/StudentRequestHeader là adapters. Home/Room/Profile đã dùng shared shell. Content tối thiểu80 và wave44 dưới safe area, title25/subtitle14, hai lớp SVG bất đối xứng, gutter20–24. Chữ lớn và action có thể làm chiều cao tăng. Các overlap32 cũ được thay bằng gap8. Status bar light khi screen focus. Native acceptance pending. Chi tiết tại docs/ui-ux/reports/PHASE-3-HEADER-IMPLEMENTATION-REPORT.md.

## General Style

- Use NativeWind `className` for layout and styling; use inline styles mainly for dynamic colors and safe-area values.
- Primary page background for newer manager screens: `#F4FAFD`.
- Primary brand/header blue: Tailwind `bg-blue-600`; active navigation blue is approximately `#208AEF`/`#2563EB`.
- Main text: `#1E293B`; secondary text: `#64748B`; muted text: `#94A3B8`.
- Use white cards with restrained borders/shadows and rounded corners.
- Prefer icon-led labels and compact operational layouts over decorative/marketing layouts.

## Authentication

- Auth screens use the light-blue background, DORMLY logo image, white rounded input rows, and blue primary actions.
- Auth forms use shared keyboard-aware scrolling synchronized with native keyboard frames through `react-native-keyboard-controller` and its Reanimated implementation. Preserve existing Next/Done actions; avoid stacking a second keyboard-height translation or `KeyboardAvoidingView` on the same form.

## Manager Screen Pattern

- This operational UI is accessed by backend role `STAFF`; `manager` remains only in existing route, component, and mock-data names for compatibility.

- Bottom-tab screens use `ManagerHeader`: blue rounded-bottom header, title, subtitle, safe-area spacing.
- Content commonly overlaps the header using `-mt-8 px-4`.
- Detail screens linked from manager lists use normal Stack routes with a back button, not nested modals.
- Dashboard is overview-only; detailed lists and expandable breakdowns belong in detail routes.
- Reuse `SectionCard`, `SectionTitle`, `MetricTile`, `ProgressRow`, and `DetailLinkCard`.

## Admin Screen Pattern

- Admin uses the same `#F4FAFD` page background, `blue-600` rounded-bottom header, safe-area spacing, white cards, and compact tab bar as the staff operational UI.
- Admin headers omit the DORMLY brand logo; title/subtitle sit in the same top row as contextual back buttons and screen actions.
- Admin-specific emphasis is limited to a shield icon and system-management copy; controls use the shared blue active state and existing status colors.
- Admin list screens use large summary cards, status-colored chips, filter sheets, empty states, and destructive-action confirmation modals based on the supplied Admin reference designs.
- Admin list and detail screens support pull-to-refresh and refetch their React Query data after successful API mutations.

## Color Semantics

- Issue: orange, usually `#F97316` with `#FFEDD5`.
- Complaint: purple, usually `#7C3AED`/`#A855F7` with `#EDE9FE`/`#F3E8FF`.
- Transfer: blue, usually `#2563EB` with `#DBEAFE`.
- Pending: amber; In Progress: blue; Resolved/approved: green; rejected/error: red.
- Notification priority:
    - Normal: blue.
    - Important: amber.
    - Emergency: red.

## Cards and Lists

- Dashboard metric layout is intentionally two larger cards on the first row and three compact cards on the second row.
- Compact metric cards must constrain labels/captions to prevent text jumping.
- Room management uses a two-column grid so operational room cards remain readable.
- Room cards use a horizontal summary layout and show room code, occupancy, gender icon, status color, and active-ticket count.
- Empty rooms are gray and must not show active tickets.
- Room detail emphasizes location, area, occupancy, gender, and amenities without repeating room metrics.
- Room detail includes monthly rent and an Edit action; room edits are local mock state.
- Student management uses a vertical list with avatar, name, student ID, major, and room context.

## Tabs and Filters

- Manager Requests has two top tabs: Tickets blue and Transfers purple. Ticket filters include category, priority, and status; status chips use semantic amber/blue/green/red/slate colors and priority chips use urgent-red, high-orange, medium-amber, and low-teal.
- Manage has two top tabs: Room and Student.
- Resident is a Manager bottom tab with Accounts (blue) and Documents (purple) top tabs. Both views use compact search and horizontal filter chips; account status and document-review controls retain semantic green/amber/red colors.
- Request status is limited to Pending, In Progress, and Resolved.
- Location filters are dependent: select Block before Floor.
- Issue types are standardized to Electric, Water, Internet, and Facility.
- Student search is debounced by 300 ms; advanced filters open in a bottom-sheet-style modal.

## Feedback and Interaction

- Use `sonner-native` toast feedback instead of React Native `Alert`.
- Use Ionicons where possible.
- Notification audience selection supports All residents or multiple selected blocks, floors, or rooms.
- Account activation shows inactive residents, links to their profile/documents, and confirms before enabling sign-in. It does not label them as pending registrations because the backend has no account-review status.
- Manager notification deletion is currently offered only for sent notifications.
- Request information cards use the default `shadow-xl` treatment.
- Selected handler and progress controls must visibly reflect their active state.

## Settings And Shared Content

- The final manager tab is Settings and uses a settings icon.
- Settings uses a live My Profile card for the signed-in Staff/Admin user, with read-only email/role and editable backend-supported contact fields, plus an activity-log link and logout.
- Trong Account Settings của Student, các hàng có icon và mũi tên màu đen. Nút Log out dùng cùng kích thước Primary/Form và màu Soft Saturated red với Settings của Staff/Admin.
- Manager and Admin dashboards also expose a header Log out icon so an operator can end the current session from the primary route.
- Dashboard headers retain only their notification action; logout remains available from Manager Settings.
- In the shared operational route, only Admin accounts can submit resident email. Recipients are selected by the backend all-residents resolver; Staff/Admin can inspect sending history.
- Personal notifications show real title, message, and time, with All/Unread filters. Frontend supports blue (Normal), amber (Important), or red (Emergency) backgrounds/badges when priority is provided; Home previews reuse badges and icon colors. Current backend omits priority, so live inbox/history messages remain neutral without a badge. Do not guess priority or audience.
- Dashboard header notification bell opens the personal in-app inbox. Notification administration/history remains a separate dashboard action.

## Student Home

- Student Home uses the newer light-blue page background, blue personalized header, and compact white overview cards.
- Quick actions use a three-column grid: Issue ticket, My tickets, My invoices, Noticeboard, Student preferences and Emergency. Keep labels to two lines. My tickets is a separate action, not a link next to Your status.
- Home previews the three newest real personal inbox messages; each preview and View all open the Notification tab.
- Weather, activity suggestion, room overview, and request-status values remain typed mock data under `src/data`.
- Issue and complaint quick actions open dedicated student request forms; emergency contact calls the dormitory hotline.

## Student Requests

- Student request forms use normal Stack routes under `/student-request-details/*` with a colored back header and non-overlapping content spacing.
- Issue reports require one of Electric, Water, Internet, or Facility, plus title, description, and priority.
- Complaints use the same detailed form without an issue-type field.
- Issue and complaint forms support local photo, video, and PDF attachment selection.
- Student transfer requests explain the reason for management review; the backend does not allow students to select a destination room.
- My transfers provides personal history/status filters and review details, entered from Home status, Room and Profile. Creating a request opens history and refreshes queries. Home transfer status uses real requests, not the former Pending mock. Do not present the current room as a reviewed request's destination.
- Stay & contract uses the existing contract Stack route with real current/history assignments, dates, location, notes and contract links. Do not show mock bed, rent, contract number or terms. Missing rooms, unavailable location labels and missing/invalid links have explicit states; history stays accessible without a current assignment.
- Thẻ Stay & contract của Student dùng nền trắng với sóng xanh nhạt ở góc, ô icon giường, nhãn vị trí và badge có chấm màu theo trạng thái. Ba hàng thông tin dùng icon riêng và đường phân cách. Khối Contract dùng nền xanh nhạt, nút Open contract link dùng Ghost blue cỡ Standard khi có liên kết hợp lệ. Mã tham chiếu nằm ở chân thẻ. Áp dụng thang chữ và kích thước của màn Detail.
- Student request forms use keyboard-aware scrolling with extra bottom space so inputs and submit actions remain reachable.

## Student Profile

- Edit personal info uses a bounded bottom sheet (max 90% of the available modal height) with shrinkable scrolling content. iOS uses keyboard padding; Android relies on the native Modal's adjustResize to avoid double shrinkage. Reveal the focused input on focus, keyboard-open and layout changes with a 24px margin; keep safe-area bottom space and Next/Done keyboard navigation. Do not combine this with automatic keyboard insets on the same ScrollView.
- Contact edits validate real calendar birth dates and future dates before submission. Explain that changing email signs the user out; after successful email change, require a new login instead of modifying only the in-memory email while retaining the old JWT.

- Edit Profile uses a keyboard-aware bottom-sheet modal with a resident summary, editable contact fields, and fixed visual hierarchy.
- Personal document management and password change use dedicated Stack screens under `/student-profile-details/*`.
- Student documents support authenticated full-screen preview via the shared document viewer in personal mode, with retry and close actions. CCCD front/back and Temporary Residence cards retain backend review status/rejection reasons. Uploads accept PNG/JPEG/GIF/WebP images up to 5 MB, submit as pending and refresh account-scoped queries. Personal mode shows no review/approval guidance.
- Thẻ Personal documents của Student dùng nền trắng, bóng xanh nhẹ, ô icon, badge ngữ nghĩa, dải tên tệp xanh nhạt với chữ 12/16sp và hàng Last updated có icon đồng hồ. Hai nút dùng cỡ Standard. View submitted document dùng Outline blue và Upload/Replace document dùng Primary blue.

## Existing Inconsistencies

- Newer manager screens follow the patterns above; some older student/auth screens use different spacing, icon sets, white backgrounds, and modal styling.
- Do not broadly restyle legacy screens unless the task explicitly requests it.


## Current Role Routing (2026-10-23)

- Only USER, STAFF, and ADMIN grant app access; role names accept the backend ROLE_ prefix and case variations.
- USER opens /(user)/home (formerly the student tab group). STAFF and ADMIN open /(admin)/dashboard (formerly the manager tab group), titled Admin Dashboard.
- The separate pre-existing administration console is retained at /(admin-console) for ADMIN only. The admin-details ticket and invoice Stack routes are shared by STAFF and ADMIN. Notification publishing remains ADMIN-only.
- MANAGER and STUDENT no longer grant route access. Unsupported-role accounts see an explanation and a logout action.
- Existing student-* and manager-* detail routes, feature folders, and backend student-profile contracts retain their technical names. Detail screens remain Stack routes.

## Transfer Review

- Transfer cards open a dedicated Stack detail under manager-details. Review uses real resident and room names, confirmation before approval/rejection, and required rejection notes.
- Approval selects a destination room, persists the manual move first, then records the approved status. A moved resident with a still-pending request can finish review against their current room.

## Resident Profile And Automatic Assignment

- Resident detail groups contact, academic, document status, and room history into separate cards. Document images open in a shared full-screen preview from the detail and review list; pending review requires a successfully rendered image. Academic values are read-only to operators because the backend update targets the signed-in user.
- Automatic assignment uses the backend preference algorithm where eligible. For legacy ENABLE rooms and existing residents, the app chooses a compatible room from live capacity/gender data and saves via the manual assignment API; the form explains this and starts immediately.

## Statistics And Audit Log

- Dashboard links to report, room, and ticket statistics. Cards use actual room assignments and ticket records; monthly ticket volume uses analytics API when available.
- Activity Log displays paginated server records with select filters populated from recorded action/entity codes. Each card shows both the readable action and exact raw codes, alongside actor, entity ID, and time; internal old/new payloads are not exposed. Mock audit items and mock report-export feedback are not shown on these screens.

## Staff Ticket And Invoice Screens

- Open ticket and invoice details as Stack screens so Back preserves the originating list or dashboard.
- Shared invoice entry lives under Dashboard Billing, without adding another bottom tab. Payment recording requires a confirmation modal that states the invoice will become PAID; it does not initiate a bank transaction.
- Ticket status actions display only backend-allowed transitions. Assignment/date edits and invoice generation use existing white-card styling and sonner-native feedback.

## Live Room Management

- Manage uses Rooms / Residents / Locations tabs. Keep room cards in two columns; derive building/floor choices from real hierarchy IDs and display actual resident occupancy without mock ticket badges.
- Room and resident Stack details show backend-supported fields and assignment history. Room editing persists capacity, policy, status, description, and name; it omits unsupported mock fee/area/amenity fields.
- Location deletion and resident move-out use confirmation sheets. Manual reassignment explains that it ends the previous stay. Auto assignment starts immediately and uses app selection for legacy ENABLE rooms or existing residents.

## Live Notification History

- Notifications uses the existing Stack route with an Admin-only notification composer and Staff/Admin server-history list. Composer retains input on errors or zero recipients. Draft/Scheduled/Sent mock tabs and deletion were removed.
- History shows one recipient/channel event per card, exact filters, refresh, Load more, and expandable server details. Personal inbox badges use actual unread entries in the loaded inbox pages.

## Operational Noticeboard

- Dashboard Administration separates Notifications (personal messages/send history) from Noticeboard (public announcements). Do not describe Notifications as publishing public announcements.
- Staff/Admin share a searchable, priority-filtered Noticeboard list with newest-first entries, semantic priority backgrounds/badges and full detail Stack screens. Admin sees Create announcement and confirmed Delete in detail; Staff sees concise read-only guidance. The console Notices tab uses the same list.
- Creation uses a keyboard-aware Stack form, not a modal. Preserve failed drafts, require title/content/priority/author, and respect the 500-character title and 200-character author storage limits. Protect the create route and mutation handlers for Admin. Announcements have no edit API, so no Edit action is offered.

## Extended Administration

- Settings exposes password change to Staff/Admin and System administration to Admin. System administration contains Roles and Permissions only; account creation and role membership editing moved to Resident on 2026-11-23. Forms select existing roles/permissions rather than raw identifiers. Role names remain USER/STAFF/ADMIN; changing membership requires a new login for fresh token claims.

### Resident account actions — 2026-11-23

- Giữ UI Resident xanh/trắng, Accounts/Documents và các filter hiện tại. New account là header action icon person-add-outline; Edit roles là outlined action shield-checkmark-outline trong account card, cùng ngôn ngữ Ionicons và touch target tối thiểu 48.
- Dùng FormSheet/FormField/ActionButton/AsyncState hiện có, không sửa default/shared consumers. Form tạo có name/email/password/phone optional và multi-select role checkbox; form sửa chỉ có identity và role, không thêm editor hồ sơ. Inline validation, pending/disabled, lỗi giữ draft, explicit retry và toast sonner-native.
- Chỉ ADMIN có các action mới, không cho sửa role chính mình. Không tự chọn role khi tạo; phải chọn ít nhất một role hợp lệ từ registry. Tài khoản mới inactive theo backend, không tự kích hoạt. Giữ role tùy chỉnh sẵn có khi sửa.

### Resident refinement sau ảnh nghiệm thu — 2026-11-23

- Supersede riêng kích thước New account/role sheet ở lượt đầu: header label New, kích thước theo SLA legacy Requests; giữ action tạo account và accessible label. Không sửa shared header geometry.
- Edit roles: icon18 + text16/22 bold cùng center row; View resident profile text16/22 bold đồng nhất. Không đổi activation/document actions.
- Sheet title xanh20/28 có divider; identity riêng avatar40/name16/email13; guidance dưới Roles, tách khỏi identity bằng section gap16. Role controls dùng kích thước tự nhiên, icon16/text13 và visual-height40 + hitSlop4; không kéo giãn hết hàng.
- Cancel/Save cạnh nhau, min-height44, wrap khi hẹp; không giữ khoảng trống của hai action xếp dọc. FormField contained focus opt-in dùng border2 ổn định, không outline vượt mép scroll, không autoFocus; các consumers khác giữ default. Dùng keyboard-controller scroll host và Next refs hiện có, không thêm avoidance layer.

### Resident density follow-up — 2026-11-23 (supersedes sizes above)

- Theo yêu cầu giảm tiếp: Edit roles/View resident profile cùng14/20 bold, căn giữa giữ nguyên. Không giảm vùng chạm của hai action.
- New account lấy size từ PasswordInput tại manager-settings-details/change-password: text14/20, padding dọc14, label12/16; min-height48 cho input. Giữ focus border2 từ lượt sửa trước nên tổng khung có thêm border, không khẳng định mọi kích thước giống từng pixel. FormField chỉ thêm labelStyle opt-in, default các màn khác giữ nguyên.
- Lựa chọn role là inline checkbox14 + text13, không khung/nền bao ngoài; checked dùng glyph checkbox filled xanh, unchecked square-outline. Control nhìn thấy32dp, hitSlop8 cho vùng chạm48, khoảng cách16 để touch areas không chồng nhau. Giữ wrap, multi-selection và disabled/checked semantics.
- Ticket images preview in-app; PDFs and other supported files open/download through the platform. Deletion requires confirmation and successful mutations refresh ticket queries. Comment attachment selection follows the backend five-file/10-MB/image-or-PDF contract.
- Notification composer shows selected account emails with removal controls. Group audiences show a count and expandable email preview. If part of a send is unconfirmed, retain the draft and select only the unconfirmed recipients for review.

## Feature Explanations And Usage Guidance

- User preference (2026-11-02): use the Notifications information-card design for feature descriptions, purpose and usage guidance from now on. Reuse `src/components/FeatureInfo.tsx`: blue-50 background, rounded-xl, blue icon at the leading edge, optional short bold title and compact blue text with comfortable line spacing. Keep instructions concise and place them near the relevant controls.
- System administration uses this pattern for tab descriptions, editor guidance and protected-role explanations. Notifications uses the same shared component.
- Inbox cá nhân dùng cùng ngôn ngữ với New notifications ở Student Home. Màu ưu tiên nằm ở icon và badge. Màu nền của thẻ thể hiện trạng thái đọc. Nút View incident timeline dùng Ghost xanh và căn phải khi mở thẻ.

## Personal Inbox

- Distinguish In-app from Email in the sender; use login email for the in-app recipient. Default to In-app. Keep advanced SMS/PUSH choices with their specific identifiers.
- Use FeatureInfo guidance for local read-state behavior. Inbox cards expand and mark read when tapped, with All/Unread filters and loaded-message read-all. Retain personal versus administrative history as separate destinations.

## Student Tickets

- Keep the four existing user tabs; access My tickets from Home and Profile through the existing student-request-details Stack. Use StudentRequestHeader, light-blue page background, white rounded cards, semantic status/priority badges and FeatureInfo guidance.
- Invoices and noticeboard use USER-protected student-services Stack lists/details; Profile also links to them. Invoices show outstanding balance, status filters, search and fee details without sample payment QR or a self-confirm-payment action. Noticeboard uses recorded priority colors and remains separate from personal notifications.
- Student profile & preferences uses a keyboard-aware Stack form with academic details, schedule, five labeled 1–5 preference scales and friend wishes. Unspecified is distinct from 3. Noise level 1 means quiet-oriented and 5 means noise-tolerant. Saved traits are server values; saving does not promise a room reservation or reassignment.
- Show ticket metadata and attachments before the public conversation and keyboard-aware message composer. Keep draft text/files on errors and status changes. Closed/rejected tickets explain why sending is unavailable. File deletion requires confirmation and is shown only for the uploader; preview/download remains available for visible files.

- Personal info keyboard follow-up (2026-11-13): supersedes the earlier Android-resize/iOS-padding approach. The modal measures its window bottom against the keyboard screen position and reserves only the actual overlap; its sheet is bounded to the remaining viewport and focused inputs scroll into view. Native device verification is still required.

- App input keyboard audit (2026-11-13): form and search scroll hosts share `KeyboardAwareScrollView`, which reserves measured keyboard overlap and reveals focused inputs. Removed duplicate avoidance and delayed scroll-to-end in migrated forms. See `KEYBOARD_INPUT_AUDIT.md` for coverage and remaining device QA.

- Retired ticket route (2026-11-16): retain only a redirect for old bookmarks; never show synthetic request records. UUID issue/complaint/ticket links use the shared API ticket Stack; transfer links use the live transfer review Stack. Invalid/sample IDs open Requests.

## Phase 3 ticket and receipt forms (2026-11-16)

- Keep existing Stack routes and white cards. Use a shared inline Ticket actions panel inside keyboard-aware detail scrolling, rather than the old immediate status/priority sheet. Show only allowed actions and collect real notes, reasons and optional evidence. Admin assignment/priority/SLA forms stay in the same panel; blank SLA fields preserve existing values.
- Resolved student tickets explain confirmation versus rework, show the server auto-close deadline, and show reopening eligibility/pending review after closure. A separate expandable history section includes recorded events and reopening decisions without exposing raw payloads.
- An uncertain submission is locked for edits and offers Retry previous submission with the original command key/version. Conflict feedback reloads current data and requires deliberate review; it does not silently issue a new command.
- Receipt confirmation stays a keyboard-aware modal sheet using ManagementSheet: Cash/Bank transfer choices, required bank reference, optional cash receipt number and note. Student receipt evidence remains read-only. Do not show placeholder QR or claim the action initiates a transfer.

## Invoice interface refinement (2026-11-16)

- Shared Staff/Admin billing now uses a compact collection overview, search, responsive All/Unpaid/Paid/Overdue tabs with counts, explicit sort choices and dense charge/resident/amount rows. Filtering, counts and badges share normalized due-aware status. Outstanding includes Unpaid plus Overdue; status tabs remain mutually exclusive. Focus refresh and a minute clock prevent stale status counts.
- Invoice detail uses a receipt layout with charge amount, status, resident/room, dates, notes and reference, plus structured recorded payment evidence. Record payment stays in a safe-area footer for collectable invoices; existing confirm-payment form/API and conflict handling are preserved. No negative header overlap or sample QR is used.
- Create form remains inside keyboard-aware scrolling; inline errors/retry and preserved drafts are retained. See INVOICE_UI.md for scope, behavior and visual QA.

## Ticket SLA reporting (2026-11-16)

- Kanban is removed from the frontend at the user's request: no board screen, route, adapter or entry point. Requests remains the operational ticket list.
- SLA report opens from a compact icon + SLA button in Requests/Tickets headers; Staff sees it only in the Tickets group. Analytics keeps its report link.
- The report uses three grouped tabs (SLA, Speed, Quality) and compact selectable metric rows. Default is TICKET_SLA, labelled within SLA breaches. Preserve all ten server metrics and distinguish missing samples (dash) from zero.
- Open filters in the SLA report modal. Collapse methodology and supporting records by default. Load records only on expansion; expand each record for timestamps/exclusions and a separate Open ticket action. Show the selected metric's counts/denominators without raw technical paragraphs in the default view.
- Preserve existing LIVE cohort, UTC date validation, server ratios, account scoping, paging and error/cached-data protections. No mock production data or invented percentages.
## Payment demo scope (2026-11-16, user-confirmed)

- Backend/database remain read-only. User explicitly deferred real payment gateway integration and requested a mock payment screen.
- Student unpaid/overdue invoice detail links to /student-services/invoices/payment/[id]. This USER-protected screen reads only the owned invoice; bank/cash choices and simulation are local UI state. QR is an explicitly labelled icon placeholder, with no bank details/payment URL. Simulation never updates PAID, submits a payment or writes a transaction. Paid invoices cannot be simulated.
- Existing Staff/Admin recording of money already received through confirm-payment remains bookkeeping, separate from the deferred payment gateway. Real backend activation and live/native acceptance were not performed.

## SLA report visual refinement (2026-11-16)

- Preserve the operational blue shell and existing report routes/data flow. Group tabs use icons and an active underline; selectable metric rows are charts, not radio-form rows.
- SLA/rework/reopen bars plot server rates on a fixed 0–100% scale. Positive rates use amber, measured zero uses emerald, missing samples remain a dash with an empty track. Never infer targets, trends or an overall performance score.
- Speed bars compare the three real median durations against their largest non-null median. Label this relative comparison; these bars do not represent SLA compliance. A measured zero and missing measurement remain distinct.
- Closure and backlog bars use actual category counts with labelled color legends, independently of rate/time scales. All ten metrics, denominators, exclusions, paging and expandable methodology/records remain available.
- Keep the filter summary short (All tickets). The Filters button with the applied-filter count sits beside the report scope in the first content row.

## Requests search (2026-11-16)

- Staff/Admin Requests has one search field below Tickets/Transfers tabs, with independent query text preserved for each group and an accessible clear button. Uses the existing white/blue/purple feature styling.
- Ticket matching covers code, ID, title and reporter name. Transfer matching covers full/displayed-prefix ID, reason and available user/room IDs/review note; current transfer API has no separate code/title or resident/room names to search.
- Match all entered whitespace-separated terms, case-insensitively and without Vietnamese accent differences. Blank queries preserve the existing list. Search combines with category/priority/status; status counts reflect the search plus non-status filters so matches in another status remain discoverable.
- The new input is inside the shared keyboard-aware scroll host. Support drag/submit keyboard dismissal and taps on results/clear while typing. Do not introduce backend requests per keystroke or replace real data with samples.

## Thẻ phòng và tác vụ trên Student Room — 2026-12-14

- Chỉ trong thẻ Current Room, icon đô la dùng `#559A37` và giá trị tiền dùng `#087835`. Ô minh họa cửa dùng nền xanh phụ 60 × 60dp, với ảnh cửa 44 × 44dp.
- Create issue ticket và My transfer requests dùng cùng mẫu hàng điều hướng có icon và mũi tên. Ticket dùng màu cam, chuyển phòng dùng màu xanh dương.

## Student Home data and bills (2026-11-17)

- Removed `src/data/student-home.ts` and all weather/sample identity/room/rent dependencies from Home. Home reuses account-scoped user/academic queries and the shared room overview; names fall back only to the signed-in session, with explicit unavailable/missing/loading academic states.
- Replaced weather with Bills & deadlines, reading owned invoices. Show outstanding aggregate and earliest dated unpaid/overdue invoice; paid invoices never become overdue. No monthly rent is inferred from arbitrary invoices, no real payment is initiated, and failed invoice reads cannot render Nothing due.
- Current room shows real room/location and active resident count; missing room, loading and failure are separate. Do not present inferred capacity or a fixed fee as recorded data.
- Ticket summary distinguishes OPEN/IN_PROGRESS, RESOLVED awaiting confirmation, CLOSED, REJECTED and unknown states. Error takes priority over cached data; loading/error never turns into zero or a completed-work claim. Explicit retry and My tickets remain available.
- Home pull-to-refresh retries independent regions, profile/academic refresh on focus, and local time updates greeting/deadline presentation each minute while focused. Quick actions remain three per row normally and become two on small screens with large text; preserve existing routes and hotline/notification behavior.

## Dormly Everyday direction selected (2026-11-18)

- User withdrew the earlier Living/teal Phase 3 and selected Dormly Everyday: preserve blue identity, moderate modernization and equal priority for Student/Staff/Admin. Seeds: primary #2563EB, pressed #1D4ED8, subtle #DBEAFE, canvas #F8FAFC, white surface and ink #0F172A. Use the complete Phase 2 semantic palette as the starting point.
- Current Phase 3 authority is the four documents under docs/ui-ux/: PHASE-3-DESIGN-FOUNDATION.md, PHASE-3-COMPONENT-SPECIFICATIONS.md, PHASE-3-SCREEN-GUIDELINES.md and PHASE-3-IMPLEMENTATION-ROADMAP.md. Detailed specifications await approval; production UI remains unchanged.
- Removed the superseded Phase 3 Living documents, HTML/PNG prototypes and their narrow detector exception. Keep existing navigation, API/DTO/query scopes, permissions, validation/submission/retry semantics, business logic, NativeWind and dependencies. Backend remains read-only.
- User subsequently approved I00–I02 implementation only; see the foundation entry below. I03 and Phase4 are not authorized. No dark-mode support or native verification claim is established by the specs.


## Everyday I00–I02 foundation implemented (2026-11-18)

- One pure CommonJS/JSDoc token module is shared by Tailwind Node and Metro/TypeScript, with semantic aliases to primitives; the existing constants/theme.ts is the public entry point. Legacy Colors/Fonts/Spacing/ThemeColor/BottomTabInset/MaxContentWidth values/contracts remain intact.
- Namespaced dormly-* utilities and RN text roles are opt-in. Explicit px preserves approved numeric dimensions under existing inlineRem14; do not change legacy rem/global defaults or restyle callers automatically. iOS body/button17/25, default16/24. Use RN numeric style fontVariant because the installed compiler rejects native tabular-nums.
- No dark provider/toggle, header/component/screen migration or behavior change. I03 and Phase4 await explicit approval; implementation/validation/usage and remaining risks: docs/ui-ux/PHASE-3-I00-I02-IMPLEMENTATION.md.


## Everyday I03 headers and shell implemented (2026-11-18)

- User subsequently approved I03 only, superseding earlier pending-I03 notes. ManagerHeader/AdminHeader/StudentRequestHeader have additive everyday variants; legacy remains the default so caller offsets and callbacks stay compatible.
- Operational Dashboard is the sole migrated shell: pinned blue header owns top inset/status-icon background; its -mt-8 is removed together with header adoption and content padding16. Bell target48 and accessible unread label retain the existing personal-inbox destination/data. No root Back, route/theme/provider or query behavior change.
- Validation:131 tests pass,45 baseline TS diagnostics (one deprecated Dashboard StatusBar block removed), lint output identical at6 errors/6 warnings; targeted lint clean. No attached ADB device; native typography/scroll/Back/accessibility acceptance pending. I04 and Phase4 remain unstarted and need separate approval. See docs/ui-ux/PHASE-3-I03-IMPLEMENTATION.md.


## Everyday I04 primitive contracts (2026-11-18)

- ActionButton/IconButton share one presentation implementation: primary/secondary/outline/ghost/destructive, caller-supplied busy/disabled, persistent label, focus/press feedback,52/48 minimum targets and radius12. Native style/ref/events remain forwarded; no command/retry/navigation ownership.
- ManagementButton, InfoRow and ActionRow default to legacy; Everyday is opt-in. SectionCard retains legacy shadow/classes; section/grouped/elevated are explicit new variants, ordinary groups have no shadow. No screens adopt these variants in I04.
- DataRow separates navigation Pressable and trailing actions as sibling targets; readonly/metadata/history rows have no implicit interaction. Slots do not own DTOs, permissions, formatting or status mappings. Numeric text uses DormlyTypography.numeric via RN styles.
- SharedPrimitivesShowcase is an isolated fixture with local counter only, no route/API integration. Native I04 rendering, large fonts and screen readers remain unverified; connected-device Dashboard scroll observation is only limited I03 regression evidence. Report: docs/ui-ux/reports/PHASE-3-I04-REPORT.md.


## Everyday I05 field and modal contracts (2026-11-18)

- Reuse I04 buttons and existing theme. FormField keeps persistent label, caller-supplied helper/error/required-or-optional indication, native input ref/props and controlled optional password visibility. No validators, change-driven validation, draft reset or automatic focus/submission. Explicit disabled locks editing; pending alone is visual. Native readOnly/editable keep their meaning.
- ManagementInput/Choice/Sheet/Confirm default to legacy. Everyday Choice keeps the original search state/filter and value callback; focus state lives in a presentation child so legacy hook order stays unchanged. Legacy class precedence is preserved; Everyday class/style target the native input, containerProps target its outer field.
- FormSheet keeps transparent slide Modal, busy Close/Android Back guards and KeyboardAwareScrollView. Only Everyday adds radius24/Close48/heading20, safe-area padding and caller onShow/onDismiss hooks via modalProps. No backdrop/swipe dismissal, extra keyboard avoidance or command ownership. Native focus trapping/return and large-font matrix still need verification.
- FormErrorSummary only displays supplied errors. Auth/password policies, profile measured refs, viewer/upload and feature mutation/sonner behavior remain untouched. Preview is isolated; see docs/ui-ux/reports/PHASE-3-I05-REPORT.md for actual checks and outstanding native I04/I05 work.


## Everyday I06 presentation contracts (2026-11-18)

- SearchField is controlled, forwards native ref/events/selection, never normalizes/debounces/fetches, and only shows Clear when caller supplies onClear. RequestSearchBar preserves scoped labels, onChange('') and default submit Keyboard.dismiss; ManagementSearchBar keeps its filter callback/count and adds no Clear. Legacy remains default.
- GroupTabs owns no selected state and uses tab/tablist semantics; FilterChip is an attribute radio control. Shared item presentation does not merge group/filter behavior. Unknown/null counts are omitted; supplied zero is rendered. Wrapping/optional horizontal scrolling and48 targets are opt-in infrastructure.
- SemanticBadge is display-only and defaults neutral. DomainStatusBadge maps canonical values explicitly per ticket/status, ticket priority, document, invoice, transfer and notification priority. No normalization or query-state inference. Everyday RESOLVED is warning/Awaiting confirmation; CLOSED success; LOW neutral; missing/unknown input neutral/Not recorded, never inferred Missing. Legacy helpers/defaults remain unchanged.
- Generic StatusBadge retains legacy default-success after reviewing Profile callers (all four set type explicitly); Everyday omission is neutral. TicketBadge Everyday requires explicit domain; undefined NotificationPriorityBadge remains null. Operator InvoiceStatusBadge gains opt-in mapping; student invoice/transfer and console inline badges stay legacy. Report/QA: docs/ui-ux/reports/PHASE-3-I06-REPORT.md.


## Dormly Everyday I07 decisions (2026-11-18)

- AsyncState displays an explicit caller-owned kind; it never derives empty/Missing/zero, permissions, freshness or success from absent data. ServiceState/TicketFeedback/InvoiceState require kind when Everyday is selected. Home and Management retain their original boolean precedence; richer refresh states require separate feature integration review.
- OperationFeedback is persistent; no effects, auto-retry, draft reset, modal dismissal or global pending lock. Exact recovery callbacks and action disabled/busy are caller-owned. Reuse I05 field validation/summary and sonner-native; no new validation engine or toast service. Announcements default to none with opt-in polite; native accessibility remains unverified.
- Keep shell/search/filter/drafts outside state blocks. F01 inbox item lifetime, F02 document query precedence and F08 ticket subtree lifetime require separate approved feature work. I07 does not resolve them. I04–I07 fixture native acceptance remains open; I08/Phase4 not started.


## Login measured keyboard reveal (2026-11-19)

WITHDRAWN at user request. Do not adopt the previous opt-in measured-mode fix: it is absent from current source. KeyboardAwareScrollView currently handles keyboard events, overlap padding and scrollResponderScrollNativeHandleToKeyboard with24 clearance. AuthKeyboardLayout adds base padding72; Profile edit modal owns its existing keyboard measurements. No new keyboard library, global keyboard policy or TextInput change is approved by this rollback. Historical QA-LOGIN report is retained as history, not the current implementation.

## Shared keyboard controller (2026-11-19 — current decision)

- Subsequent user approval explicitly permits installing a keyboard library and using Reanimated. Use react-native-keyboard-controller1.22.7 with root KeyboardProvider, insets-mode shared KeyboardAwareScrollView and24 bottomOffset. NativeWind className, caller padding/ref/callbacks, Next/Done and dismiss policies remain compatible.
- Profile edit modal uses the same owner, keeping closed height bound and existing Save/Close/validation. This supersedes the older measured-overlap and iOS-padding/native-resize descriptions above. Do not add another keyboard-height padding/translation or KeyboardAvoidingView on top.
- Let controller's Reanimated worklets synchronize scrolling with native IME frames; keep system keyboard animation. No arbitrary delay, bounce or independent timing curve. Horizontal/web scroll normally. Native evidence/limits: docs/ui-ux/reports/PHASE-3-KEYBOARD-CONTROLLER-REPORT.md.

## Follow-up A1 — NativeWind interaction styles và Invoice details (2026-11-23)

Không truyền Pressable function styles qua NativeWind interop: host inline-only dùng cssInterop={false}; controls có public className resolve pressed/hovered qua events thành style array trước interop, vẫn forward events và style callback của caller. Quick actions giữ grid31%/48%, labels wrap, semantic pressed fill và icon/label cùng trục giữa. Student Invoice details dùng card padding16, amount24 và local label/value rows, giữ notes/reference/evidence/payment guidance/demo. Chỉ thay presentation; header toàn app tiếp tục hoãn. Hai compatibility patches được kiểm tra trên đúng package versions; native acceptance vẫn do người dùng. Report PHASE-4-A1-FIX-REPORT.md.

## Operational Requests Everyday A2 — 2026-11-23

Giữ group→search→category/priority/status→records. GroupTabs/FilterChip dùng blue selection thống nhất; DomainStatusBadge riêng ticket status/priority/transfer; RESOLVED là Awaiting confirmation, CLOSED success. Filter label column72 trên màn thường, chuyển lên trên khi width<360 hoặc fontScale>1.2; horizontal strips giữ đủ options và cue/indicator, không modal/Apply. Một grouped list, domain-specific rows/title16/metadata13–14, không bỏ data hoặc truncate title/reason. Counts chưa load/error không hiện0; counts known vẫn dùng searched datasets trước status. AsyncState giữ combined loading/error và cached records, explicit Retry/Clear dùng caller-owned callbacks. Inline-only row Pressable bypass interop theo A1-FIX; shared controls vẫn concrete styles, patches không đổi. SLA48 opt-in chỉ Requests; header toàn app tiếp tục hoãn. Native acceptance pending.

## Requests rollback sau phản hồi A2 — 2026-11-23 (supersedes A2 layout)

Đã rút layout A2 theo yêu cầu người dùng. Dùng lại group tabs ngang flex1/icon/blue-purple, search và filter strips compact, transfer cards/async/SLA legacy. Không tiếp tục GroupTabs/FilterStrip/Everyday search migration ở Requests. Giữ riêng component TicketRequestRow mới và semantic status/priority trong card bo góc; không sửa file component. Groups giữ label/selected semantics không thay visual. Không tự thêm thiết kế thay thế hoặc triển khai A3; xem PHASE-4-A2-ROLLBACK-REPORT.md.

## Requests tabs đồng bộ Dashboard — 2026-11-23

Supersede riêng blue/purple group colors sau rollback: Tickets orange#F97316, Transfers blue#2563EB theo Dashboard. Dùng selected tint, dark label ink#9A3412/#1D4ED8, bottom accent/focus và semantic selected; tránh white text trên orange. Giữ tabs full-width chia đều/min48, icon28/label14, adapt fontScale>1.3; không tái áp controls/filter layout A2 đã bị rút. Ticket component/compact filters/header không đổi. Report PHASE-4-A2-TABS-REPORT.md.

## Nền icon selected/pressed — 2026-11-23

Icon tile phải khác vùng button đang được chọn/nhấn: selected Tickets orange200#FED7AA trên orange100, Transfers blue200#BFDBFE trên blue100; inactive không đổi. Home5 blue actions chỉ darken icon sang action.secondaryPressed khi pressed; native Pressable render children đồng bộ cùng state container, không thêm measurement/state/effect. Emergency đã khác nền nên giữ nguyên. Glyph/text/layout không đổi.

## Admin Overview Everyday A3 — 2026-11-23

Giữ6 backend metrics; Accounts2 và Operations4 cells trong grouped surfaces, không decorative cards cho từng field. MetricTile.presentation everyday opt-in render full numeric/labels/captions bằng shared roles, không clamp/shrink; legacy variants/defaults giữ nguyên. Width<360 hoặc fontScale>1.3 về1 cột.4 quick actions giữ labels/subtitles/routes, compact icon28 và full target≥48; raw inline Pressable bypass interop, icon pressed blue200 khác container blue100. Thay Backend connected bằng Dashboard data loaded theo successful response; không monitor endpoint/health guarantee. Bell literal3 không thành unread mới; header chỉ target slot48, global concept vẫn hoãn. Không ảnh hưởng Requests/Home refinements.

## Dashboard identity / A3 correction — 2026-11-23

For user-visible Admin Dashboard, target /(admin)/dashboard shared ADMIN/STAFF per actual root redirect. Admin Overview /(admin-console)/dashboard is a separate console and must not be assumed the ADMIN landing. Actual Dashboard now uses grouped Request overview/2 Everyday metrics and9 opt-in Everyday DetailLinkCard rows while retaining original summary/API/cache/bell-inbox. Keep Tickets orange/Transfers blue accents. DormlyHeader offset={0.57} replaces invalid .57 string in two gradients only; no global visual redesign. Verify route/title/source before future migrations.

## Dashboard correction visual withdrawn — 2026-11-23

Latest user decision: trả operational Admin Dashboard về UI trước correction, gồm legacy MetricTile usage/SectionCard/DetailLinkCard/feedback. Hai source files restore exact; không tự thiết kế lại. Giữ offset={0.57} fix trong shared header và toàn bộ Requests/Home color fixes. Console Overview là màn khác, không bị sửa lượt rollback.

## Manage compact blue correction — 2026-11-26

Người dùng từ chối palette violet/teal và các icon thêm vào tab/title của Manage. Giữ tabs Rooms/Residents/Locations gọn, text-only, min48 trong white segmented container, selected blue100/text blue800; section headings plain. Assign resident/Add location dùng blue50. Không tái áp category palette, tab icon cao80 hoặc title icon của lần color identity bị từ chối.

Người dùng yêu cầu Edit/Details của Locations phân biệt rõ thay cho cùng màu xám: Edit blue600/white icon-text, Details blue50/border blue200/blue700 icon-text. Giữ action icons đã có, wrapper căn giữa, min48 và callbacks; không đổi Room/Resident cards, grouped filters hoặc global/shared defaults. Đây là quyết định scope Manage, không mở roadmap; native acceptance của correction chưa thực hiện.

## Tabs và filters Manage / Residents — 2026-11-26

Theo yêu cầu mới, tabs của `/(admin)/management` và `/(admin)/resident` dùng kiểu Requests: các nút chia đều, selected tint/dark text, viền dưới nhấn màu, focus/selected semantics, min48; chỉ có chữ, không thêm icon tabs. Manage giữ xanh; Resident giữ Accounts xanh/Documents tím vốn có. Không sửa Requests hoặc áp lại palette Manage violet/teal đã bị từ chối.

Filters dùng chung panel theo ảnh: mỗi nhóm có icon/label/chevron, chips ngang dưới header, divider giữa nhóm. Mặc định từng nhóm mở; thu gọn độc lập chỉ ẩn controls, không xóa lựa chọn hoặc ngừng lọc. Nhóm đóng hiển thị lựa chọn hiện tại. Manage giữ Clear all chỉ reset building/floor và block reset floor; Resident giữ status/role và review status/document type cùng default hiện có (`PENDING` cho review). Native acceptance chưa thực hiện.

## Collapsible headers và Resident tab icons — 2026-11-26

Yêu cầu mới cho phép sửa toàn bộ consumer của header xanh hiện tại, thay cho việc hoãn header trước đó trong phạm vi này. Khi cuộn main content đủ xa: header thấp hơn, title nhỏ hơn, không subtitle/wave; giữ safe area/Back/rightAction và top tabs cố định. Trở lại đầu bằng thao tác cuộn/pull tiếp theo khôi phục expanded header. Không thêm animation liên tục cho scrolling; Reanimated chỉ chuyển state qua RN khi vượt ngưỡng, mỗi screen có owner riêng.

Sketch xác nhận Manage/Resident compact giữ search bên dưới tabs và filter trigger cạnh search. Filters thu gọn nhưng giữ values/drafts/callbacks; mở lại bằng trigger. Trên màn nhỏ, vùng filters mở có scroll riêng/maxHeight32% viewport để còn chỗ cho records. Các filter vùng khác dùng wrapper collapse với nút mở lại. Grouped filters vẫn mặc định mở lúc vào màn.

Accounts/Documents được thêm icon people/document-text theo yêu cầu mới; chỉ hai tabs này opt-in, Manage vẫn text-only. Bỏ Clear all của filter Rooms; muốn bỏ lựa chọn vẫn có All tại từng nhóm, chọn building vẫn reset floor. Không đổi màu Edit/Details hoặc palette đã chốt, không sửa auth/data/navigation/backend/dependencies. Native acceptance chưa được xác nhận.

## Manual refresh và smooth header transitions — 2026-11-26

Người dùng yêu cầu bỏ pull-to-refresh riêng Requests/Manage/Resident để tránh xung đột khi kéo về đầu và header mở lại. Dùng nút Refresh ở cùng hàng tiêu đề Tickets/Room transfer requests, Rooms/Residents/Locations, Accounts/Documents. Giữ nguyên phạm vi refetch/invalidation trước đó; không bỏ refresh trên toàn app. Button có icon/label, busy/disabled và spinner, touch target48; palette giữ blue, orange Tickets và purple Documents.

Yêu cầu mới thay trạng thái header đổi tức thì bằng Reanimated layout transition200ms ease-in-out, fade title/subtitle/wave150ms; ReduceMotion.System. Header/main scroll frame/pinned tabs/search/filter containers cùng chuyển layout để giảm giật khi đổi chiều cao. Không chạy React state mỗi frame hoặc dùng animation height theo từng pixel. Giữ title/actions/Back/tab/search/filter state và ngưỡng hiện có; native feel/release-device QA chưa thực hiện.

## Sticky Refresh row — 2026-11-26

Requests/Manage/Resident giữ cả row title/count + Refresh khi cuộn. Dùng stickyHeaderIndices native, giữ thứ tự ban đầu; row chỉ bám khi tới đầu main scroller, dưới header/tabs/search đã pinned. Outer View có nền canvas đục, inner row giữ layout để tương thích ScrollViewStickyHeader clone/transfer style.

Requests tính index theo loading/error children; Resident dùng child0 cho cả Accounts/Documents; Manage dùng child2 khi data hợp lệ, không sticky QueryState khi data lỗi/chưa có. Giữ filter/search/counts/refetch/busy, không đưa lại pull refresh. HeaderMotion.tsx không sửa; giữ fade300ms đang có. Native scrolling/overlap acceptance còn chờ.


## 2026-11-26 — Continuous collapsible-header animation (theo task người dùng)

- Thay kiến trúc binary threshold/layout/fade trước đó bằng shared scroll progress trên UI Runtime, không đổi palette, tabs, typography mặc định, actions hoặc business logic. Đây là thay đổi animation, không phải rollout redesign.
- HeaderChrome overlay cạnh viewport cố định; header/tabs/controls đo riêng, leading spacer bằng range chrome. HeaderMotion giữ API wrapper nhưng bỏ layout builders; title/subtitle/wave không remount khi compact.
- Đo endpoints của text, multiline subtitle, action và custom children; Home dùng semantic leadingAction/expandedFooter/subtitleAboveTitle cùng typography hiện có để một title chuyển động liên tục. Opaque children/compactContent legacy vẫn mounted, fade tuần tự không paint đồng thời hai cây; không thể morph text bên trong opaque ReactNode.
- Top tabs và title/count + Refresh native sticky row được giữ. Manage/Resident pinned filter mở thủ công ở compact phủ lên records để không đổi viewport; inline filters có compensation cuối nội dung chống native offset clamp. Không reset lựa chọn/draft.
- Giữ RefreshControl ngoài Requests/Manage/Resident; guard API refresh theo trạng thái bắt đầu gesture. Không thêm snap/timing hoặc dependency. Respect reduced motion; native/device QA do người dùng.
- 252 tests pass; TS46 và lint6 errors/6 warnings baseline không đổi; core8 lint pass. Báo cáo `docs/ui-ux/reports/PHASE-4-HEADER-ANIMATION-REFACTOR-REPORT.md`.


## 2026-11-27 — Cards theo reference và Refresh icon-only

Requests operational dùng layout theo ảnh người dùng: ticket ribbon cong bên trái + ticket-outline, content title/code/category/status/priority và footer reporter/date; transfer dùng swap icon, status gần title, reason, calendar/date footer. Giữ category Tickets cam/Transfers xanh đã chốt, semantic status/priority không đổi; text dài wrap thay vì cắt dữ liệu. Chỉ sửa cards tại Requests, không tự restyle Student tickets hoặc console tickets.

My transfers của Student dùng chung bố cục thẻ chuyển phòng với Requests của Admin. Thẻ Student dùng `DomainStatusBadge` và tiếp tục hiện ghi chú duyệt. `New transfer request` dùng Primary blue cỡ Primary/Form. `Check the completed work` ở Student Home dùng Soft Saturated xanh dương cỡ Standard.

ListRefreshButton hiện dùng icon-only24 trong target56×min48, nền trắng/border nhạt/shadow nhẹ/radius16 theo ảnh; accent blue mặc định, orange tại Tickets, purple tại Resident Documents. Giữ accessibilityLabel Refresh list, hint, busy spinner/disabled, callbacks và sticky title/count row. Không đổi collapse animation hoặc pull-refresh ownership.


## 2026-11-27 — Transfer Review theo ảnh người dùng

Chỉ màn live `/manager-details/transfer/[id]`: giữ header xanh/wave với Back và title, bỏ subtitle theo reference. Ba card trắng radius24/elevation nhẹ: resident identity + semantic transfer status và facts có icon; reason với chat icon; Decision với checkbox heading, danh sách phòng radio + bed icon, note multiline và actions xanh/đỏ nhạt. Reuse SectionCard/ActionButton/FormField/DomainStatusBadge; helper presentation riêng trong manager-requests, không sửa shared defaults.

Bỏ nút refresh cuối màn; giữ pull-refresh/error retry, selection rỗng ban đầu, occupancy/eligibility, validation/confirm/mutations. Màn hẹp/font lớn chuyển facts/actions sang dọc; không cắt tên/email/phòng/reason. Native visual acceptance chưa thực hiện; không mở scope Student/Manage/Requests cards.


## 2026-11-27 — Ưu tiên độ gọn; Transfer Review compact correction

Người dùng xác nhận bố cục Transfer Review đúng nhưng kích thước quá lớn so với app. Ưu tiên mật độ gọn theo màn hiện hành, không mặc định chọn cỡ chữ/icon/padding lớn chỉ vì dùng design skill. Phân biệt kích thước hiển thị với touch target; giữ text scaling, vùng chạm và full content thay vì phóng to mọi thành phần hoặc cắt chữ.

Correction riêng Transfer Review: name/heading16, supporting13–14 và action14 semibold; avatar40/icon24, section tile32/icon20, fact tile28/icon18; card padding12/gap12/radius16, note min72, room/button target min48. Actions ngang từ360dp khi fontScale≤1.3, còn lại xếp dọc. Giữ nguyên reference layout, palette, labels, callbacks, keyboard/refresh và validation. Không giảm global theme hoặc tự áp sửa lên các screen khác.


Trong Transfer Review, Resident reason và Decision dùng chung `ReviewHeading` để đồng bộ ô icon, màu và cỡ tiêu đề. Giá trị From room, Current room, Requested, Destination và tên các phòng đích dùng semibold (600).

## 2026-11-27 — Viền focus của Transfer Review note

Review note dùng opt-in `FormField.focusAppearance="border"`: một border đổi màu xanh khi focus, trở về neutral khi blur, không thêm outline bên ngoài gây hai viền. Giữ kích thước compact và shared defaults; không áp thay đổi toàn app.


## 2026-11-27 — Ticket Detail information/actions theo ảnh

Scope manager `/admin-details/ticket/[id]`: summary white/blue tint, ticket code/title/status phía trên; facts2×2 có đường phân cách, label13/value14, title16, icon tile40/glyph24, padding12/radius16. Values wrap đầy đủ thay cho clamp2 dòng. Giữ actual metadata và date/legacy fallback.

Ticket actions dùng heading/icon32/cycle context, nút icon20/text14/min48 với blue tint; Reject red tint. Hai cột co giãn/wrap text, Adjust SLA deadlines full row. Chỉ TicketWorkEditor bật presentation manager; Student giữ default legacy. Không đổi available-actions order/permission, command/confirmation/forms hoặc các sections khác. Không phóng to typography/padding theo tỷ lệ ảnh.


## 2026-11-27 — Native border correction của Ticket Detail

TicketSummary và TicketWorkflowPanel manager wrapper dùng explicit borderWidth1/borderColor DormlyColors.status.info (#EFF6FF), thay border/border-blue-50 utilities vì screenshot native hiện viền đen. Giữ shadow, radius/density và mọi UI khác; không sửa normal-input/global theme hoặc legacy Student branch. Chưa xác minh nguyên nhân class resolution/cache bằng native runtime; không coi đây là yêu cầu đổi màu viền toàn app.


## 2026-11-27 — Manager ticket action forms chuyển sang modal

Chỉ manager Ticket Detail dùng FormSheet modal cho action forms. Header icon32/title16, nội dung13–14, buttons min48, fixed footer có safe-area và keyboard-aware content; không thêm sheet gesture/dependency. Cancel/close native bị khóa khi đang gửi, kết quả không rõ vẫn cho dismiss nhưng giữ original command/retry ngoài panel. Không đổi Student legacy UI.

Assign dùng eligible active ADMIN/STAFF hiện có, loại reporter, group Manager (ADMIN)/Staff, search tên/email, collapse groups giữ selections. Avatar32 lấy từ field avatar có thật, fallback initials khi thiếu/lỗi ảnh; không dùng ảnh giả. Clear assignments cho phép chọn0 như API replacement semantics.

Priority LOW/MEDIUM/HIGH/URGENT dùng rows tinted green/blue/amber/red, icon và radio cùng description. START play/blue, REJECT close/red. Reason labels theo contract: START optional, ASSIGN không bắt nhập note ở manager picker; provided note vẫn10–4000; Priority/Reject/SLA bắt buộc. Không chép “optional” từ ảnh vào field API vẫn yêu cầu. Modal errors hiển thị inline, counter4000; normal focus dùng border mode tránh double outline.


## 2026-11-27 — SLA modal và Refresh gọn hơn

Manager SLA modal tách2 deadline cards có icon/title14, current value13, Date/Time fields14/min48, padding12/radius12. Hiển thị thời hạn cũ để tham khảo, không tự fill draft; empty cả date/time giữ deadline, partial input giữ text và nhắc nhập đủ hai phần. Dùng local time, backend command/required reason giữ nguyên. Footer Save deadlines; không thêm date-picker dependency hoặc thay Student legacy.

Supersede kích thước ListRefreshButton56×48/icon24: surface36×36/radius12/icon18/shadow nhẹ trong vùng chạm48×48 nền transparent. Giữ màu theo category và states/actions; không giảm vùng bấm theo nền hiển thị, không ảnh hưởng header/sticky row/pull-refresh.


## 2026-11-28 — Compact readable detail sections

Manager Ticket Detail Attachments/Comments và Ticket history dùng cùng header gọn: tile28/icon18, title14/count, chevron16, min touch48, white/radius16/explicit light border. Mặc định thu gọn theo ảnh. Attachments/Comments giữ children mounted để không mất draft/upload/preview state; đóng dismiss keyboard và ẩn accessibility descendants. History giữ control state/focus-lazy queries/pagination cũ; Student không áp compact tự động.

Description chuyển trước Ticket actions; Description và manager Transfer Review Resident reason có title/icon nhỏ, nội dung full selectable trong vùng nền neutral riêng. Không clamp text hoặc phóng to type/padding theo reference.

Manager comments: initials28, tên14, time/visibility13, full body bubble, controlled composer min72, file removal, clear internal/student-visible switch/hint và Send min48. Giữ default internal, trims/guards/upload limits/refresh; pending disable edits để không gõ draft mới rồi bị reset bởi submission đang chạy. Shared TicketFiles CRUD/Student conversation không sửa.


## 2026-11-28 — Ticket Detail: history, files và visibility switch

Chỉ manager `/admin-details/ticket/[id]`: Description dùng lại icon xanh trong tile xanh; comment body là text thường. Các detail sections dùng cùng shadow explicit `0px 2px 8px rgba(15, 23, 42, 0.06)` như Summary/Actions. History compact hiển thị timeline event/actor/time/status/note và reopening review metadata. Switch visibility dùng controlled native `Switch`, giữ default internal và payload hiện có.

`TicketFiles` thêm opt-in `presentation="compact"` cho manager attachments/comment files: row icon/name/type/size và controls; fullscreen image viewer có retry/download/close; PDF/tệp khác dùng document information và native open/download qua luồng authenticated hiện tại. Không embed PDF renderer. Default legacy giữ nguyên cho Student. URL guard, quyền xóa, evidence protection và queries không đổi. Native visual QA chưa chạy. Xem `docs/ui-ux/reports/PHASE-4-TICKET-FILE-POLISH-REPORT.md`.


## 2026-12-03 — Report Summary charts

Chỉ `/manager-dashboard-details/report-summary` (Dashboard → Report summary) dùng ReportSummaryContent: Room occupancy với bar occupied/capacity và full-room count; Ticket status với horizontal bars/count/share; Monthly ticket activity với grouped created/resolved columns chung zero baseline, direct counts và expandable monthly values; Occupancy by building so sánh tỷ lệ occupied/capacity kèm số thật. Header xanh/thu gọn và pull refresh giữ nguyên. Typography13–16, occupancy20, padding12/radius16; dùng existing theme/NativeWind, không thêm chart library.

Monthly ưu tiên operations nonempty rồi overview; không tự tạo tháng/giá trị thiếu. Missing/invalid count hiện `—`, zero có thật giữ0; tổng resolved theo tháng không suy ra resolution rate cùng cohort. Zero capacity hiện `—`; chart geometry clamp nhưng số overcapacity không che. Status lạ giữ riêng. SLA link giữ route hiện có; room/operations modes của shared screen giữ legacy. Chưa có native visual acceptance.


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


## 2026-12-03 — Room Detail Current residents

Tại `/manager-details/room/[code]`, Current residents dùng card trắng có bóng nhẹ, cụm Assigned time và Assigned by trên nền xanh nhạt, badge CURRENT cạnh danh tính và hàng Move out resident có icon. Dữ liệu ngày kết thúc, ghi chú, hợp đồng và liên kết hiện có vẫn được hiển thị khi thích hợp. Cụm phân phòng xếp dọc ở màn hẹp hoặc chữ lớn. RoomSummary dùng icon định vị cạnh đường dẫn, thêm icon cạnh Gender policy và Location type. Room actions dùng weight600. Báo cáo `docs/ui-ux/reports/PHASE-4-ROOM-CURRENT-RESIDENT-CARD-REPORT.md`.


## 2026-12-03 — Đường phân cách trong Room Detail

Current residents và Assignment history cùng dùng card nền trắng với đường kẻ nhạt giữa Assigned time và Assigned by khi có cả hai dữ liệu. Dùng Open room dạng chữ ở hàng thao tác thay icon giường. RoomSummary bỏ viền xanh trên, căn tên theo icon giường. Gender policy và Location type dùng hai cụm có đường phân cách và giá trị thẳng dưới nhãn. Hai cụm xếp dọc khi màn hẹp hoặc cỡ chữ lớn. Chi tiết trong `docs/ui-ux/reports/PHASE-4-ROOM-DETAIL-REFINEMENT-REPORT.md`.


## Room Detail — Bỏ Open room

Bỏ nút Open room ở Current residents và Assignment history vì người dùng đang xem chính phòng đó. Hàng thao tác chỉ hiện trên card Room Detail khi có hợp đồng hoặc có thể chuyển cư dân ra. Xem `docs/ui-ux/reports/PHASE-4-ROOM-REMOVE-OPEN-ROOM-REPORT.md`.


## 2026-12-03 — Modal Edit room và Assign resident

Room actions tại `/manager-details/room/[code]` mở bottom sheet dùng FormSheet với icon tiêu đề, vùng cuộn và Cancel cùng nút chính cố định. Edit room hiển thị vị trí và loại phòng chỉ đọc, nhóm Room details và Room policies. Assign resident chia bước chọn cư dân, phòng, thời gian và thông tin bổ sung. Chế độ thủ công vẫn chọn sẵn phòng đang xem. Giữ cách chọn tự động và có nhắc khi cư dân đang ở phòng khác. Chỉ bật giao diện này từ Room Detail khi node là phòng. Báo cáo `docs/ui-ux/reports/PHASE-4-ROOM-EDITOR-MODALS-REPORT.md`.


## 2026-12-03 — Lựa chọn ngang trong Edit room

Riêng Edit room từ Room Detail dùng lưới 2 cột cho Gender policy và tối đa 3 lựa chọn Status trên một hàng. Các ô dùng chữ 13sp, nền chọn xanh, vùng chạm tối thiểu 48dp và tự xuống hàng theo chiều rộng hoặc cỡ chữ thiết bị. Báo cáo `docs/ui-ux/reports/PHASE-4-ROOM-POLICY-LAYOUT-REPORT.md`.


## 2026-12-03 — Phòng đích cố định khi phân phòng từ Room Detail

Assign resident tại `/manager-details/room/[code]` hiển thị đường dẫn phòng đích chỉ đọc và gửi ID của chính phòng trong route context bằng chế độ thủ công. Modal bỏ chọn phòng và tự động. Nếu phòng không nhận phân công, hiện lý do và khóa nút. Quyết định này thay hành vi chọn sẵn phòng nhưng vẫn cho đổi chế độ trong batch modal trước. Luồng phân phòng tổng quát và Resident Detail vẫn có lựa chọn phương thức. Báo cáo `docs/ui-ux/reports/PHASE-4-ROOM-FIXED-ASSIGNMENT-REPORT.md`.


## 2026-12-03 — Độ đậm và padding của Room policies

Gender policy và Status ở Edit room dùng chữ 13sp, weight500 chưa chọn và600 đã chọn như Send notification. Giảm padding dọc từ 8 xuống 6dp, giữ padding ngang 8dp và vùng chạm tối thiểu 48dp. Các mã ACTIVE, ENABLE và DISABLED giữ theo hệ thống hiện tại. Báo cáo `docs/ui-ux/reports/PHASE-4-ROOM-POLICY-DENSITY-REPORT.md`.


## 2026-12-03 — Đồng bộ Room Detail và Resident Detail

Edit room dùng nền xanh lá cho ACTIVE, xanh dương cho ENABLE, đỏ nhạt cho DISABLED, giữ nguyên mã. Footer FormSheet trong nhóm editor có hai nút cùng chiều rộng. Resident Detail dùng summary trắng bỏ viền xanh đậm, icon vị trí, thông tin liên hệ với vạch phân cách và card lịch sử cùng kiểu Room Detail. Edit resident contact và Assign / change room dùng bottom sheet theo thang chữ Room Detail. Từ Resident Detail, cư dân là dữ liệu cố định, còn phương thức và phòng đích có thể chọn. Từ Room Detail, phòng đích cố định. Báo cáo `docs/ui-ux/reports/PHASE-4-RESIDENT-ROOM-STYLE-REPORT.md`.


## 2026-12-03 — Academic profile, Living preferences và lịch sử cư dân

Resident Detail tại `/manager-details/student/[id]` nhóm Academic profile thành các cặp hai cột có đường kẻ, chia giờ ngủ và giờ thức, giữ mô tả bạn cùng phòng đầy đủ và hiển thị đặc điểm dạng nhãn. Các cặp xếp dọc trên màn hẹp hoặc chữ lớn. Room assignment history chỉ hiển thị thông tin, bỏ liên kết phòng/hồ sơ và nút trong card. Thao tác phân phòng trên summary dùng hai dòng Assign và Change room. Báo cáo `docs/ui-ux/reports/PHASE-4-RESIDENT-PROFILE-HISTORY-REPORT.md`.


## 2026-12-03 — Modal Manage, Floor Detail và Building Detail

Manage dùng bottom sheet theo Room Detail cho Assign resident, Add location và Edit location. Hàng Cancel và nút chính có cùng chiều rộng và cố định. Add location cho chọn loại và vị trí cha, còn Edit location hiển thị thông tin đó ở đầu dưới dạng chỉ đọc. Assign resident từ Manage giữ chọn cư dân, chọn phòng hoặc tự động. Building/Floor Detail đi qua route hiện có `/manager-details/room/[code]`, dùng summary trắng có đường dẫn, loại, giới tính và badge trạng thái, mô tả riêng cùng danh sách tầng hoặc phòng trực thuộc. Child rows giữ route theo ID và delete giữ guard hiện có. Báo cáo `docs/ui-ux/reports/PHASE-4-MANAGE-LOCATION-REDESIGN-REPORT.md`.


## 2026-12-03 — Nút View history trong Room Detail

Trong Room Detail, nút View history / Current only nằm cùng hàng với tiêu đề danh sách. Nút giữ chiều rộng theo nhãn và hai từ không bị tách dòng. Tiêu đề lấy chiều rộng còn lại và có thể xuống dòng khi thực sự thiếu chỗ. Xem `docs/ui-ux/reports/PHASE-4-ROOM-HISTORY-LABEL-REPORT.md`.

## 2026-12-07 — Điều khiển compact trên danh sách Incidents

Các nút và ô nhập của danh sách Admin/Staff dùng chữ 13/18, padding dọc 6dp và chiều cao vùng tương tác tối thiểu 48dp. `ManagementChoice` chỉ dùng kích thước compact khi màn truyền prop `compact`.

## 2026-12-07 — Chip lọc nhanh Incidents trước đợt đồng bộ

Trước khi áp dụng chuẩn toàn app, chip Status, Type và Update time trên danh sách Incidents dùng chữ 12/16sp, mặt chip tối thiểu 30dp và vùng bấm tối thiểu 48dp. Ba nhóm cùng bo góc 14dp theo chip Type. Màu nền, màu chữ và viền cùng tông, đậm hơn nhẹ biểu thị lựa chọn hiện tại. Các nút và ô nhập tiếp tục theo chuẩn chung.

## 2026-12-07 — Tiêu đề bộ lọc và viền nút thao tác

Dùng tiêu đề nhóm lọc của Resident làm chuẩn cho các panel tương tự Manage. Cỡ chữ 13/18sp, weight 700, icon và chevron theo component hiện hành. Nút thao tác mới hoặc được thiết kế lại có viền 1dp. Chọn viền trung tính cho nút phụ, viền cùng tông cho nút chính và thao tác cần cảnh báo. Giữ vùng chạm tối thiểu 48dp và phản hồi focus, pressed, disabled, loading.

## Chuẩn header toàn ứng dụng — 2026-12-09

Dùng nền gradient xanh, sóng ở chế độ đầy đủ và thu subtitle cùng sóng theo cuộn. Tiêu đề mặc định 22/28 với cả hai chế độ. Nút Back có mặt tròn 40 dp với chevron ở chế độ đầy đủ, 32 dp với mũi tên trái khi thu gọn, icon 18 dp và vùng chạm 48 × 48 dp. Chỉ hiển thị Back trên màn có điều hướng quay lại. Tái sử dụng các action, avatar và cấu hình typography riêng đã có. Action có thể xuống hàng ở chiều rộng dưới 360 dp hoặc font scale trên 1.3 để nhường chỗ cho tiêu đề.

Áp dụng kiểu này cho các màn đã có header điều hướng. Login, Register và Forgot password giữ bố cục riêng với logo, tiêu đề và mô tả trong nội dung.

### Collapsed Header Gradient Shadow

`HeaderChrome` đặt bóng 8dp ngay dưới toàn bộ cụm sticky, gồm cả tab và bộ lọc đang hiển thị. `LinearGradient` từ `expo-linear-gradient` chạy dọc với màu slate #64748B, độ mờ 0.6 / 0.25 / 0 tại 0% / 40% / 100%. Bóng phủ ngang mép trái đến mép phải, không bo góc. Viền cạnh dưới 0.5dp dùng `rgba(25,75,140,0.1)`.

Bóng và viền dùng chung tiến trình Reanimated. Chúng ẩn từ 0% đến 50% và tăng độ mờ tuyến tính đến 100%. Khung bóng đặt tuyệt đối, không chiếm chiều cao bố cục hoặc nhận thao tác chạm. Thiết kế này thay quy chuẩn bóng trước của header thu gọn.

## Cỡ chữ Admin Dashboard — 2026-12-09

Trên `/(admin)/dashboard` của Staff và Admin, dùng 16/22sp cho giá trị chỉ số và tên hàng, 14/20sp cho tiêu đề nhóm, 13/18sp cho nhãn/chữ giao diện và 12/16sp cho mô tả, chú thích và số đếm thông báo. Thẻ chỉ số xếp dọc dưới 360dp hoặc khi `fontScale > 1.3` để nhãn có chỗ xuống dòng. Dùng kiểu header điều hướng mặc định và bố cục Dashboard hiện có.

## Monthly ticket activity — 2026-12-09

Ticket Statistics và Report Summary dùng bộ lọc 3, 6, 12 tháng, mặc định 3 tháng và gồm tháng hiện tại. Thẻ Total created dùng nền xanh dương nhạt với dấu vuông, thẻ Total resolved dùng nền xanh lá nhạt với dấu tròn viền. Màu cột tương ứng là `#5A8CD1` (xanh dương dịu) và `#48978F` (xanh teal dịu). Các chip dùng `FilterChip` và hai thẻ xếp dọc khi màn hẹp hoặc chữ lớn. Sau biểu đồ, Ticket resolution rate hiện tỷ lệ tổng của kỳ. Bảng Monthly resolution rates bên dưới có bốn cột Month, Created, Resolved và Rate (%), tiêu đề và dữ liệu dùng cùng độ rộng cho từng cột theo vùng hiển thị của bảng. Số căn phải theo cùng mép cột và các hàng có đường phân cách. Bảng có thể cuộn ngang khi tăng cỡ chữ.

## Modal bộ lọc SLA report — 2026-12-09

Nút lọc cạnh dòng tóm tắt ở đầu nội dung mở `FormSheet` với ba nhóm Date range, Ticket details, Area and assignee. Dùng chip cho các lựa chọn cố định, ô ngày viền một lớp, lựa chọn khu vực/người phụ trách theo kiểu gọn và footer cố định với Reset filters và Apply filters. Cuộn trong modal độc lập với header của báo cáo.

## Chuẩn chữ và nút Settings — 2026-12-09

Tab Settings của Staff/Admin dùng tên hồ sơ 16/22sp, tiêu đề nhóm 14/20sp, nhãn trường, giá trị và nút 13/18sp, mô tả và vai trò 12/16sp. Edit/Cancel trong tiêu đề My Profile dùng Compact, riêng Edit có icon `pen` 12dp của FontAwesome5. Log out dùng kích thước Primary/Form, nền đỏ nhạt #FFF5F5, viền đỏ nhạt và chữ/icon đỏ đậm. Các nhóm và hàng điều hướng dùng nền icon tròn 40 × 40dp với icon 18dp.

## Tìm kiếm Residents, Manage và Requests — 2026-12-09

Ba màn dùng `OperationalSearchField` với viền slate-200 và thông số ô tìm kiếm toàn ứng dụng ghi bên dưới. Hai tab Requests đứng riêng ngay phía trên ô tìm kiếm.

## Cụm tab và tìm kiếm Requests, Manage

Requests và Manage dùng cùng `ManagementListTabs` và khoảng cách 8dp giữa tab và ô tìm kiếm trong header. Bộ lọc nằm trong vùng nội dung cuộn để chiều cao cụm phía trên độc lập với số nhóm lọc.

## System Settings và Change password

Các mục System Settings có đường phân cách ngang giữa các hàng, đệm dọc mỗi hàng 12dp và khoảng cách icon–chữ 12dp. Hai màn Change password của Staff/Admin và Student dùng lại bố cục ô mật khẩu trước khi chuẩn hóa theo yêu cầu của người dùng.

## Thử kiểu ô hồ sơ Settings

Riêng My Profile của Staff/Admin dùng thông số chữ 14/20sp, weight 400 và đệm dọc 14dp của Change password. Giữ nhãn, nền và bo góc của Settings. Viền mặc định 1dp slate-200 theo ô tìm kiếm, focus giữ một lớp viền. Thông số thử này thuộc đợt trước khi chuẩn hóa toàn ứng dụng.

Riêng My Profile dùng `TextInput` trực tiếp. Chiều cao theo chữ và đệm, không có kích thước tối thiểu đặt riêng. Thay đổi chỉ áp dụng ở Settings.

Ở chuẩn cuối, My Profile và Change password lấy kích thước từ `DormlyInput`. My Profile giữ bố cục nhãn, viền, màu nền và trạng thái chỉnh sửa riêng.

## Chuẩn ô nhập và tìm kiếm toàn ứng dụng

`DormlyInput` là nguồn thông số dùng chung cho `FormField`, `SearchField`, `OperationalSearchField` và các lớp NativeWind `dormly-input-frame` / `dormly-input-text`. Chuẩn áp dụng cho Student, Staff/Admin và các màn xác thực. Ô nhiều dòng giữ khả năng tăng chiều cao và các mức tối thiểu lớn hơn theo ngữ cảnh. Component giữ label, trạng thái và hành vi hiện tại. Ô tìm kiếm dùng icon kính lúp. Ô nhập thường hỗ trợ icon khi phù hợp. Font là font hệ thống, cho phép phóng chữ theo thiết bị. Giá trị 14/20sp là cỡ chữ và chiều cao dòng mặc định, không phải tên font. Mức 50dp áp dụng cho khung một dòng ở kích thước tối thiểu. Viền mặc định của ô nhập và ô tìm kiếm là 1dp slate-200 (#E2E8F0). Nhãn, nền và khoảng cách ngoài có thể khác theo vai trò của trường. Giữ màu viền focus và lỗi theo trạng thái.

Ngày 2026-12-10, D03 cập nhật semantic token `DormlyColors.border.control` thành `#8C96A2` để đạt 3:1 trên `surface.default` trắng. Giá trị dùng tại các điều khiển đã tham chiếu token đó. Viền mặc định slate-200 của ô nhập và tìm kiếm vẫn theo chuẩn trên.

Ngày 2026-12-11, dùng My Profile trong Settings của Admin làm mẫu riêng cho icon trong ô nhập và ô tìm kiếm. Icon dùng 18dp. `dormly-input-icon-row` dùng đệm ngang và khoảng cách tương đương `px-3` và `gap-2` của mẫu trên từng nền tảng. Kích thước nút bấm ngoài ô và vùng chạm của các điều khiển như hiện/ẩn mật khẩu giữ theo component.

Ngày 2026-12-11, kích thước Primary/Form tách khỏi màu theo vai trò. Room actions dùng kích thước Form và giữ màu theo chức năng. Trong Incidents, Clear filters và All areas dùng nền trung tính. Area/Contact nhấn bằng xanh nhạt khi được chọn. Show metric records và Edit contact dùng xanh nhạt. Giữ xanh đậm cho CTA mở Ticket SLA report. User Management và Residents yêu cầu xác nhận trước khi kích hoạt hoặc vô hiệu hóa tài khoản.

Building Detail và Floor Detail dùng cùng kích thước Primary/Form với Room Detail. `Edit location` dùng nền xanh nhạt. `Delete location` và `Delete room` dùng cùng kiểu nền đỏ nhạt với chữ và icon đỏ khi có thể xóa, nền trung tính khi bị khóa. Hai nút vị trí cùng hàng khi đủ chỗ và xếp dọc dưới 360dp hoặc khi `fontScale > 1.3`.

## System Administration và Activity Log — 2026-12-10

System Administration dùng Compact outline cho Edit ở cả Role và Permission. Edit trên thẻ Role nằm ngang tên và số quyền. Permission giữ nhóm Edit/Delete. Activity Log dùng sheet chọn mã cao 82% vùng modal, tối đa 10 sự kiện mỗi trang và thanh Previous/Next cố định dưới danh sách. Đổi hoặc đặt lại bộ lọc về trang đầu.

## Đường dẫn theme Dormly Everyday sau S02

Nguồn token dùng chung cho Tailwind và React Native nằm tại `src/theme/dormly-tokens.js`. Entry TypeScript là `src/theme/theme.ts`. Cấu hình NativeWind đã bao phủ `src/features`. Giá trị token, utility hiện hành và stylesheet entry `src/global.css` tiếp tục theo thiết kế đã duyệt.
