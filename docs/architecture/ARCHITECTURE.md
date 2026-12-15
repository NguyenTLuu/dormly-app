# Kiến trúc mục tiêu Dormly Mobile

Kiến trúc theo feature được triển khai qua Phase 8. Phase 9 dọn import, xác nhận quyền sở hữu và giữ các route tương thích. Tra cứu [cấu trúc hiện hành](PROJECT_STRUCTURE.md) để xác định module sở hữu.

## Hướng phụ thuộc

- `app` lắp route, stack, tabs, redirects, guard và params. Route gọi screen qua import tường minh. Các entry có cấu hình khác nhau được giữ wrapper mỏng.
- `navigation` hỗ trợ các URL tương thích. Ba khu chính và quyền frontend được mô tả trong [bản đồ route](ROUTE_MAP.md).
- `features` sở hữu UI nghiệp vụ, hooks, DTO/type, API, query key và helper. Screen phối hợp các component và command trong phạm vi feature. Dashboard, Requests và Reports có thể đọc dữ liệu công khai của nhiều feature qua API, keys hoặc selectors đã định nghĩa. Feature nguồn không import màn hình tổng hợp.
- `components` giữ primitive, form, layout/header, feedback và data display tổng quát. Import trực tiếp các wrapper Header để giữ hành vi theo khu vực, kể cả back qua Expo Router. `DetailFacts` và `SectionTitle` ở `components/data-display`. Dữ liệu và trạng thái nghiệp vụ nằm trong feature.
- `services/api` giữ Axios client public/protected, transport auth và envelope dùng chung. `services/storage` giữ storage dùng xuyên app. `providers` nối hạ tầng với vòng đời app. Storage chỉ dùng cho notifications có thể ở notifications.
- `permissions` dùng cho tên role, route-area predicate và feature-level predicates cần dùng lại. Quyết định theo instance như ticket action payload, assignment, ownership và state giữ tại feature. Backend là nguồn quyết định cho phép request.
- `theme/dormly-tokens.js` là nguồn cho React Native qua `theme.ts` và cho NativeWind qua `tailwind.config.js`. `background.screen` là màu nền `#F4FAFD` hiện có, còn `background.canvas` là `#F8FAFC`. Khi áp dụng token, đối chiếu giá trị, vai trò, override theo màn và kết quả compile Android/iOS/web.
- `theme/button-colors.ts` sở hữu recipe của nút thường và xuất qua `theme.ts`. `components/ui/ActionButton.tsx` gắn trạng thái, foreground và surface. Feature chọn recipe và giữ workflow tại module sở hữu. [Button Color System](../ui-ux/button-color-system/BUTTON_COLOR_SYSTEM.md)
- Ưu tiên alias `@/` gắn với tệp sở hữu. Khai báo hook/DTO/keys khi đã có trách nhiệm rõ hoặc có consumer, hạn chế barrel gom export xuyên feature.

## Quy ước

Screen dùng `PascalCaseScreen.tsx`, component dùng PascalCase, hook dùng `useThing.ts`. Data dùng `thing.api.ts`, `thing.types.ts`, `thing.keys.ts`, `thing.utils.ts` theo nhu cầu. Chọn tên Student/Operator/Admin cho khác biệt về nghiệp vụ, back stack hoặc scope. Giữ định danh backend `USER`, `STAFF`, `ADMIN`.

Migrate import, mocks, fixture paths và kiểu cùng lô. Giữ query key, URL, body và UI nguyên trạng trong batch dời tệp. Thay query key và route ở phase riêng, dựa trên kiểm thử ngữ cảnh full workflow. [Data management](DATA_MANAGEMENT.md) · [Access control](ACCESS_CONTROL.md)
