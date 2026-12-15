# Quy tắc UI hiện hành — Sửa theo từng screen

Quyết định của người dùng ngày 23/11/2026. Tài liệu này thay thế quyền chỉ dẫn triển khai của tất cả UI/UX plans, roadmap, phase/batch proposals, screen redesign specifications và header concepts trước đó.

## 1. Hủy hiệu lực các kế hoạch trước

- Không tiếp tục Phase3/Phase4/Phase5, A/B/C batches hoặc header rollout dựa trên kế hoạch cũ. Các bước “next batch”, pending tasks và đề xuất migration trong báo cáo lịch sử không còn là việc được phép tự triển khai.
- Bốn Phase3 specifications và header plans/prototypes chỉ là tư liệu lịch sử/tham khảo; không còn là đặc tả bắt buộc cho screen sắp sửa. Không tự áp layout, density, typography scale hay component variant của những plan này.
- Giữ code hiện tại, các rollback đã làm, bug fixes, tính năng và báo cáo lịch sử. Hủy plan không đồng nghĩa rollback toàn bộ source hoặc xóa component/token đang sử dụng.

## 2. Cách thực hiện yêu cầu mới

Chỉ sửa screen/phần UI người dùng yêu cầu và shared components thật sự cần thiết cho yêu cầu đó. Không tự chọn screen tiếp theo hoặc mở rộng thành một đợt redesign toàn app. Trước edit, xác minh title, route và navigation entry thực tế; không suy màn từ chữ “Admin” hoặc tài liệu cũ.

Dùng giao diện hiện tại và các lựa chọn người dùng đã đồng ý làm cơ sở, kết hợp reference mới người dùng cung cấp. Chỉnh tăng dần theo phản hồi; không coi một thiết kế từng được implement là đã được người dùng chấp thuận.

## 3. Trách nhiệm đồng bộ giữa screens

Mỗi screen được sửa phải ăn khớp với các screen liên quan về:

- Màu nhận diện và màu theo chức năng; giữ cùng nghĩa cho cùng màu. Ví dụ hiện hành: Tickets cam, Transfers xanh ở Dashboard/Requests. Selected/pressed icon cần khác nền container, inactive giữ theo quyết định đã chốt.
- Icon family, outline/filled convention, kích thước và căn giữa với text; tránh chọn icon khác cho cùng tác vụ mà không có lý do.
- Typography, spacing, radius, border/shadow, độ gọn và thứ bậc nội dung.
- Hình thức button/tab/card/row/form/filter và feedback pressed/selected/disabled/loading/error/empty, nhưng không gộp các business contracts khác nhau.
- Accessibility, font scaling, safe areas và keyboard behavior phù hợp React Native/Expo.

Tái sử dụng tokens/components hiện có khi phù hợp; chúng là công cụ đồng bộ, không phải lý do ép screen về một layout cũ đã bị từ chối. Nếu cần thay shared component, kiểm tra consumers và giữ compatibility để tránh tự restyle các màn ngoài yêu cầu. Ghi nhận lựa chọn mới được người dùng chấp thuận vào UI_DECISIONS.md để các screen sau theo cùng ngôn ngữ.

**Chuẩn cỡ chữ và kích thước:** khi thiết kế mới hoặc chỉnh UI theo yêu cầu, lấy Resident Detail và Room Detail làm mẫu. Đối chiếu bảng chữ, khoảng cách, bo góc, icon và vùng chạm trong [UI_DECISIONS.md](../UI_DECISIONS.md#chuẩn-cỡ-chữ-và-kích-thước-ui--2026-12-07). Giữ font hệ thống, khả năng phóng chữ và các ngoại lệ đã duyệt cho từng màn.

**Chuẩn nút và ô nhập:** dùng các màn Incidents làm mẫu về mật độ, typography và vùng chạm. Áp dụng [quy chuẩn nút và ô nhập](../UI_DECISIONS.md#chuẩn-nút-và-ô-nhập) khi thiết kế nút, field, ô tìm kiếm và lựa chọn.

**Chuẩn chip lọc:** dùng [quy chuẩn chip lọc ngang](../UI_DECISIONS.md#chuẩn-chip-lọc-ngang) khi thiết kế dải lọc tương tự Incidents.

## 4. Giữ chức năng và kiểm tra

Giữ API/business/auth/authorization/navigation/data contracts, current route groups và backend read-only. Không nâng cấp dependency hoặc đổi data ownership chỉ để làm UI. Giữ NativeWind compatibility fixes và SVG numeric-offset fix trừ khi yêu cầu mới thực sự liên quan.

Các quy tắc validation/reporting trong AGENTS.md vẫn áp dụng cho việc triển khai. Mã phase/batch trên báo cáo cũ không tạo quyền tiếp tục roadmap đã hủy. Native UI verification tiếp tục do người dùng, trừ khi họ yêu cầu thay đổi chính sách này.

## 5. Trạng thái của lần cập nhật này

Chỉ cập nhật tài liệu/quy tắc làm việc, không sửa source/tests/dependencies/config hoặc giao diện hiện tại. Đã kiểm tra hash các file bảo vệ và links nội bộ; không chạy TypeScript/lint/test suite vì không có thay đổi code. Báo cáo lịch sử không bị xóa hoặc viết lại thành kết quả khác.
