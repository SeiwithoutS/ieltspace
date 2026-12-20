# IELTSpace – Sơ đồ lần 3

Mở tệp draw.io để chỉnh bố cục, ký hiệu UML và đường nối. Dùng các khối Mermaid bên dưới hoặc tệp .mmd trong gói ZIP để chỉnh luồng. Mermaid dùng sequenceDiagram cho sơ đồ tuần tự và flowchart cho các sơ đồ khác. Khi nhập lại bằng Mermaid, vị trí, hình tác nhân và ký hiệu nút kết thúc có thể khác với bản draw.io.

## Phạm vi

Hình 1.1 và 3.1 mô tả cấu trúc nội dung và kiến trúc. Hình 3.2 là sơ đồ tổng quan. Tám trang tiếp theo tách theo tác nhân. Các cặp Hình 3.3 đến 3.72 mô tả 35 ca sử dụng. Mỗi cặp tập trung vào kịch bản chính và các nhánh ảnh hưởng đến quyền, dữ liệu hoặc kết quả. Ngoại lệ chi tiết nằm trong bảng đặc tả.

UC08 dùng tên “Luyện tập theo phần thi” theo góp ý tại bảng đặc tả. Trong UC23, UC24 là bước kiểm tra bắt buộc. UC34 chỉ yêu cầu xác nhận riêng cho nhánh Giáo viên.

## 1.1 · Cấu trúc đề và cách đánh giá

```mermaid
flowchart TD
  n0["Bộ đề<br/>Nhóm đề theo nguồn hoặc chủ đề"]
  n1["Đề thi<br/>Một đề cụ thể trong bộ"]
  n0 --> n1
  n2["Kỹ năng<br/>Phiên bản Nghe, Đọc, Viết hoặc Nói"]
  n1 --> n2
  n3["Phần thi<br/>Section, Passage, Task hoặc Part"]
  n2 --> n3
  n4["Nhóm câu hỏi<br/>Các câu cùng dạng và chỉ dẫn"]
  n3 --> |Nghe và Đọc| n4
  n5["Câu hỏi<br/>Nội dung và số ô trả lời"]
  n4 --> n5
  n5 --> answer["Đáp án<br/>Đối chiếu tự động và trả lời giải"]
  n2 -->|Viết và Nói| rub["Bộ tiêu chí chấm<br/>Đánh giá bài viết hoặc bài nói"]
  classDef blue fill:#F2F7FE,stroke:#8BB7E8,color:#174E86
  class n0,n1,n2,n3,n4,n5,answer blue
  style rub fill:#FFF5EE,stroke:#D99170,color:#96401F
```

## 3.1 · Kiến trúc ba tầng

```mermaid
flowchart TB
  subgraph F["Frontend"]
    direction LR
    F0["Người học<br/>Làm bài, từ vựng, tiến độ"]
    F1["Giáo viên<br/>Chấm Writing và Speaking"]
    F2["Quản lý<br/>Nội dung, tài khoản, thống kê"]
  end
  subgraph B["Backend"]
    direction LR
    auth["Middleware · Kiểm tra phiên và phân quyền"]
    B0["Người dùng<br/>Xác thực và hồ sơ"]
    B1["Đề thi<br/>Bộ đề và phiên bản"]
    B2["Làm bài<br/>Lưu bài, chấm Nghe và Đọc"]
    B3["Chấm bài<br/>Giáo viên và AI"]
    B4["Từ vựng<br/>Ghi chú và flashcard"]
    B5["Bài mẫu<br/>Thư viện Viết và Nói"]
    B6["Thống kê<br/>Lịch sử và mục tiêu"]
    B7["Quản trị<br/>Nhập liệu và hỗ trợ"]
    bg["Tác vụ nền · Phân công, AI và thông báo"]
  end
  subgraph D["Dữ liệu và dịch vụ"]
    direction LR
    D0["PostgreSQL<br/>Dữ liệu quan hệ"]
    D1["Supabase Auth<br/>Danh tính và phiên truy cập"]
    D2["Kho tệp<br/>Supabase Storage và R2"]
  end
  F <-->|HTTPS · REST API · JSON| B
  B <-->|Truy vấn và dịch vụ| D
  style B fill:#F4F8FF,stroke:#5899DA
```

## 3.2 · 35 ca sử dụng

```mermaid
flowchart LR
  guest["Khách"]
  learner["Người học"]
  teacher["Giáo viên"]
  manager["Quản lý"]
  user["Người dùng (trừu tượng)"]
  subgraph IELTSpace
    UC04(["UC04   Đăng ký tài khoản"])
    UC03(["UC03   Xem trang giới thiệu"])
    UC05(["UC05   Xem bài mẫu"])
    UC27(["UC27   Xem thư viện đề"])
    UC28(["UC28   Tra cứu thư viện từ vựng"])
    UC07(["UC07   Làm bài kiểm tra"])
    UC08(["UC08   Luyện tập theo phần thi"])
    UC09(["UC09   Xem kết quả và lời giải"])
    UC10(["UC10   Hoàn thành và lưu bài Viết/Nói"])
    UC34(["UC34   Gửi yêu cầu chấm Viết/Nói"])
    UC33(["UC33   Tải bài Viết/Nói"])
    UC11(["UC11   Xem nhận xét của giáo viên"])
    UC12(["UC12   Ôn từ vựng bằng flashcard"])
    UC29(["UC29   Quản lý từ yêu thích"])
    UC30(["UC30   Quản lý ghi chú"])
    UC13(["UC13   Xem lịch sử và thống kê"])
    UC31(["UC31   Thiết lập mục tiêu học tập"])
    UC32(["UC32   Xem thông điệp động lực"])
    UC01(["UC01   Đăng nhập"])
    UC26(["UC26   Khôi phục mật khẩu"])
    UC02(["UC02   Đăng xuất"])
    UC06(["UC06   Quản lý thông tin cá nhân"])
    UC14(["UC14   Tùy chỉnh giao diện"])
    UC35(["UC35   Xem và quản lý thông báo"])
    UC15(["UC15   Xem hàng đợi chấm bài"])
    UC16(["UC16   Chấm bài Viết/Nói"])
    UC17(["UC17   Xem lịch sử bài đã chấm"])
    UC18(["UC18   Theo dõi hoạt động chấm bài"])
    UC19(["UC19   Quản lý người dùng"])
    UC20(["UC20   Quản lý bộ đề và đề thi"])
    UC21(["UC21   Quản lý bài mẫu"])
    UC22(["UC22   Quản lý từ vựng"])
    UC23(["UC23   Nhập dữ liệu hàng loạt"])
    UC24(["UC24   Kiểm tra tính hợp lệ của dữ liệu"])
    UC25(["UC25   Xem thống kê hệ thống"])
    UC23 -.->|«include»| UC24
  end
  guest --- UC04
  guest --- UC03
  learner --- UC03
  guest --- UC05
  learner --- UC05
  guest --- UC27
  learner --- UC27
  guest --- UC28
  learner --- UC28
  learner --- UC07
  learner --- UC08
  learner --- UC09
  learner --- UC10
  learner --- UC34
  learner --- UC33
  learner --- UC11
  learner --- UC12
  learner --- UC29
  learner --- UC30
  learner --- UC13
  learner --- UC31
  learner --- UC32
  user --- UC01
  user --- UC26
  user --- UC02
  user --- UC06
  user --- UC14
  user --- UC35
  teacher --- UC15
  teacher --- UC16
  teacher --- UC17
  manager --- UC18
  manager --- UC19
  manager --- UC20
  manager --- UC21
  manager --- UC22
  manager --- UC23
  manager --- UC25
  learner -->|Kế thừa| user
  teacher -->|Kế thừa| user
  manager -->|Kế thừa| user
```

## UC · Khách 1

```mermaid
flowchart LR
  actor["Khách"]
  subgraph IELTSpace
    UC03(["UC03   Xem trang giới thiệu"])
    UC04(["UC04   Đăng ký tài khoản"])
    UC05(["UC05   Xem bài mẫu"])
    UC27(["UC27   Xem thư viện đề"])
    UC28(["UC28   Tra cứu thư viện từ vựng"])
  end
  actor --- UC03
  actor --- UC04
  actor --- UC05
  actor --- UC27
  actor --- UC28
```

## UC · Chủ tài khoản 1

```mermaid
flowchart LR
  actor["Chủ tài khoản"]
  subgraph IELTSpace
    UC26(["UC26   Khôi phục mật khẩu"])
  end
  actor --- UC26
```

## UC · Người học 1

