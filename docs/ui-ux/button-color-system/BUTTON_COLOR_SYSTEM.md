# Button Color System · Chuẩn hiện hành

`src/theme/button-colors.ts` định nghĩa 25 recipe và `resolveButtonColors(colorStyle, colorFamily, state?)`, được xuất qua `src/theme/theme.ts`. `ActionButton`, `IconButton` và `LabeledButton` dùng các recipe này. `size` thuộc `DormlyButton`. Family `blue` cho tác vụ thông thường, `green` cho quyết định tích cực, `red` cho thao tác phá hủy hoặc đảo ngược, `slate` cho thao tác trung tính và `amber` cho tác vụ cần chú ý hoặc xem lại.

| `colorStyle` | `colorFamily` | Nền mặc định | Chữ và icon | Viền mặc định | Nền khi nhấn | Viền khi nhấn |
| --- | --- | --- | --- | --- | --- | --- |
| `primary` | `blue` | #2563EB | #FFFFFF | #2563EB | #1D4ED8 | #1D4ED8 |
| `primary` | `green` | #15803D | #FFFFFF | #15803D | #166534 | #166534 |
| `primary` | `red` | #B91C1C | #FFFFFF | #B91C1C | #991B1B | #991B1B |
| `primary` | `slate` | #475569 | #FFFFFF | #475569 | #334155 | #334155 |
| `primary` | `amber` | #B45309 | #FFFFFF | #B45309 | #92400E | #92400E |
| `primary` | `orange` | #C2410C | #FFFFFF | #C2410C | #9A3412 | #9A3412 |
| `saturated` | `blue` | #DBEAFE | #1E40AF | #93C5FD | #BFDBFE | #60A5FA |
| `saturated` | `green` | #DCFCE7 | #166534 | #86EFAC | #BBF7D0 | #4ADE80 |
| `saturated` | `red` | #FEE2E2 | #991B1B | #FCA5A5 | #FECACA | #F87171 |
| `saturated` | `slate` | #F1F5F9 | #334155 | #CBD5E1 | #E2E8F0 | #94A3B8 |
| `saturated` | `amber` | #FEF3C7 | #92400E | #FCD34D | #FDE68A | #F59E0B |
| `saturated` | `orange` | #FFEDD5 | #9A3412 | #FDBA74 | #FED7AA | #FB923C |
| `outline` | `blue` | #FFFFFF | #1D4ED8 | #93C5FD | #EFF6FF | #60A5FA |
| `outline` | `green` | #FFFFFF | #15803D | #86EFAC | #F0FDF4 | #4ADE80 |
| `outline` | `red` | #FFFFFF | #B91C1C | #FCA5A5 | #FEF2F2 | #F87171 |
| `outline` | `slate` | #FFFFFF | #475569 | #B8C5D5 | #F8FAFC | #94A3B8 |
| `outline` | `amber` | #FFFFFF | #92400E | #FCD34D | #FFFBEB | #F59E0B |
| `outline` | `orange` | #FFFFFF | #C2410C | #FDBA74 | #FFF7ED | #FB923C |
| `borderless` | `blue` | #E8F0FE | #1D4ED8 | transparent | #DBEAFE | transparent |
| `borderless` | `green` | #E6F4EA | #166534 | transparent | #DCFCE7 | transparent |
| `borderless` | `red` | #FCE8E8 | #B91C1C | transparent | #FEE2E2 | transparent |
| `borderless` | `slate` | #EEF2F6 | #475569 | transparent | #E2E8F0 | transparent |
| `borderless` | `amber` | #FFF4D6 | #92400E | transparent | #FEF3C7 | transparent |
| `borderless` | `orange` | #FFF7ED | #9A3412 | transparent | #FFEDD5 | transparent |
| `ghost` | `blue` | transparent | #1D4ED8 | transparent | transparent | transparent |
| `ghost` | `green` | transparent | #15803D | transparent | transparent | transparent |
| `ghost` | `red` | transparent | #B91C1C | transparent | transparent | transparent |
| `ghost` | `slate` | transparent | #475569 | transparent | transparent | transparent |
| `ghost` | `amber` | transparent | #92400E | transparent | transparent | transparent |
| `ghost` | `orange` | transparent | #C2410C | transparent | transparent | transparent |

Primary, Soft Saturated và White Outline dùng viền 1dp. Soft Borderless và Ghost giữ 0dp trong mọi state. Chữ/icon khi nhấn giữ cùng màu mặc định. Resolver trả `unavailable` khi `disabled` hoặc `busy`. Trạng thái khóa ưu tiên hơn pressed, sau đó mới tới default. Recipe có bề mặt dùng disabled `#E2E8F0` / `#475569` và `#B8C5D5` nếu có viền. Ghost luôn trong suốt, content opacity 1 mặc định, 0.6 khi nhấn, 0.4 khi `disabled`. Ghost chỉ `busy` dùng màu semantic cho spinner. Hover, ripple và shadow bề mặt không áp dụng trong nhánh recipe. Focus ring độc lập với viền của recipe. Khi hiện spinner, phần nội dung được giữ trong layout để giữ kích thước.

## Dùng component từ B03

- Truyền cả `colorStyle` và `colorFamily`. Cặp này loại trừ `variant` và cờ `borderless` ở mức kiểu TypeScript. Khi JavaScript truyền cả hai API, recipe được ưu tiên. Các variant legacy và `TouchableOpacity` legacy vẫn giữ cách render hiện tại.
- Dùng `style` cho bố cục và `textStyle` cho typography. `className` ở nhánh recipe nhận lớp bố cục cơ bản như flex, margin, padding, gap và width. Recipe kiểm soát nền, màu chữ, icon, viền, opacity và phản hồi nhấn. Cách bố cục tùy chỉnh phức tạp có thể truyền bằng `style`.
- Với `LabeledButton` recipe, dùng hàm `children` nhận `label(props)` và `icon(render)`. Hai helper áp màu và opacity đúng cho phần nhìn thấy, giữ vùng chạm của nút. Dùng `accessibilityLabel` cho nội dung tùy biến cần nhãn rõ ràng.

Primary nhấn mạnh CTA chính, Soft Saturated dùng cho các quyết định nghiệp vụ, White Outline dùng cho nút phụ cần ranh giới, Soft Borderless dành cho tiện ích phụ và Ghost cho hành động chữ nhẹ. Kích thước lấy từ `DormlyButton`.

Giữ `variant` legacy ở các adapter và điều khiển chuyên biệt đang dùng ngoại lệ. Các thay đổi tương phản của recipe đã duyệt cần được xem xét riêng.