```mermaid
flowchart LR
  actor["Người học"]
  subgraph IELTSpace
    UC01(["UC01   Đăng nhập"])
    UC02(["UC02   Đăng xuất"])
    UC05(["UC05   Xem bài mẫu"])
    UC06(["UC06   Quản lý thông tin cá nhân"])
    UC07(["UC07   Làm bài kiểm tra"])
    UC08(["UC08   Luyện tập theo phần thi"])
    UC09(["UC09   Xem kết quả và lời giải"])
    UC10(["UC10   Hoàn thành và lưu bài Writing/Speaking"])
  end
  actor --- UC01
  actor --- UC02
  actor --- UC05
  actor --- UC06
  actor --- UC07
  actor --- UC08
  actor --- UC09
  actor --- UC10
```

## UC · Người học 2

```mermaid
flowchart LR
  actor["Người học"]
  subgraph IELTSpace
    UC11(["UC11   Xem nhận xét của Giáo viên"])
    UC12(["UC12   Ôn tập từ vựng bằng flashcard"])
    UC13(["UC13   Xem lịch sử và thống kê"])
    UC14(["UC14   Tùy chỉnh giao diện"])
    UC27(["UC27   Xem thư viện đề"])
    UC28(["UC28   Tra cứu thư viện từ vựng"])
    UC29(["UC29   Quản lý từ yêu thích"])
    UC30(["UC30   Quản lý ghi chú"])
  end
  actor --- UC11
  actor --- UC12
  actor --- UC13
  actor --- UC14
  actor --- UC27
  actor --- UC28
  actor --- UC29
  actor --- UC30
```

## UC · Người học 3

```mermaid
flowchart LR
  actor["Người học"]
  subgraph IELTSpace
    UC31(["UC31   Thiết lập mục tiêu học tập"])
    UC32(["UC32   Xem thông điệp động lực"])
    UC33(["UC33   Tải bài làm Writing/Speaking"])
    UC34(["UC34   Gửi yêu cầu hỗ trợ chấm Writing/Speaking"])
    UC35(["UC35   Xem và quản lý thông báo"])
  end
  actor --- UC31
  actor --- UC32
  actor --- UC33
  actor --- UC34
  actor --- UC35
```

## UC · Giáo viên 1

```mermaid
flowchart LR
  actor["Giáo viên"]
  subgraph IELTSpace
    UC01(["UC01   Đăng nhập"])
    UC02(["UC02   Đăng xuất"])
    UC06(["UC06   Quản lý thông tin cá nhân"])
    UC14(["UC14   Tùy chỉnh giao diện"])
    UC15(["UC15   Xem hàng đợi bài chờ chấm"])
    UC16(["UC16   Chấm bài Writing/Speaking"])
    UC17(["UC17   Xem lịch sử bài đã chấm"])
    UC35(["UC35   Xem và quản lý thông báo"])
  end
  actor --- UC01
  actor --- UC02
  actor --- UC06
  actor --- UC14
  actor --- UC15
  actor --- UC16
  actor --- UC17
  actor --- UC35
```

## UC · Quản lý 1

```mermaid
flowchart LR
  actor["Quản lý"]
  subgraph IELTSpace
    UC01(["UC01   Đăng nhập"])
    UC02(["UC02   Đăng xuất"])
    UC06(["UC06   Quản lý thông tin cá nhân"])
    UC14(["UC14   Tùy chỉnh giao diện"])
    UC18(["UC18   Theo dõi hoạt động hỗ trợ chấm bài"])
    UC19(["UC19   Quản lý người dùng"])
    UC20(["UC20   Quản lý Bộ đề và Đề thi"])
    UC21(["UC21   Quản lý bài mẫu"])
  end
  actor --- UC01
  actor --- UC02
  actor --- UC06
  actor --- UC14
  actor --- UC18
  actor --- UC19
  actor --- UC20
  actor --- UC21
```

## UC · Quản lý 2

```mermaid
flowchart LR
  actor["Quản lý"]
  subgraph IELTSpace
    UC22(["UC22   Quản lý từ vựng"])
    UC23(["UC23   Nhập dữ liệu hàng loạt"])
    UC25(["UC25   Xem thống kê hệ thống"])
    UC35(["UC35   Xem và quản lý thông báo"])
    UC23 -.->|«include»| UC24(["UC24 Kiểm tra dữ liệu"])
  end
  actor --- UC22
  actor --- UC23
  actor --- UC25
  actor --- UC35
```

## Hình 3.3 – UC01 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Nhập email và mật khẩu") --> B("Xác thực qua Supabase Auth")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Kết quả đăng nhập?"}
  Q -->|"Đã xác thực"| L0("Tra hồ sơ theo định danh") --> L1("Cấp phiên nếu hồ sơ hoạt động")
  Q -->|"Thất bại"| R0("Từ chối cấp phiên") --> R1("Báo lỗi hoặc mời xác minh email")
  L1 --> F((( )))
  R1 --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.4 – UC01 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người dùng
  participant P1 as Giao diện
  participant P2 as API xác thực
  participant P3 as Auth và hồ sơ
    P0->>P1: Nhập email và mật khẩu
    P1->>P2: Đăng nhập bằng mật khẩu
    P2->>P3: Xác thực qua Supabase Auth
    P3-->>P2: Danh tính hoặc lỗi
  alt Xác thực thành công
    P2->>P3: Tra hồ sơ theo danh tính
    P3-->>P2: Vai trò và trạng thái
  alt Hồ sơ hoạt động
    P2-->>P1: Cấp phiên và vai trò
    P1-->>P0: Mở khu vực theo vai trò
  else Hồ sơ thiếu hoặc bị khóa
    P2-->>P1: Từ chối cấp phiên
    P1-->>P0: Báo không thể truy cập
  end
  else Chưa xác minh hoặc sai thông tin
    P2-->>P1: Trả lý do từ chối
    P1-->>P0: Mời xác minh hoặc nhập lại
  end
```

## Hình 3.5 – UC02 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Chọn đăng xuất") --> B("Kiểm tra nội dung chưa gửi")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Rời phiên?"}
  Q -->|"Tiếp tục"| L0("Dọn dữ liệu bài làm trên máy") --> L1("Yêu cầu thu hồi phiên hiện tại") --> L2("Thành công thì về trang đăng nhập")
  Q -->|"Hủy"| R0("Giữ phiên và nội dung đang nhập")
  L2 --> F((( )))
  R0 --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.6 – UC02 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người dùng
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as Supabase Auth
    P0->>P1: Chọn đăng xuất
  opt Có nội dung chưa gửi
    P1-->>P0: Hỏi xác nhận rời phiên
    P0->>P1: Chọn tiếp tục hoặc hủy
  end
  alt Tiếp tục đăng xuất
    P1->>P2: Dọn bài cục bộ rồi yêu cầu đăng xuất
    P2->>P3: Thu hồi phiên hiện tại
    P3-->>P2: Trạng thái thu hồi
  alt Đã kết thúc phiên
    P2-->>P1: Xóa cookie phiên
    P1-->>P0: Xóa phiên và về đăng nhập
  else Chưa thu hồi được
    P2-->>P1: Báo lỗi thu hồi
    P1-->>P0: Đề nghị thử lại
  end
  else Hủy thao tác
    P1-->>P0: Giữ phiên và nội dung nhập
  end
```

## Hình 3.7 – UC03 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở trang giới thiệu") --> B("Tải thông tin công khai và gợi ý")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Có nội dung gợi ý?"}
  Q -->|"Có"| L0("Hiển thị đề và bài mẫu đã đăng")
  Q -->|"Không"| R0("Giữ phần giới thiệu và các liên kết")
  L0 --> M{" "}
  R0 --> M
  M --> T("Cho phép mở thư viện hoặc đăng nhập") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.8 – UC03 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Khách
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở trang giới thiệu
    P1->>P2: Tải các gợi ý công khai
    P2->>P3: Lọc đề và bài mẫu đã đăng
    P3-->>P2: Dữ liệu công khai
    P2-->>P1: Danh sách gợi ý
  alt Có dữ liệu
    P1-->>P0: Hiện giới thiệu, đề và bài mẫu
  else Chưa có gợi ý
    P1-->>P0: Hiện giới thiệu và liên kết
  end
```

## Hình 3.9 – UC04 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Nhập họ tên, email và mật khẩu") --> B("Đối chiếu mật khẩu xác nhận và kiểm tra dữ liệu")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Đầu vào hợp lệ?"}
  Q -->|"Có"| L0("Gửi yêu cầu đăng ký Người học") --> L1("Nếu được tiếp nhận, nhắc kiểm tra email")
  Q -->|"Không"| R0("Chỉ rõ trường cần sửa")
  L1 --> F((( )))
  R0 --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.10 – UC04 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Khách
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as Supabase Auth
    P0->>P1: Nhập họ tên, email, mật khẩu
    P1->>P2: Gửi dữ liệu đã xác nhận
  alt Dữ liệu hợp lệ
    P2->>P3: Đăng ký vai trò Người học
    P3-->>P2: Trạng thái tiếp nhận
  alt Được tiếp nhận
    P2-->>P1: Trả hướng dẫn chung
    P1-->>P0: Nhắc kiểm tra email nếu đủ điều kiện
  else Dịch vụ từ chối
    P2-->>P1: Báo đăng ký chưa thành công
    P1-->>P0: Mời kiểm tra hoặc thử lại
  end
  else Dữ liệu sai
    P2-->>P1: Trả lỗi kiểm tra
    P1-->>P0: Đánh dấu trường cần sửa
  end
```

## Hình 3.11 – UC05 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Chọn Writing hoặc Speaking") --> B("Tìm theo từ khóa và loại bài")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Có bài phù hợp?"}
  Q -->|"Có"| L0("Mở phiên bản công khai") --> L1("Đọc nội dung và nghe mẫu nếu có")
  Q -->|"Không"| R0("Báo không có kết quả và gợi ý đổi bộ lọc")
  L1 --> F((( )))
  R0 --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.12 – UC05 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người xem
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn kỹ năng, loại bài và từ khóa
    P1->>P2: Tìm bài mẫu
    P2->>P3: Lọc phiên bản công khai
    P3-->>P2: Danh sách phù hợp
    P2-->>P1: Trả danh sách
  alt Có bài phù hợp
    P1-->>P0: Hiện danh sách
    P0->>P1: Chọn bài mẫu
    P1->>P2: Mở bài theo mã
    P2->>P3: Đọc bản công bố và tệp
    P3-->>P2: Nội dung được phép xem
    P2-->>P1: Trả bài mẫu
    P1-->>P0: Hiện bài và trình phát nếu có
  else Không có bài
    P1-->>P0: Gợi ý đổi bộ lọc
  end
```

## Hình 3.13 – UC06 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở hồ sơ của tài khoản đang đăng nhập") --> B("Chọn thông tin cần thay đổi")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Thao tác nào?"}
  Q -->|"Cập nhật hồ sơ"| L0("Kiểm tra tên hoặc tệp ảnh") --> L1("Lưu thay đổi hợp lệ và làm mới hồ sơ")
  Q -->|"Đổi mật khẩu"| R0("Xác minh mật khẩu và TOTP nếu đã bật") --> R1("Đổi thành công thì đăng nhập lại")
  L1 --> F((( )))
  R1 --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.14 – UC06 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người dùng
  participant P1 as Hồ sơ
  participant P2 as API tài khoản
  participant P3 as Dịch vụ dữ liệu
    P0->>P1: Mở thông tin cá nhân
  alt Đổi tên hoặc ảnh
    P1->>P2: Gửi dữ liệu hồ sơ
    P2->>P3: Kiểm tra chủ hồ sơ và lưu nếu hợp lệ
    P3-->>P2: Trạng thái cập nhật
    P2-->>P1: Trả hồ sơ hoặc lỗi
    P1-->>P0: Hiện dữ liệu đã lưu
  else Đổi mật khẩu
    P0->>P1: Nhập mật khẩu cũ và mới
  opt Đã bật Google Authenticator
    P0->>P1: Nhập mã sáu chữ số
  end
    P1->>P2: Yêu cầu đổi mật khẩu
    P2->>P3: Xác minh và đổi khi hợp lệ
    P3-->>P2: Kết quả đổi mật khẩu
    P2-->>P1: Trả trạng thái
    P1-->>P0: Mời đăng nhập lại hoặc báo lỗi
  end
```

## Hình 3.15 – UC07 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Chọn một kỹ năng và chế độ làm bài") --> B("Mở lượt riêng và làm bài tới khi nộp hoặc hết giờ")
  style I fill:#17354F,stroke:#17354F
  B --> check{"Lượt hợp lệ?"}
  check -->|"Không"| reject("Từ chối nộp và nêu lý do") --> stop((( )))
  check -->|"Có"| Q{"Kỹ năng nào?"}
  Q -->|"Nghe hoặc Đọc"| L0("Nộp chủ động hoặc tự chốt khi hết giờ") --> L1("Chấm tự động và lưu kết quả")
  Q -->|"Viết hoặc Nói"| R0("Khi hết giờ, chọn Lưu hoặc Không lưu") --> R1("Nếu lưu, đồng bộ và chốt theo UC10")
  L1 --> M{" "}
  R1 --> M
  M --> T("Hiển thị kết quả hoặc trạng thái lưu") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.16 – UC07 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn một kỹ năng và chế độ
    P1->>P2: Mở lượt theo phạm vi
    P2->>P3: Gắn lượt với phiên bản đề
    P3-->>P2: Mã lượt và thời hạn nếu có
    P2-->>P1: Trả đề đã ẩn đáp án
    P1-->>P0: Hiện nội dung làm bài
    P0->>P1: Làm bài và xác nhận nộp
    P1->>P2: Gửi mã lượt và dữ liệu bài
    P2->>P3: Tra chủ bài, trạng thái và hạn
    P3-->>P2: Thông tin lượt làm
  alt Nghe hoặc Đọc hợp lệ
    P2->>P3: Lưu kết quả chấm tự động
    P3-->>P2: Số câu đúng và band nếu có
    P2-->>P1: Trả kết quả
  else Viết hoặc Nói hợp lệ
    P2->>P3: Chốt lượt theo UC10
    P3-->>P2: Hạn nội dung
    P2-->>P1: Xác nhận lưu
  else Lượt không hợp lệ
    P2-->>P1: Từ chối và nêu lý do
  end
    P1-->>P0: Hiển thị kết quả xử lý
```

## Hình 3.17 – UC08 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Lọc theo kỹ năng, chủ đề hoặc dạng bài") --> B("Tìm Section, Passage, Task hoặc Part phù hợp")
  style I fill:#17354F,stroke:#17354F
  B --> check{"Có phần phù hợp?"}
  check -->|"Không"| reject("Gợi ý đổi bộ lọc") --> stop((( )))
  check -->|"Có"| pick("Chọn phần và mở lượt luyện riêng")
  pick --> Q{"Phạm vi đã chọn?"}
  Q -->|"Nghe hoặc Đọc"| L0("Làm bài theo Section hoặc Passage") --> L1("Xem số câu đúng và lời giải, không tính band")
  Q -->|"Viết hoặc Nói"| R0("Làm bài theo Task hoặc Part") --> R1("Lưu theo UC10, gửi chấm riêng nếu cần")
  L1 --> M{" "}
  R1 --> M
  M --> T("Hiển thị kết quả trong lịch sử luyện tập") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.18 – UC08 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Lọc theo kỹ năng và dạng bài
    P1->>P2: Tra các phần công khai
    P2->>P3: Tìm Section, Passage, Task hoặc Part
    P3-->>P2: Các phần phù hợp
    P2-->>P1: Danh sách phần thi
  alt Có phần phù hợp
    P1-->>P0: Hiển thị danh sách
    P0->>P1: Chọn phần luyện
    P1->>P2: Tạo lượt theo phạm vi
    P2->>P3: Lưu chế độ Luyện tập và phần đã chọn
    P3-->>P2: Mã lượt và dữ liệu đề
    P2-->>P1: Trả đề luyện
    P1-->>P0: Hiển thị phần đã chọn
    P0->>P1: Làm và nộp bài
    P1->>P2: Gửi bài theo mã lượt
  alt Nghe hoặc Đọc
    P2->>P3: Lưu số câu đúng và tỷ lệ
    P3-->>P2: Kết quả không quy đổi band
    P2-->>P1: Trả kết quả và lời giải
  else Viết hoặc Nói
    P2->>P3: Hoàn thành theo UC10
    P3-->>P2: Hạn nội dung
    P2-->>P1: Trả trạng thái lưu
  end
    P1-->>P0: Hiện kết quả theo phần
  else Không có phần phù hợp
    P1-->>P0: Mời đổi bộ lọc
  end
```

## Hình 3.19 – UC09 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở kết quả Nghe hoặc Đọc") --> B("Kiểm tra chủ bài và trạng thái nộp")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Được phép xem?"}
  Q -->|"Có"| L0("Đọc kết quả đã lưu và lời giải") --> L1("Hiện band nếu đủ điều kiện")
  Q -->|"Không"| R0("Từ chối truy cập và giữ kín đáp án")
  L1 --> F((( )))
  R0 --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.20 – UC09 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở kết quả Nghe hoặc Đọc
    P1->>P2: Tải kết quả theo mã lượt
    P2->>P3: Tra chủ bài và trạng thái
    P3-->>P2: Thông tin lượt
  alt Chủ bài đã nộp
    P2->>P3: Đọc kết quả và đáp án đúng phiên bản
    P3-->>P2: Điểm và lời giải
    P2-->>P1: Trả kết quả được phép xem
    P1-->>P0: Hiện đáp án, lời giải và band nếu có
  else Sai chủ bài hoặc chưa nộp
    P2-->>P1: Từ chối cung cấp đáp án
    P1-->>P0: Báo chưa thể xem kết quả
  end
```

## Hình 3.21 – UC10 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Chọn lưu bài Viết hoặc Nói") --> B("Đồng bộ nội dung và kiểm tra lượt của người học")
  style I fill:#17354F,stroke:#17354F
  B --> check{"Đủ điều kiện chốt?"}
  check -->|"Không"| reject("Báo phần chưa lưu hoặc lỗi truy cập") --> stop((( )))
  check -->|"Có"| Q{"Đã chốt lượt?"}
  Q -->|"Rồi"| L0("Trả kết quả và hạn lưu lần đầu")
  Q -->|"Chưa"| R0("Chốt lượt đang làm") --> R1("Đặt hạn gốc 30 ngày từ lúc hoàn thành")
  L0 --> M{" "}
  R1 --> M
  M --> T("Báo trạng thái lưu, chưa trừ lượt chấm") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.22 – UC10 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as Kho bài nộp
    P0->>P1: Chọn Lưu sau khi làm bài
    P1->>P2: Đồng bộ văn bản hoặc bản ghi
    P2-->>P1: Kết quả đồng bộ
  alt Đủ điều kiện chốt
    P1->>P2: Gửi mã lượt cần hoàn thành
    P2->>P3: Đọc chủ bài và trạng thái
    P3-->>P2: Dữ liệu lượt làm
  alt Lượt đang làm, đúng chủ
    P2->>P3: Chốt lượt và hạn gốc 30 ngày
    P3-->>P2: Kết quả đã ghi
    P2-->>P1: Xác nhận hoàn thành
  else Chính chủ gửi lại lượt đã chốt
    P2-->>P1: Giữ thời điểm và hạn lần đầu
  else Sai chủ bài hoặc đã hủy
    P2-->>P1: Từ chối hoàn thành
  end
    P1-->>P0: Hiện trạng thái, chưa trừ lượt chấm
  else Đồng bộ chưa xong
    P1-->>P0: Báo phần chưa lưu và cho thử lại
  end
```

## Hình 3.23 – UC11 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở bài Viết hoặc Nói trong lịch sử") --> B("Kiểm tra chủ bài và trạng thái phiếu chấm")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Đã công bố?"}
  Q -->|"Có"| L0("Hiện điểm, nhận xét và phạm vi chấm")
  Q -->|"Chưa"| R0("Ẩn phiếu nháp và hiện trạng thái yêu cầu")
  L0 --> M{" "}
  R0 --> M
  M --> T("Hiển thị riêng phản hồi AI nếu còn khả dụng") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.24 – UC11 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Xem một bài trong lịch sử
    P1->>P2: Tải kết quả bài của tôi
    P2->>P3: Kiểm tra chủ bài và trạng thái phiếu
    P3-->>P2: Kết quả được phép xem
  alt Giáo viên đã công bố
    P2-->>P1: Trả điểm và nhận xét
    P1-->>P0: Hiện phiếu theo phạm vi đã chấm
  else Chưa công bố
    P2-->>P1: Trả trạng thái, ẩn bản nháp
    P1-->>P0: Hiện tiến độ yêu cầu
  end
  opt Phản hồi AI còn khả dụng
    P1->>P2: Tải phản hồi AI của bài
    P2-->>P1: Phản hồi và phạm vi đánh giá
    P1-->>P0: Hiện riêng kết quả AI
  end
```

## Hình 3.25 – UC12 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Chọn bộ từ, từ yêu thích hoặc từ chưa nhớ") --> B("Lật thẻ và tự đánh giá trên trình duyệt")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Đã đánh giá thẻ nào?"}
  Q -->|"Có"| L0("Gửi cả phiên khi kết thúc") --> L1("Tính phiên nếu ôn hết bộ hoặc đạt ngưỡng thẻ khác nhau, mặc định 10")
  Q -->|"Chưa"| R0("Kết thúc mà không ghi phiên rỗng")
  L1 --> F((( )))
  R0 --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.26 – UC12 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn nguồn và bắt đầu ôn
  loop Với mỗi thẻ được ôn
    P1-->>P0: Hiện từ và nghĩa khi lật thẻ
    P0->>P1: Chọn Đã nhớ hoặc Chưa nhớ
  end
    P0->>P1: Kết thúc phiên ôn
  alt Đã tự đánh giá ít nhất một thẻ
    P1->>P2: Gửi mã phiên và toàn bộ đánh giá
    P2->>P3: Kiểm tra mã phiên và đọc ngưỡng
    P3-->>P2: Ngưỡng mặc định 10 hoặc cấu hình
    P2->>P3: Lưu kết quả và xét ngưỡng
    P3-->>P2: Trạng thái ghi nhận
    P2-->>P1: Xác nhận lưu phiên
    P1-->>P0: Hiện tổng số thẻ và kết quả
  else Chưa đánh giá thẻ nào
    P1-->>P0: Kết thúc mà không gửi phiên rỗng
  end
```

## Hình 3.27 – UC13 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở hồ sơ và tiến độ học tập") --> B("Lọc lượt Thi thật đủ phạm vi theo từng kỹ năng")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Có band hợp lệ?"}
  Q -->|"Có"| L0("Tính trung bình trên toàn bộ lượt hợp lệ") --> L1("So sánh hai lượt gần nhất nếu có")
  Q -->|"Không"| R0("Hiển thị trạng thái chưa có điểm")
  L1 --> M{" "}
  R0 --> M
  M --> T("Hiện mục tiêu, số phiên và chuỗi điểm danh") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.28 – UC13 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở hồ sơ học tập
    P1->>P2: Lấy thống kê cá nhân
    P2->>P3: Lọc lượt Thi thật đủ phạm vi
    P3-->>P2: Tổng điểm, số lượt và hai lần gần nhất
  alt Kỹ năng có band hợp lệ
    P2-->>P1: Trung bình toàn bộ lượt hợp lệ
    P1-->>P0: Hiện điểm và so sánh nếu đủ hai lần
  else Chưa có band
    P2-->>P1: Trả trạng thái chưa có điểm
    P1-->>P0: Để trống trung bình kỹ năng
  end
  opt Mở lịch sử Viết và Nói
    P0->>P1: Chọn bài đã lưu
    P1->>P2: Lấy lịch sử và lượt chấm
    P2-->>P1: Trạng thái, hạn và số lượt
    P1-->>P0: Hiện chi tiết trong lịch sử
  end
```

## Hình 3.29 – UC14 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Chọn giao diện sáng hoặc tối") --> B("Áp dụng chủ đề trên trình duyệt")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Lưu cục bộ được?"}
  Q -->|"Có"| L0("Dùng lại chủ đề khi tải trang")
  Q -->|"Không"| R0("Giữ chủ đề cho lần sử dụng hiện tại")
  L0 --> F((( )))
  R0 --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.30 – UC14 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người dùng
  participant P1 as Giao diện
  participant P2 as Bộ chọn chủ đề
  participant P3 as Bộ nhớ trình duyệt
    P0->>P1: Chọn chế độ sáng hoặc tối
    P1->>P2: Áp dụng chủ đề
    P2-->>P1: Giao diện đã cập nhật
    P1->>P3: Lưu trên trình duyệt
  alt Ghi thành công
    P3-->>P1: Đã lưu tùy chọn
    P1-->>P0: Dùng lại khi tải trang
  else Không thể lưu
    P3-->>P1: Báo lỗi lưu trữ
    P1-->>P0: Giữ chế độ cho lần dùng này
  end
```

## Hình 3.31 – UC15 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Giáo viên mở hàng đợi cá nhân") --> B("Lọc bài đã giao theo kỹ năng và sắp xếp")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Có bài phù hợp?"}
  Q -->|"Có"| L0("Hiển thị thời gian chờ và dấu hiệu nháp") --> L1("Chọn bài để chấm theo UC16")
  Q -->|"Không"| R0("Hiển thị danh sách trống")
  L1 --> F((( )))
  R0 --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.32 – UC15 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Giáo viên
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở hàng đợi cá nhân
    P1->>P2: Gửi bộ lọc và thứ tự chờ
    P2->>P3: Lọc bài đã giao cho giáo viên này
    P3-->>P2: Danh sách và trạng thái nháp
    P2-->>P1: Trả trang kết quả
  alt Có bài phù hợp
    P1-->>P0: Hiện thời gian chờ và bản nháp
    P0->>P1: Chọn bài được giao
    P1->>P2: Mở phiếu theo UC16
    P2-->>P1: Bài được phép xem hoặc lỗi phân công
    P1-->>P0: Hiển thị phiếu hoặc yêu cầu tải lại
  else Không có bài phù hợp
    P1-->>P0: Hiện hàng đợi trống
  end
```

## Hình 3.33 – UC16 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở bài được giao và kiểm tra quyền chấm") --> B("Xem gợi ý nếu có, nhập điểm và nhận xét chung")
  style I fill:#17354F,stroke:#17354F
  B --> check{"Còn quyền chấm?"}
  check -->|"Không"| reject("Không cho sửa phiếu") --> stop((( )))
  check -->|"Có"| Q{"Chọn thao tác nào?"}
  Q -->|"Lưu nháp"| L0("Lưu điểm đã nhập và nhận xét") --> L1("Giữ nguyên tải, ẩn nháp với người học")
  Q -->|"Công bố"| R0("Kiểm tra quyền và đủ điểm hợp lệ") --> R1("Tính điểm, công bố và đặt hạn 30 ngày")
  L1 --> M{" "}
  R1 --> M
  M --> T("Cập nhật trạng thái phiếu và hàng đợi") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.34 – UC16 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Giáo viên
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở bài được giao
    P1->>P2: Yêu cầu xem phiếu
    P2->>P3: Tra quyền, bài và bản nháp
    P3-->>P2: Dữ liệu chấm được phép xem
    P2-->>P1: Trả bài và tiêu chí
    P1-->>P0: Hiện nháp hoặc gợi ý AI nếu có
    P0->>P1: Nhập điểm và nhận xét chung
  alt Lưu nháp
    P1->>P2: Gửi phiếu đang nhập
    P2->>P3: Lưu nháp nếu còn quyền
    P3-->>P2: Kết quả lưu nháp
    P2-->>P1: Trả trạng thái, giữ nguyên tải
  else Công bố
    P1->>P2: Gửi phiếu công bố
    P2->>P3: Tra phân công và trạng thái mới nhất
    P3-->>P2: Quyền và trạng thái
  alt Đủ quyền và đủ điểm hợp lệ
    P2->>P3: Ghi điểm tổng hợp và hạn mới 30 ngày
    P3-->>P2: Kết quả đã công bố
    P2-->>P1: Xác nhận và cập nhật tải
  else Không đủ điểm, mất quyền hoặc bị hủy
    P2-->>P1: Từ chối công bố và nêu lý do
  end
  end
    P1-->>P0: Hiện trạng thái phiếu
```

## Hình 3.35 – UC17 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở lịch sử và chọn khoảng ngày, kỹ năng") --> B("Chọn phiếu đã công bố của chính giáo viên")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Bài gốc còn hạn?"}
  Q -->|"Có"| L0("Xem bài và phiếu chấm đã công bố")
  Q -->|"Không"| R0("Chỉ xem điểm và nhận xét đã gửi")
  L0 --> F((( )))
  R0 --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.36 – UC17 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Giáo viên
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn kỹ năng và khoảng ngày
    P1->>P2: Tìm lịch sử chấm cá nhân
    P2->>P3: Lọc phiếu đã công bố của giáo viên
    P3-->>P2: Danh sách kết quả
    P2-->>P1: Trả điểm và ngày chấm
  alt Có phiếu phù hợp
    P1-->>P0: Hiển thị lịch sử
    P0->>P1: Chọn xem một phiếu
    P1->>P2: Mở phiếu theo mã
    P2->>P3: Tra quyền và hạn bài gốc
    P3-->>P2: Phiếu và nội dung còn hiệu lực
    P2-->>P1: Trả điểm, nhận xét và bài nếu còn hạn
    P1-->>P0: Hiển thị ở chế độ chỉ đọc
  else Không có kết quả
    P1-->>P0: Hiện danh sách trống
  end
```

## Hình 3.37 – UC18 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Quản lý mở trang theo dõi chấm bài") --> B("Chọn thẻ dữ liệu cần xem")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Nhóm thông tin?"}
  Q -->|"Yêu cầu chấm"| L0("Xem hạn phân công và mốc giao bài") --> L1("Kiểm tra lý do hủy và hạn bonus nếu được hoàn")
  Q -->|"Tải giáo viên"| R0("Xem số bài đã giao và giới hạn theo kỹ năng") --> R1("Mở hồ sơ giáo viên khi cần")
  L1 --> M{" "}
  R1 --> M
  M --> T("Cho phép chuyển trang hoặc làm mới") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.38 – UC18 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Quản lý
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở trang theo dõi chấm
  alt Chờ phân công, Đang chấm hoặc Đã hủy
    P1->>P2: Lấy trang theo trạng thái
    P2->>P3: Tra yêu cầu, giáo viên và lượt hoàn
    P3-->>P2: Các mốc và lý do hủy nếu có
    P2-->>P1: Trả trang yêu cầu
    P1-->>P0: Hiện hạn giao và mốc xử lý
  opt Xem thẻ Đã hủy
    P1-->>P0: Hiện lý do và hạn bonus nếu có
  end
  else Tải giáo viên
    P1->>P2: Lấy tải theo giáo viên
    P2->>P3: Đếm bài theo kỹ năng và người chấm
    P3-->>P2: Tải, giới hạn và quyền
    P2-->>P1: Trả danh sách giáo viên
    P1-->>P0: Hiện số bài, hạn mức và trạng thái
  opt Mở hồ sơ
    P0->>P1: Chọn giáo viên
    P1-->>P0: Chuyển sang UC19
  end
  end
```

## Hình 3.39 – UC19 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Chọn tài khoản và thao tác quản trị") --> B("Kiểm tra quyền, trạng thái và nghĩa vụ chấm")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Cần mã TOTP?"}
  Q -->|"Có"| L0("Nhập mã Google Authenticator") --> L1("Xác minh mã của Quản lý thao tác")
  Q -->|"Không"| R0("Tiếp tục kiểm tra thông thường")
  L1 --> M{" "}
  R0 --> M
  M --> T("Chỉ ghi thay đổi và nhật ký khi đủ điều kiện") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.40 – UC19 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Quản lý
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn tài khoản và thao tác
    P1->>P2: Gửi yêu cầu quản trị
    P2->>P3: Đọc vai trò và trạng thái
    P3-->>P2: Thông tin ràng buộc
  opt Thao tác quản trị cần TOTP
    P2-->>P1: Yêu cầu mã xác minh
    P1-->>P0: Mời nhập mã sáu số
    P0->>P1: Nhập mã Authenticator
    P1->>P2: Gửi lại yêu cầu kèm mã
  end
  alt Đủ quyền và thỏa ràng buộc
    P2->>P3: Cập nhật và ghi nhật ký
    P3-->>P2: Trạng thái tài khoản
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Hiển thị thay đổi
  else Thiếu quyền, sai mã hoặc vi phạm ràng buộc
    P2-->>P1: Từ chối và nêu lý do
    P1-->>P0: Giữ trạng thái trước đó
  end
```

## Hình 3.41 – UC20 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Soạn bản nháp của một kỹ năng trong đề") --> B("Kiểm tra cấu trúc, tệp và quy tắc chấm")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Đủ điều kiện đăng?"}
  Q -->|"Có"| L0("Công bố phiên bản mới") --> L1("Bảo toàn phiên bản gắn với lượt cũ")
  Q -->|"Không"| R0("Giữ bản nháp và chỉ rõ điều kiện thiếu")
  L1 --> F((( )))
  R0 --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.42 – UC20 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Quản lý
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Sửa bản nháp theo kỹ năng
    P1->>P2: Lưu nội dung đề
    P2->>P3: Ghi bản nháp và phiên bản
    P3-->>P2: Mã bản nháp
    P2-->>P1: Xác nhận đã lưu
    P0->>P1: Chọn công bố
    P1->>P2: Gửi yêu cầu đăng kỹ năng
    P2->>P3: Tra cấu trúc, quy tắc và tệp
    P3-->>P2: Dữ liệu kiểm tra
  alt Đủ điều kiện đăng
    P2->>P3: Công bố phiên bản mới
    P3-->>P2: Phiên bản đã đăng
    P2-->>P1: Xác nhận công bố
    P1-->>P0: Hiện trạng thái đã đăng
  else Còn thiếu dữ liệu
    P2-->>P1: Trả các lỗi theo vị trí
    P1-->>P0: Giữ nháp và chỉ rõ lỗi
  end
```

## Hình 3.43 – UC21 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Nhập đề bài, nguồn, nội dung mẫu và tệp") --> B("Lưu nháp rồi yêu cầu đăng bài mẫu")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Dữ liệu hợp lệ?"}
  Q -->|"Có"| L0("Công bố phiên bản mới để xem tại UC05")
  Q -->|"Không"| R0("Báo lỗi và giữ bản công khai trước đó nếu có")
  L0 --> F((( )))
  R0 --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.44 – UC21 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Quản lý
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Soạn bài mẫu và chọn tệp
    P1->>P2: Lưu bài dưới dạng nháp
    P2->>P3: Ghi bản nháp và tham chiếu tệp
    P3-->>P2: Mã bản nháp
    P2-->>P1: Xác nhận đã lưu
    P0->>P1: Yêu cầu công bố
    P1->>P2: Đăng phiên bản vừa lưu
    P2->>P3: Đọc nội dung và tài nguyên
    P3-->>P2: Bản nháp cần kiểm tra
  alt Đủ điều kiện
    P2->>P3: Cập nhật phiên bản công khai
    P3-->>P2: Mã phiên bản đã đăng
    P2-->>P1: Xác nhận công bố
    P1-->>P0: Hiện trạng thái mới
  else Chưa đủ điều kiện
    P2-->>P1: Báo lỗi và giữ bản công khai cũ nếu có
    P1-->>P0: Chỉ rõ mục cần sửa
  end
```

## Hình 3.45 – UC22 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở bộ từ và chọn thao tác quản lý") --> B("Kiểm tra trạng thái và phiên bản của bộ")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Thao tác nào?"}
  Q -->|"Soạn nội dung"| L0("Sửa danh sách mục từ, kiểm tra nghĩa") --> L1("Lưu nháp và đăng khi đủ điều kiện")
  Q -->|"Quản lý trạng thái"| R0("Ẩn hoặc hiện lại cả bộ") --> R1("Chỉ xóa bộ nháp chưa có từ công bố")
  L1 --> F((( )))
  R1 --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.46 – UC22 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Quản lý
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở bộ từ để chỉnh sửa
    P1->>P2: Đọc dữ liệu bộ từ
    P2->>P3: Tra bản nháp và trạng thái
    P3-->>P2: Danh sách và số phiên bản
    P2-->>P1: Trả bản hiện hành
  alt Lưu nội dung chỉnh sửa
    P0->>P1: Sửa danh sách mục từ
    P1->>P2: Gửi danh sách và phiên bản
    P2->>P3: Ghi nháp nếu phiên bản khớp
    P3-->>P2: Kết quả lưu
    P2-->>P1: Xác nhận hoặc báo xung đột
  else Đổi trạng thái bộ từ
    P0->>P1: Chọn đăng, ẩn hoặc hiện lại
    P1->>P2: Gửi thao tác và mã bộ
    P2->>P3: Đối chiếu điều kiện và cập nhật
    P3-->>P2: Trạng thái sau xử lý
    P2-->>P1: Trả kết quả hoặc lý do từ chối
  end
    P1-->>P0: Cập nhật trạng thái bộ từ
```

## Hình 3.47 – UC23 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Chọn XLSX hoặc CSV cho từ vựng, XLSX cho đề và bài mẫu") --> B("Gọi UC24 để kiểm tra dữ liệu theo loại tệp")
  style I fill:#17354F,stroke:#17354F
  B --> check{"Có lỗi chặn nhập?"}
  check -->|"Có"| reject("Trả lỗi để sửa tệp") --> stop((( )))
  check -->|"Không"| Q{"Loại dữ liệu?"}
  Q -->|"Đề hoặc bài mẫu"| L0("Xem trước rồi xác nhận nhập") --> L1("Gửi lô kèm khóa yêu cầu để lưu nháp")
  Q -->|"Từ vựng"| R0("Nhận danh sách từ đã kiểm tra") --> R1("Xác nhận thay danh sách nếu đã có từ") --> R2("Lưu nháp rồi tìm ảnh và âm thanh")
  L1 --> M{" "}
  R2 --> M
  M --> T("Thông báo kết quả xử lý") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.48 – UC23 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Quản lý
  participant P1 as Giao diện
  participant P2 as Bộ kiểm tra UC24
  participant P3 as API nhập liệu
    P0->>P1: Chọn loại và tệp dữ liệu
    P1->>P2: Gọi UC24 theo loại tệp
    P2-->>P1: Dữ liệu hợp lệ hoặc lỗi
  alt Có lỗi chặn nhập
    P1-->>P0: Chỉ ra dòng hoặc tệp lỗi
  else Đề thi hoặc bài mẫu hợp lệ
    P1-->>P0: Hiện dữ liệu xem trước
    P0->>P1: Xác nhận nhập
    P1->>P3: Gửi lô và khóa yêu cầu
  alt Đã xử lý cùng yêu cầu
    P3-->>P1: Trả biên nhận đã lưu
  else Yêu cầu mới
    P3-->>P1: Trả kết quả kiểm tra và lưu nháp
  end
    P1-->>P0: Báo kết quả nhập
  else Bộ từ hợp lệ
  opt Đã có danh sách từ
    P1-->>P0: Hỏi thay danh sách hiện có
    P0->>P1: Xác nhận hoặc hủy
  end
  opt Tiếp tục nhập
    P1->>P3: Lưu bộ nháp kèm số phiên bản
    P3-->>P1: Trả trạng thái lưu
    P1-->>P0: Báo kết quả, tìm ảnh và âm thanh nếu đã lưu
  end
  end
```

## Hình 3.49 – UC24 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Nhận tệp và loại dữ liệu từ UC23") --> B("Đọc cấu trúc và áp dụng quy tắc theo loại tệp")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Đủ điều kiện nhập?"}
  Q -->|"Có"| L0("Trả dữ liệu hợp lệ và cảnh báo nếu có")
  Q -->|"Không"| R0("Trả vị trí và lý do lỗi cho UC23")
  L0 --> M{" "}
  R0 --> M
  M --> T("Kết thúc kiểm tra, chưa ghi dữ liệu chính thức") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.50 – UC24 · Tuần tự

```mermaid
sequenceDiagram
  participant P0 as Luồng UC23
  participant P1 as Bộ kiểm tra
  participant P2 as Bộ đọc tệp
  participant P3 as Quy tắc nhập
    P0->>P1: Chuyển tệp và loại dữ liệu
    P1->>P2: Đọc bảng tính hoặc CSV từ vựng
    P2-->>P1: Trả các cột và dòng
  alt Đề thi
    P1->>P3: Kiểm tra phần, câu hỏi và tệp
    P3-->>P1: Lỗi theo vị trí nếu có
  else Bài mẫu
    P1->>P3: Kiểm tra mã bài, thứ tự và nội dung
    P3-->>P1: Lỗi và cảnh báo theo sheet
  else Từ vựng
    P1->>P3: Kiểm tra từ, nghĩa và CEFR nếu có
    P3-->>P1: Kết quả theo dòng
  end
  alt Có lỗi chặn nhập
    P1-->>P0: Trả lỗi về UC23
  else Đủ điều kiện
    P1-->>P0: Trả dữ liệu và cảnh báo về UC23
  end
```

## Hình 3.51 – UC25 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Quản lý mở trang thống kê") --> B("Kiểm tra quyền truy cập trang quản trị")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Được phép xem?"}
  Q -->|"Có"| L0("Chọn khoảng ngày theo giờ Việt Nam") --> L1("Xem tài khoản, đăng nhập và lượt khóa") --> L2("Xem flashcard và phiếu hỗ trợ")
  Q -->|"Không"| R0("Từ chối và không trả số liệu")
  L2 --> F((( )))
  R0 --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.52 – UC25 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Quản lý
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn kỳ 7 ngày, 30 ngày hoặc tùy chỉnh
    P1->>P2: Yêu cầu thống kê từ ngày đến ngày
  alt Quản lý và khoảng ngày hợp lệ
    P2->>P3: Đếm tài khoản, đăng nhập và lượt khóa
    P3-->>P2: Số liệu hiện tại và trong kỳ
    P2->>P3: Đếm phiên flashcard và phiếu hỗ trợ
    P3-->>P2: Số phiên, người ôn và phiếu
    P2-->>P1: Trả chỉ số và biểu đồ theo ngày
    P1-->>P0: Hiện biểu đồ tối đa 7 ngày cuối kỳ
  else Thiếu quyền hoặc khoảng ngày sai
    P2-->>P1: Từ chối truy vấn
    P1-->>P0: Báo lỗi tương ứng
  end
```

## Hình 3.53 – UC26 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Gửi yêu cầu khôi phục và kiểm tra email") --> B("Mở liên kết, nhập và xác nhận mật khẩu mới")
  style I fill:#17354F,stroke:#17354F
  B --> check{"Liên kết hợp lệ?"}
  check -->|"Không"| reject("Yêu cầu liên kết mới") --> stop((( )))
  check -->|"Có"| Q{"Đã bật TOTP?"}
  Q -->|"Có"| L0("Nhập và xác minh mã sáu chữ số")
  Q -->|"Không"| R0("Tiếp tục với liên kết hợp lệ")
  L0 --> M{" "}
  R0 --> M
  M --> T("Đổi mật khẩu và mời đăng nhập lại nếu xác minh thành công") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.54 – UC26 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Chủ tài khoản
  participant P1 as Giao diện
  participant P2 as API xác thực
  participant P3 as Supabase Auth
    P0->>P1: Nhập email cần khôi phục
    P1->>P2: Gửi yêu cầu đặt lại
    P2->>P3: Yêu cầu gửi liên kết
    P3-->>P2: Trạng thái tiếp nhận
    P2-->>P1: Trả hướng dẫn chung
    P1-->>P0: Nhắc kiểm tra email
    P0->>P1: Mở liên kết và nhập mật khẩu mới
    P1->>P2: Gửi mã liên kết và mật khẩu
    P2->>P3: Xác minh liên kết
    P3-->>P2: Phiên khôi phục hoặc lỗi
  opt Liên kết hợp lệ và đã bật TOTP
    P2-->>P1: Yêu cầu mã Authenticator
    P1-->>P0: Hiện trường mã sáu số
    P0->>P1: Nhập mã xác minh
    P1->>P2: Gửi lại kèm mã
    P2->>P3: Kiểm tra TOTP
    P3-->>P2: Kết quả xác minh
  end
  alt Xác minh thành công và mật khẩu hợp lệ
    P2->>P3: Đổi mật khẩu và yêu cầu thu hồi phiên
    P3-->>P2: Trạng thái cập nhật
    P2-->>P1: Báo đã đổi mật khẩu
    P1-->>P0: Mời đăng nhập lại
  else Mã hoặc liên kết không hợp lệ
    P2-->>P1: Từ chối thay đổi
    P1-->>P0: Mời nhập lại hoặc xin liên kết mới
  end
```

## Hình 3.55 – UC27 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Tìm và chọn đề trong thư viện công khai") --> B("Xem kỹ năng, thời lượng và chọn làm bài")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Có phiên Người học?"}
  Q -->|"Có"| L0("Chuyển tới bước chọn phạm vi tại UC07")
  Q -->|"Khách"| R0("Mời Khách đăng nhập") --> R1("Sau đăng nhập mở trang theo vai trò")
  L0 --> F((( )))
  R1 --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.56 – UC27 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người xem
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở thư viện và lọc đề
    P1->>P2: Tra nội dung công khai
    P2->>P3: Tìm bộ đề và kỹ năng đã đăng
    P3-->>P2: Thông tin được công bố
    P2-->>P1: Trả danh sách
    P1-->>P0: Hiện đề và kỹ năng
    P0->>P1: Chọn làm bài
  alt Khách chưa đăng nhập
    P1-->>P0: Chuyển tới đăng nhập UC01
  else Có phiên Người học
    P1-->>P0: Chọn kỹ năng và phạm vi tại UC07
  end
```

## Hình 3.57 – UC28 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Tải danh sách bộ từ công khai") --> B("Tìm bộ, mở bộ rồi lọc từ theo từ khóa hoặc CEFR")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Có từ phù hợp?"}
  Q -->|"Có"| L0("Xem nghĩa, phiên âm và ví dụ") --> L1("Nghe phát âm khi có âm thanh")
  Q -->|"Không"| R0("Gợi ý đổi từ khóa hoặc cấp độ")
  L1 --> F((( )))
  R0 --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.58 – UC28 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người xem
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở thư viện từ vựng
    P1->>P2: Tải các bộ công khai
    P2->>P3: Lọc bộ đã đăng và mục từ
    P3-->>P2: Bộ từ và dữ liệu hiển thị
    P2-->>P1: Trả nội dung công khai
    P1-->>P0: Hiển thị danh sách bộ từ
    P0->>P1: Tìm và mở một bộ từ
    P0->>P1: Tìm từ hoặc lọc theo CEFR
  alt Có kết quả trong bộ
    P1-->>P0: Hiện nghĩa, phiên âm và ví dụ
  opt Có tệp phát âm
    P0->>P1: Chọn nghe phát âm
    P1-->>P0: Phát âm thanh mẫu
  end
  else Không có kết quả
    P1-->>P0: Gợi ý đổi điều kiện lọc
  end
```

## Hình 3.59 – UC29 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Chọn mục từ trong thư viện") --> B("Kiểm tra phiên và trạng thái mục từ")
  style I fill:#17354F,stroke:#17354F
  B --> check{"Còn công khai?"}
  check -->|"Không"| reject("Từ chối cập nhật") --> stop((( )))
  check -->|"Có"| Q{"Thao tác nào?"}
  Q -->|"Thêm"| L0("Lưu liên kết yêu thích nếu chưa có")
  Q -->|"Bỏ"| R0("Xóa liên kết và giữ nguyên ghi chú")
  L0 --> M{" "}
  R0 --> M
  M --> T("Cập nhật danh sách từ yêu thích") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.60 – UC29 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn ngôi sao của mục từ
    P1->>P2: Gửi mã từ và lựa chọn
    P2->>P3: Tra từ trong bộ công khai
    P3-->>P2: Trạng thái mục từ
  alt Thêm từ còn công khai
    P2->>P3: Thêm liên kết nếu chưa có
    P3-->>P2: Đã đánh dấu
    P2-->>P1: Trả trạng thái yêu thích
  else Bỏ từ còn công khai
    P2->>P3: Xóa liên kết, giữ ghi chú
    P3-->>P2: Đã bỏ yêu thích
    P2-->>P1: Xác nhận thay đổi
  else Mục từ không còn công khai
    P2-->>P1: Từ chối thay đổi
  end
    P1-->>P0: Hiện trạng thái đã lưu
```

## Hình 3.61 – UC30 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở mục từ và chỉnh ghi chú riêng") --> B("Kiểm tra quyền và giới hạn 4.000 ký tự")
  style I fill:#17354F,stroke:#17354F
  B --> check{"Có thể lưu?"}
  check -->|"Không"| reject("Giữ nội dung nhập và báo lỗi") --> stop((( )))
  check -->|"Có"| Q{"Ghi chú còn chữ?"}
  Q -->|"Có"| L0("Tạo hoặc cập nhật ghi chú của chủ phiên")
  Q -->|"Rỗng"| R0("Xóa ghi chú, giữ trạng thái yêu thích")
  L0 --> M{" "}
  R0 --> M
  M --> T("Hiển thị trạng thái mới sau khi lưu thành công") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.62 – UC30 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chỉnh ghi chú và bấm Lưu
    P1->>P2: Gửi mã từ và nội dung
    P2->>P3: Kiểm tra từ còn công khai
    P3-->>P2: Trạng thái mục từ
  alt Có quyền và nội dung hợp lệ
  alt Còn chữ sau khi bỏ khoảng trắng hai đầu
    P2->>P3: Lưu theo chủ phiên và mục từ
    P3-->>P2: Ghi chú đã lưu
  else Nội dung rỗng
    P2->>P3: Xóa riêng ghi chú của chủ phiên
    P3-->>P2: Đã xóa ghi chú
  end
    P2-->>P1: Trả nội dung hiện hành
    P1-->>P0: Đóng biểu mẫu và hiện kết quả
  else Không có quyền hoặc vượt 4.000 ký tự
    P2-->>P1: Trả lý do từ chối
    P1-->>P0: Giữ nội dung nhập và báo lỗi
  end
```

## Hình 3.63 – UC31 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở phần mục tiêu trong hồ sơ") --> B("Chọn mục tiêu muốn chỉnh sửa")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Mục tiêu nào?"}
  Q -->|"Band tổng"| L0("Chọn band từ 0 đến 9 theo bước 0,5")
  Q -->|"Phiên mỗi ngày"| R0("Chọn từ 1 đến 10 phiên trên giao diện")
  L0 --> M{" "}
  R0 --> M
  M --> T("Lưu mốc hợp lệ và cập nhật tiến độ") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.64 – UC31 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở mục tiêu trong hồ sơ
    P1->>P2: Lấy mục tiêu cá nhân
    P2->>P3: Tra mục tiêu gần nhất
    P3-->>P2: Mục tiêu hiện hành
    P2-->>P1: Trả giá trị đã lưu
  alt Sửa band tổng
    P0->>P1: Chọn từ 0 đến 9, bước 0,5
  else Sửa số phiên mỗi ngày
    P0->>P1: Chọn từ 1 đến 10 phiên
  end
    P1->>P2: Lưu mục tiêu đã chỉnh
  alt Dữ liệu hợp lệ
    P2->>P3: Ghi mốc mới, giữ giá trị còn lại
    P3-->>P2: Mục tiêu vừa lưu
    P2-->>P1: Trả mục tiêu hiện hành
    P1-->>P0: Cập nhật tiến độ
  else Dữ liệu không hợp lệ
    P2-->>P1: Từ chối lưu
    P1-->>P0: Giữ mục tiêu cũ và báo lỗi
  end
```

## Hình 3.65 – UC32 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở trang học tập và xem thông điệp") --> B("Đến mốc hẹn giờ hoặc quay lại thẻ trình duyệt")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Đã qua mốc 5 phút?"}
  Q -->|"Có"| L0("Chọn câu mới theo đồng hồ thiết bị")
  Q -->|"Không"| R0("Giữ câu đang hiển thị")
  L0 --> M{" "}
  R0 --> M
  M --> T("Đặt hẹn giờ cho mốc tiếp theo") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.66 – UC32 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Trang học tập
  participant P2 as Bộ chọn câu
  participant P3 as Đồng hồ máy
    P0->>P1: Mở trang học tập
    P1->>P2: Yêu cầu chọn câu
    P2->>P3: Đọc thời gian hiện tại
    P3-->>P2: Mốc thời gian
    P2-->>P1: Câu theo khoảng 5 phút
    P1-->>P0: Hiển thị thông điệp
  loop Khi đến mốc mới hoặc quay lại thẻ
    P1->>P2: Đồng bộ câu đang hiển thị
    P2->>P3: Đọc lại thời gian
    P3-->>P2: Mốc hiện tại
    P2-->>P1: Chọn lại câu từ danh sách cục bộ
    P1-->>P0: Cập nhật thông điệp
  end
```

## Hình 3.67 – UC33 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Chọn tải bài đã hoàn thành") --> B("Xác minh chủ bài và hạn truy cập")
  style I fill:#17354F,stroke:#17354F
  B --> check{"Được tải bài?"}
  check -->|"Không"| reject("Từ chối cấp nội dung") --> stop((( )))
  check -->|"Có"| Q{"Loại bài còn hạn?"}
  Q -->|"Writing"| L0("Lấy văn bản các Task") --> L1("Tạo tệp DOCX trong trình duyệt")
  Q -->|"Speaking"| R0("Xin liên kết tạm cho từng bản ghi") --> R1("Tải âm thanh theo định dạng đã lưu")
  L1 --> M{" "}
  R1 --> M
  M --> T("Tải xuống mà không đổi hạn hoặc trừ lượt") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.68 – UC33 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as Kho bài nộp
    P0->>P1: Yêu cầu tải bài đã lưu
    P1->>P2: Gửi mã lượt cần tải
    P2->>P3: Tra chủ bài và hạn nội dung
    P3-->>P2: Quyền và thời hạn
  alt Writing còn quyền tải
    P2->>P3: Lấy văn bản các Task
    P3-->>P2: Nội dung đã lưu
    P2-->>P1: Trả văn bản
    P1-->>P0: Tạo và tải tệp DOCX
  else Speaking còn quyền tải
  loop Từng câu đã ghi âm
    P1->>P2: Xin liên kết trước khi tải
    P2->>P3: Tra bản ghi được phép tải
    P3-->>P2: Tham chiếu tệp
    P2-->>P1: Cấp liên kết tạm thời
    P1-->>P0: Tải bản ghi theo định dạng đã lưu
  end
  else Sai chủ bài hoặc đã hết hạn
    P2-->>P1: Từ chối cấp dữ liệu
    P1-->>P0: Báo không thể tải
  end
```

## Hình 3.69 – UC34 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở kết quả bài Viết hoặc Nói đã lưu") --> B("Xem số lượt và chọn hình thức chấm")
  style I fill:#17354F,stroke:#17354F
  B --> Q{"Hình thức nào?"}
  Q -->|"AI"| L0("Gửi ngay yêu cầu AI") --> L1("Nếu hợp lệ, tạo tác vụ và giữ hạn gốc")
  Q -->|"Giáo viên"| R0("Mở hộp xác nhận gửi Giáo viên") --> R1("Nếu xác nhận, gửi yêu cầu với hạn phân công 72 giờ")
  L1 --> M{" "}
  R1 --> M
  M --> T("Chỉ trừ lượt cho yêu cầu mới hợp lệ, không trừ nếu đóng hộp thoại hoặc gửi lặp") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.70 – UC34 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn AI hoặc Giáo viên
  opt Gửi Giáo viên chấm
    P1-->>P0: Hiện lượt và hộp xác nhận
    P0->>P1: Xác nhận hoặc hủy
  end
  alt Chọn AI hoặc đã xác nhận gửi Giáo viên
    P1->>P2: Gửi mã bài và hình thức chấm
    P2->>P3: Kiểm tra chủ bài, hạn, lượt và yêu cầu
    P3-->>P2: Kết quả kiểm tra
  alt Yêu cầu AI mới hợp lệ
    P2->>P3: Ghi lượt và tác vụ AI, giữ hạn gốc
    P3-->>P2: Mã tác vụ AI
    P2-->>P1: Trả trạng thái chờ AI
  else Yêu cầu Giáo viên mới hợp lệ
    P2->>P3: Ghi lượt, giữ bài và đặt hạn giao 72 giờ
    P3-->>P2: Mã yêu cầu và hạn giao
    P2-->>P1: Trả trạng thái chờ phân công
  else Gửi lặp, thử lại hợp lệ hoặc bị từ chối
    P2-->>P1: Trả trạng thái, không trừ thêm
  end
    P1-->>P0: Hiện kết quả tiếp nhận
  else Hủy xác nhận gửi Giáo viên
    P1-->>P0: Đóng hộp thoại, giữ nguyên lượt
  end
```

## Hình 3.71 – UC35 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở hộp thông báo của tài khoản") --> B("Lọc tất cả hoặc chưa đọc")
  style I fill:#17354F,stroke:#17354F
  B --> check{"Có thông báo?"}
  check -->|"Không"| reject("Hiện danh sách trống") --> stop((( )))
  check -->|"Có"| pick("Chọn một thông báo")
  pick --> Q{"Đã đọc chưa?"}
  Q -->|"Đã đọc"| L0("Giữ trạng thái đã đọc")
  Q -->|"Chưa đọc"| R0("Đánh dấu đã đọc cho đúng người nhận")
  L0 --> M{" "}
  R0 --> M
  M --> T("Nếu có đích, kiểm tra quyền khi mở trang liên quan") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L0 fill:#E4F5F0,stroke:#096960
```

## Hình 3.72 – UC35 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người dùng
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở hộp thông báo
    P1->>P2: Tải tất cả hoặc chỉ chưa đọc
    P2->>P3: Lọc theo người nhận
    P3-->>P2: Thông báo mới nhất trước
    P2-->>P1: Trả trang thông báo
    P1-->>P0: Hiện danh sách hoặc trạng thái trống
  opt Chọn một thông báo
    P0->>P1: Chọn mục cần xem
  opt Chưa đọc
    P1->>P2: Đánh dấu đã đọc
    P2->>P3: Cập nhật theo người nhận
    P3-->>P2: Trạng thái đọc
    P2-->>P1: Xác nhận đã đọc
  end
  alt Tham chiếu bài chấm
    P1->>P2: Xác định đích được phép mở
    P2-->>P1: Trả đích hoặc từ chối
    P1-->>P0: Mở bài nếu có quyền
  else Tham chiếu phiếu hỗ trợ
    P1-->>P0: Mở hồ sơ chứa phiếu tương ứng
  else Không có đích
    P1-->>P0: Giữ danh sách thông báo
  end
  end
```
