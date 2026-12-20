# IELTSpace – Sơ đồ ngày 20/12/2026

Mỗi khối Mermaid có thể nhập riêng trong draw.io qua Arrange → Insert → Mermaid. Chọn Diagram để sửa các đối tượng. Tệp .drawio giữ bố cục đã căn sẵn. Mermaid dùng flowchart cho cấu trúc, ca sử dụng và hoạt động. Hình tác nhân, nút hợp và ký hiệu kết thúc trong bản draw.io được căn chỉnh riêng.

Trang 1.1 và 3.1 giữ bố cục của hình gốc. Hình 3.2 thể hiện đủ 35 UC và 4 tác nhân cụ thể. Người dùng là tác nhân trừu tượng. Các trang theo vai trò bổ sung mối liên hệ với mã UC trong Bảng 3.5. UC26 là vai trò chủ tài khoản khi chưa đăng nhập. Ở UC01 minh họa nhánh email. UC20 và UC21 minh họa nhánh công bố. Mỗi cặp hình tập trung vào các kịch bản tiêu biểu, các điều kiện và ngoại lệ khác xem bảng đặc tả tương ứng.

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
    UC08(["UC08   Luyện theo dạng câu hỏi"])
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
    UC08(["UC08   Luyện tập theo dạng câu hỏi"])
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

## UC01 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Nhập email và mật khẩu") --> B("Xác thực thông tin và tra hồ sơ") --> Q{"Đủ điều kiện đăng nhập?"}
  Q -->|"Có"| L("Cấp phiên theo vai trò")
  Q -->|"Không"| R("Báo lỗi xác thực hoặc khóa tài khoản")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC01 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người dùng
  participant P1 as Giao diện
  participant P2 as API xác thực
  participant P3 as Auth và hồ sơ
    P0->>P1: Chọn đăng nhập bằng email
    P1->>P2: Gửi thông tin đăng nhập
    P2->>P3: Xác thực với Supabase Auth
    P3-->>P2: Danh tính hoặc lỗi
  alt Xác thực thành công
    P2->>P3: Tra hồ sơ qua auth_user_id
    P3-->>P2: Vai trò và trạng thái
  alt Hồ sơ hoạt động
    P2-->>P1: Cấp phiên và vai trò
    P1-->>P0: Mở trang theo vai trò
  else Hồ sơ bị khóa hoặc thiếu
    P2-->>P1: Từ chối cấp phiên
    P1-->>P0: Báo không thể truy cập
  end
  else Thông tin không hợp lệ
    P2-->>P1: Từ chối đăng nhập
    P1-->>P0: Yêu cầu kiểm tra thông tin
  end
```

## UC02 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Chọn đăng xuất") --> B("Kiểm tra nội dung chưa gửi") --> Q{"Tiếp tục đăng xuất?"}
  Q -->|"Có"| L("Kết thúc phiên và xóa dữ liệu phiên")
  Q -->|"Không"| R("Quay lại trang đang làm")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC02 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người dùng
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as Supabase Auth
    P0->>P1: Chọn đăng xuất
  alt Hủy khi còn nội dung chưa gửi
    P1-->>P0: Giữ phiên hiện tại
  else Xác nhận rời phiên
    P1->>P2: Kết thúc phiên
    P2->>P3: Thu hồi phiên hiện tại
    P3-->>P2: Kết quả thu hồi
    P2-->>P1: Xóa cookie phiên
    P1-->>P0: Xóa phiên cục bộ, về trang công khai
  end
```

## UC03 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở trang công khai") --> B("Tải phần giới thiệu và dữ liệu đã đăng") --> Q{"Có nội dung gợi ý?"}
  Q -->|"Có"| L("Hiện bộ đề, từ vựng và bài mẫu")
  Q -->|"Không"| R("Giữ phần giới thiệu, báo chưa có bài")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC03 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Khách
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở trang công khai
    P1->>P2: Tải phần giới thiệu và dữ liệu đã đăng
    P2->>P3: Lọc nội dung đã công bố
    P3-->>P2: Danh sách công khai
  alt Có nội dung gợi ý
    P2-->>P1: Danh sách công khai
    P1-->>P0: Hiện bộ đề, từ vựng và bài mẫu
  else Trường hợp khác
    P2-->>P1: Giữ phần giới thiệu, báo chưa có bài
    P1-->>P0: Giữ phần giới thiệu, báo chưa có bài
  end
```

## UC04 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Nhập thông tin và xác nhận mật khẩu") --> B("Kiểm tra dữ liệu đăng ký") --> Q{"Đầu vào hợp lệ?"}
  Q -->|"Có"| L("Đăng ký qua Auth và hướng dẫn xác minh")
  Q -->|"Không"| R("Báo trường cần sửa")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC04 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Khách
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as Supabase Auth
    P0->>P1: Nhập họ tên, email, mật khẩu
    P1->>P2: Gửi thông tin đăng ký
  alt Đầu vào hợp lệ
    P2->>P3: Đăng ký tài khoản người học
    P3-->>P2: Trạng thái tiếp nhận
    P2-->>P1: Trả hướng dẫn xác minh
    P1-->>P0: Nhắc kiểm tra email
  else Đầu vào sai
    P2-->>P1: Trả lỗi dữ liệu
    P1-->>P0: Yêu cầu sửa thông tin
  end
```

## UC05 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Chọn kỹ năng và lọc bài mẫu") --> B("Tra cứu bản đã công bố") --> Q{"Có bài phù hợp?"}
  Q -->|"Có"| L("Mở bài mẫu và xem nội dung")
  Q -->|"Không"| R("Hiện danh sách trống")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC05 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người xem
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn kỹ năng và lọc bài mẫu
    P1->>P2: Tra cứu bản đã công bố
    P2->>P3: Lấy phiên bản công khai
    P3-->>P2: Nội dung và tệp liên quan
  alt Có bài phù hợp
    P2-->>P1: Nội dung và tệp liên quan
    P1-->>P0: Mở bài mẫu và xem nội dung
  else Trường hợp khác
    P2-->>P1: Hiện danh sách trống
    P1-->>P0: Hiện danh sách trống
  end
```

## UC06 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Chỉnh tên hoặc ảnh đại diện") --> B("Kiểm tra chủ hồ sơ và dữ liệu") --> Q{"Được phép lưu?"}
  Q -->|"Có"| L("Lưu và hiển thị hồ sơ mới")
  Q -->|"Không"| R("Giữ bản cũ và báo lỗi")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC06 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người dùng
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chỉnh tên hoặc ảnh đại diện
    P1->>P2: Kiểm tra chủ hồ sơ và dữ liệu
    P2->>P3: Tra chủ hồ sơ
    P3-->>P2: Dữ liệu kiểm tra
  alt Được phép lưu
    P2->>P3: Cập nhật hồ sơ của chủ phiên
    P3-->>P2: Hồ sơ sau khi lưu
    P2-->>P1: Hồ sơ sau khi lưu
    P1-->>P0: Lưu và hiển thị hồ sơ mới
  else Trường hợp khác
    P2-->>P1: Giữ bản cũ và báo lỗi
    P1-->>P0: Giữ bản cũ và báo lỗi
  end
```

## UC07 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Chọn đề, mở lượt và làm bài") --> B("Xác nhận nộp và kiểm tra lượt hợp lệ") --> Q{"Kỹ năng đã chọn?"}
  Q -->|"Nghe hoặc Đọc"| L("Tự chấm, lưu điểm và lời giải")
  Q -->|"Viết hoặc Nói"| R("Lưu bài theo UC10, chưa trừ lượt")
  L --> M{" "}
  R --> M
  M --> Z("Hiện kết quả hoặc trạng thái đã lưu") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC07 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn kỹ năng và chế độ
    P1->>P2: Mở lượt làm
    P2->>P3: Gắn lượt với phiên bản đề
    P3-->>P2: Mã lượt và nội dung đề
    P2-->>P1: Trả đề đã ẩn đáp án
    P1-->>P0: Hiển thị đề và đồng hồ
    P0->>P1: Làm bài, xác nhận nộp
    P1->>P2: Nộp bài theo mã lượt
    P2->>P3: Đối chiếu chủ bài, trạng thái và hạn
    P3-->>P2: Thông tin lượt làm
  alt Nghe hoặc Đọc hợp lệ
    P2->>P3: Lưu kết quả chấm tự động
    P3-->>P2: Kết quả đã ghi
    P2-->>P1: Trả số câu đúng và điểm nếu có
  else Viết hoặc Nói hợp lệ
    P2->>P3: Hoàn thành và lưu bài theo UC10
    P3-->>P2: Hạn nội dung
    P2-->>P1: Trả xác nhận lưu bài
  else Lượt không hợp lệ
    P2-->>P1: Từ chối nộp và trả lý do
  end
    P1-->>P0: Hiển thị kết quả xử lý
```

## UC08 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Chọn kỹ năng và phạm vi") --> B("Lọc nhóm câu, Task hoặc Part") --> Q{"Có phần phù hợp?"}
  Q -->|"Có"| L("Mở lượt luyện theo phần đã chọn")
  Q -->|"Không"| R("Đề nghị thay đổi bộ lọc")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC08 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn kỹ năng và dạng bài
    P1->>P2: Tra phạm vi luyện tập
    P2->>P3: Tìm nhóm câu, Task hoặc Part
    P3-->>P2: Các phần khả dụng
    P2-->>P1: Danh sách phù hợp
  alt Có phần luyện
    P1-->>P0: Hiển thị danh sách
    P0->>P1: Chọn phần và bắt đầu
    P1->>P2: Tạo lượt luyện riêng
    P2->>P3: Lưu phạm vi đã chọn
    P3-->>P2: Mã lượt và nội dung
    P2-->>P1: Trả đề luyện
    P1-->>P0: Hiện bài theo phạm vi
    P0->>P1: Làm và nộp phần đã chọn
    P1->>P2: Gửi kết quả luyện tập
    P2->>P3: Chốt lượt theo phạm vi
    P3-->>P2: Đã lưu kết quả
    P2-->>P1: Trả trạng thái hoàn thành
    P1-->>P0: Xem kết quả theo phần
  else Không có kết quả
    P1-->>P0: Gợi ý đổi bộ lọc
  end
```

## UC09 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở kết quả Nghe hoặc Đọc") --> B("Kiểm tra quyền xem bài đã nộp") --> Q{"Được xem lời giải?"}
  Q -->|"Có"| L("Hiện câu đúng, lời giải và band nếu đủ")
  Q -->|"Không"| R("Không cung cấp đáp án")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC09 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở kết quả Nghe hoặc Đọc
    P1->>P2: Kiểm tra quyền xem bài đã nộp
    P2->>P3: Tra chủ bài và trạng thái nộp
    P3-->>P2: Dữ liệu kiểm tra
  alt Được xem lời giải
    P2->>P3: Đọc điểm và đáp án đúng phiên bản
    P3-->>P2: Số câu đúng và lời giải
    P2-->>P1: Số câu đúng và lời giải
    P1-->>P0: Hiện câu đúng, lời giải và band nếu đủ
  else Trường hợp khác
    P2-->>P1: Không cung cấp đáp án
    P1-->>P0: Không cung cấp đáp án
  end
```

## UC10 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Xác nhận nộp bài Viết hoặc Nói") --> B("Đối chiếu chủ bài và lượt được phép chốt") --> Q{"Đã hoàn thành trước đó?"}
  Q -->|"Đã chốt"| L("Giữ kết quả và hạn lần đầu")
  Q -->|"Chưa chốt"| R("Chốt nội dung và tính hạn 30 ngày")
  L --> M{" "}
  R --> M
  M --> Z("Hiện hạn bài và lựa chọn tải hoặc gửi chấm") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC10 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as Kho bài nộp
    P0->>P1: Hoàn tất bài và xác nhận
    P1->>P2: Gửi mã lượt cần chốt
    P2->>P3: Đọc chủ bài, trạng thái, nội dung
    P3-->>P2: Thông tin lượt làm
  alt Lượt mới hợp lệ
    P2->>P3: Chốt lượt và hạn 30 ngày
    P3-->>P2: Thời điểm và hạn gốc
    P2-->>P1: Trả trạng thái đã lưu
  else Lặp lại trên lượt đã chốt
    P2-->>P1: Trả lại kết quả lần đầu
  else Không đủ quyền hoặc sai dữ liệu
    P2-->>P1: Từ chối thao tác
  end
    P1-->>P0: Hiện trạng thái, chưa trừ lượt chấm
```

## UC11 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở bài trong lịch sử cá nhân") --> B("Kiểm tra quyền và phiếu chấm") --> Q{"Đã công bố?"}
  Q -->|"Có"| L("Hiện điểm và nhận xét theo tiêu chí")
  Q -->|"Không"| R("Hiện trạng thái yêu cầu")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC11 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở bài trong lịch sử cá nhân
    P1->>P2: Kiểm tra quyền và phiếu chấm
    P2->>P3: Đọc phiếu đã công bố của bài
    P3-->>P2: Điểm và nhận xét
  alt Đã công bố
    P2-->>P1: Điểm và nhận xét
    P1-->>P0: Hiện điểm và nhận xét theo tiêu chí
  else Trường hợp khác
    P2-->>P1: Hiện trạng thái yêu cầu
    P1-->>P0: Hiện trạng thái yêu cầu
  end
```

## UC12 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở bộ thẻ và bắt đầu phiên") --> B("Lật thẻ, tự đánh giá rồi kết thúc phiên") --> Q{"Ôn hết hoặc đủ ngưỡng?"}
  Q -->|"Đạt"| L("Tính một phiên cho mục tiêu")
  Q -->|"Chưa đạt"| R("Lưu số thẻ, chưa tính vào mục tiêu")
  L --> M{" "}
  R --> M
  M --> Z("Hiển thị số từ đã ôn") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC12 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn bộ thẻ
    P1->>P2: Mở phiên ôn tập
    P2->>P3: Tra tập thẻ đã chọn
    P3-->>P2: Danh sách thẻ
    P2-->>P1: Trả thẻ và ngưỡng tính phiên
  loop Với mỗi thẻ được ôn
    P1-->>P0: Hiển thị từ và nghĩa khi lật
    P0->>P1: Chọn Đã nhớ hoặc Chưa nhớ
    P1->>P2: Gửi tự đánh giá
    P2->>P3: Ghi nhận thẻ đã ôn
    P3-->>P2: Số thẻ khác nhau
    P2-->>P1: Cập nhật tiến độ
  end
    P0->>P1: Kết thúc phiên
    P1->>P2: Yêu cầu tổng kết
    P2->>P3: Lưu trạng thái đủ điều kiện
    P3-->>P2: Tổng số từ đã ôn
    P2-->>P1: Trả kết quả phiên
    P1-->>P0: Hiển thị tổng kết
```

## UC13 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở lịch sử và tiến độ học") --> B("Lọc các lượt Thi thật đủ kỹ năng") --> Q{"Có band hợp lệ?"}
  Q -->|"Có"| L("Tính trung bình các lượt đủ điều kiện")
  Q -->|"Không"| R("Để trống điểm trung bình")
  L --> M{" "}
  R --> M
  M --> Z("Hiện lịch sử và tiến độ học") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC13 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở lịch sử và tiến độ học
    P1->>P2: Lọc các lượt Thi thật đủ kỹ năng
    P2->>P3: Tổng hợp lượt REAL đủ kỹ năng
    P3-->>P2: Điểm và hai lần thi gần nhất
  alt Có band hợp lệ
    P2-->>P1: Điểm và hai lần thi gần nhất
    P1-->>P0: Tính trung bình các lượt đủ điều kiện
  else Trường hợp khác
    P2-->>P1: Để trống điểm trung bình
    P1-->>P0: Để trống điểm trung bình
  end
```

## UC14 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở tùy chọn giao diện") --> B("Áp dụng chủ đề sáng hoặc tối") --> Q{"Lưu cục bộ thành công?"}
  Q -->|"Có"| L("Dùng lại khi tải trang")
  Q -->|"Không"| R("Giữ chế độ cho lần dùng này")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC14 · Tuần tự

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

## UC15 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở hàng đợi cá nhân") --> B("Kiểm tra quyền và lọc theo giáo viên") --> Q{"Có bài được giao?"}
  Q -->|"Có"| L("Hiển thị bài theo kỹ năng")
  Q -->|"Không"| R("Hiện hàng đợi trống")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC15 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Giáo viên
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở hàng đợi cá nhân
    P1->>P2: Kiểm tra quyền và lọc theo giáo viên
    P2->>P3: Tìm các yêu cầu đã phân công
    P3-->>P2: Bài thuộc giáo viên
  alt Có bài được giao
    P2-->>P1: Bài thuộc giáo viên
    P1-->>P0: Hiển thị bài theo kỹ năng
  else Trường hợp khác
    P2-->>P1: Hiện hàng đợi trống
    P1-->>P0: Hiện hàng đợi trống
  end
```

## UC16 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở bài được giao và nhập nhận xét") --> B("Chọn thao tác trên phiếu chấm") --> Q{"Lựa chọn của giáo viên?"}
  Q -->|"Lưu nháp"| L("Lưu nháp, giữ nguyên tải chấm")
  Q -->|"Công bố"| R("Kiểm tra lại quyền, chốt phiếu hợp lệ")
  L --> M{" "}
  R --> M
  M --> Z("Cập nhật trạng thái trên hàng đợi") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC16 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Giáo viên
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở bài được giao
    P1->>P2: Yêu cầu xem bài
    P2->>P3: Kiểm tra phân công và trạng thái
    P3-->>P2: Bài được phép xem và tiêu chí
    P2-->>P1: Trả bài và phiếu chấm
    P1-->>P0: Hiện bài và gợi ý nếu có
    P0->>P1: Nhập điểm, nhận xét
  alt Lưu nháp
    P1->>P2: Gửi bản nháp
    P2->>P3: Kiểm tra quyền và lưu nháp
    P3-->>P2: Đã lưu, chưa công bố
    P2-->>P1: Xác nhận lưu nháp
  else Xác nhận công bố
    P1->>P2: Gửi phiếu hoàn chỉnh
    P2->>P3: Đối chiếu phân công và trạng thái
    P3-->>P2: Trạng thái mới nhất
  alt Còn quyền và phiếu hợp lệ
    P2->>P3: Chốt điểm và hạn mới 30 ngày
    P3-->>P2: Đã ghi kết quả công bố
    P2-->>P1: Xác nhận công bố
  else Bài bị hủy hoặc phiếu sai
    P2-->>P1: Từ chối công bố
  end
  end
    P1-->>P0: Cập nhật hàng đợi và trạng thái
```

## UC17 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở lịch sử và chọn bộ lọc") --> B("Tìm phiếu thuộc giáo viên đã công bố") --> Q{"Có kết quả?"}
  Q -->|"Có"| L("Hiển thị điểm và nhận xét")
  Q -->|"Không"| R("Hiện danh sách trống")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC17 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Giáo viên
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở lịch sử và chọn bộ lọc
    P1->>P2: Tìm phiếu thuộc giáo viên đã công bố
    P2->>P3: Lọc phiếu của giáo viên
    P3-->>P2: Các bài đã chấm
  alt Có kết quả
    P2-->>P1: Các bài đã chấm
    P1-->>P0: Hiển thị điểm và nhận xét
  else Trường hợp khác
    P2-->>P1: Hiện danh sách trống
    P1-->>P0: Hiện danh sách trống
  end
```

## UC18 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở trang điều phối chấm") --> B("Tổng hợp tải giáo viên và hạn chờ") --> Q{"Có yêu cầu phù hợp?"}
  Q -->|"Có"| L("Xem bài chờ và bài đã giao")
  Q -->|"Không"| R("Thông báo chưa có yêu cầu")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC18 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Quản lý
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở trang điều phối chấm
    P1->>P2: Tổng hợp tải giáo viên và hạn chờ
    P2->>P3: Tra trạng thái và tải giáo viên
    P3-->>P2: Số bài chờ và đã giao
  alt Có yêu cầu phù hợp
    P2-->>P1: Số bài chờ và đã giao
    P1-->>P0: Xem bài chờ và bài đã giao
  else Trường hợp khác
    P2-->>P1: Thông báo chưa có yêu cầu
    P1-->>P0: Thông báo chưa có yêu cầu
  end
```

## UC19 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Chọn tài khoản và thao tác") --> B("Kiểm tra quyền, ràng buộc và TOTP khi cần") --> Q{"Đủ điều kiện?"}
  Q -->|"Có"| L("Ghi thay đổi và nhật ký")
  Q -->|"Không"| R("Giữ nguyên tài khoản, nêu lý do")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC19 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Quản lý
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn tài khoản và thao tác
    P1->>P2: Gửi yêu cầu quản trị
    P2->>P3: Tra quyền và ràng buộc liên quan
    P3-->>P2: Vai trò, trạng thái và bài đang giao
  opt Thao tác cần xác thực bổ sung
    P2-->>P1: Yêu cầu xác minh TOTP
    P1-->>P0: Hiển thị ô nhập mã
    P0->>P1: Nhập mã xác thực
    P1->>P2: Gửi mã xác minh
  end
  alt Đủ quyền và thỏa điều kiện
    P2->>P3: Cập nhật tài khoản, ghi nhật ký
    P3-->>P2: Trạng thái mới
    P2-->>P1: Trả hồ sơ đã cập nhật
  else Vi phạm ràng buộc
    P2-->>P1: Từ chối và nêu lý do
  end
    P1-->>P0: Hiển thị kết quả thao tác
```

## UC20 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Chọn bản nháp kỹ năng và yêu cầu đăng") --> B("Kiểm tra cấu trúc, quy tắc chấm và tệp") --> Q{"Đủ điều kiện đăng?"}
  Q -->|"Có"| L("Công bố phiên bản đã kiểm tra")
  Q -->|"Không"| R("Giữ nháp và chỉ ra lỗi")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC20 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Quản lý
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn bản nháp kỹ năng và yêu cầu đăng
    P1->>P2: Kiểm tra cấu trúc, quy tắc chấm và tệp
    P2->>P3: Đọc bản nháp và điều kiện đăng
    P3-->>P2: Dữ liệu kiểm tra
  alt Đủ điều kiện đăng
    P2->>P3: Ghi phiên bản và trạng thái
    P3-->>P2: Phiên bản đã đăng
    P2-->>P1: Phiên bản đã đăng
    P1-->>P0: Công bố phiên bản đã kiểm tra
  else Trường hợp khác
    P2-->>P1: Giữ nháp và chỉ ra lỗi
    P1-->>P0: Giữ nháp và chỉ ra lỗi
  end
```

## UC21 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Soạn và yêu cầu đăng bài mẫu") --> B("Kiểm tra bản nháp và tệp đính kèm") --> Q{"Có thể công bố?"}
  Q -->|"Có"| L("Lưu phiên bản công khai mới")
  Q -->|"Không"| R("Giữ bản công khai trước đó")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC21 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Quản lý
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Soạn và yêu cầu đăng bài mẫu
    P1->>P2: Kiểm tra bản nháp và tệp đính kèm
    P2->>P3: Đọc phiên bản và tài nguyên
    P3-->>P2: Dữ liệu kiểm tra
  alt Có thể công bố
    P2->>P3: Cập nhật nội dung công bố
    P3-->>P2: Phiên bản mới
    P2-->>P1: Phiên bản mới
    P1-->>P0: Lưu phiên bản công khai mới
  else Trường hợp khác
    P2-->>P1: Giữ bản công khai trước đó
    P1-->>P0: Giữ bản công khai trước đó
  end
```

## UC22 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Chỉnh bộ từ hoặc mục từ") --> B("Kiểm tra cấu trúc nghĩa và dữ liệu trùng") --> Q{"Dữ liệu hợp lệ?"}
  Q -->|"Có"| L("Lưu mục từ và liên kết với bộ")
  Q -->|"Không"| R("Báo mục cần sửa")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC22 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Quản lý
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chỉnh bộ từ hoặc mục từ
    P1->>P2: Kiểm tra cấu trúc nghĩa và dữ liệu trùng
    P2->>P3: Tra mục từ hiện có
    P3-->>P2: Dữ liệu kiểm tra
  alt Dữ liệu hợp lệ
    P2->>P3: Ghi bộ từ cùng danh sách mục
    P3-->>P2: Bộ từ đã cập nhật
    P2-->>P1: Bộ từ đã cập nhật
    P1-->>P0: Lưu mục từ và liên kết với bộ
  else Trường hợp khác
    P2-->>P1: Báo mục cần sửa
    P1-->>P0: Báo mục cần sửa
  end
```

## UC23 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Chọn bảng tính và tệp kèm theo") --> B("Gọi UC24 để kiểm tra lô") --> Q{"Dữ liệu hợp lệ?"}
  Q -->|"Có"| L("Xem trước, xác nhận và ghi lô hợp lệ")
  Q -->|"Không"| R("Hiện lỗi theo vị trí, không ghi lô")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC23 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Quản lý
  participant P1 as Giao diện
  participant P2 as Kiểm tra UC24
  participant P3 as API nhập liệu
    P0->>P1: Chọn XLSX và tệp liên quan
    P1->>P2: Kiểm tra dữ liệu theo UC24
    P2-->>P1: Lỗi hoặc dữ liệu hợp lệ
  alt Có lỗi
    P1-->>P0: Chỉ ra dòng hoặc tệp cần sửa
  else Dữ liệu hợp lệ
    P1-->>P0: Hiện bản xem trước
    P0->>P1: Xác nhận nhập
    P1->>P3: Gửi lô kèm khóa yêu cầu
  alt Lô đã xử lý
    P3-->>P1: Trả biên nhận có sẵn
  else Lô mới hợp lệ
    P3-->>P1: Trả biên nhận sau giao dịch
  else Kiểm tra lại thất bại
    P3-->>P1: Từ chối ghi dữ liệu
  end
    P1-->>P0: Hiển thị kết quả nhập
  end
```

## UC24 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Nhận bảng tính và tệp từ UC23") --> B("Kiểm tra trường, quan hệ và tài nguyên") --> Q{"Phát hiện lỗi?"}
  Q -->|"Có"| L("Trả vị trí và mô tả lỗi về UC23")
  Q -->|"Không"| R("Trả dữ liệu xem trước về UC23")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC24 · Tuần tự

```mermaid
sequenceDiagram
  participant P0 as Luồng UC23
  participant P1 as Bộ kiểm tra
  participant P2 as Bộ đọc XLSX
  participant P3 as Quy tắc nhập
    P0->>P1: Chuyển bảng tính và các tệp
    P1->>P2: Đọc sheet và các cột
    P2-->>P1: Trả dòng dữ liệu
    P1->>P3: Đối chiếu trường, quan hệ và tệp
    P3-->>P1: Các lỗi theo vị trí
  alt Có lỗi
    P1-->>P0: Trả danh sách lỗi cho UC23
  else Dữ liệu hợp lệ
    P1-->>P0: Trả dữ liệu để xem trước
  end
```

## UC25 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở trang thống kê quản trị") --> B("Kiểm tra vai trò và phạm vi truy cập") --> Q{"Có quyền quản lý?"}
  Q -->|"Có"| L("Tổng hợp tài khoản, bài và yêu cầu")
  Q -->|"Không"| R("Từ chối truy cập")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC25 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Quản lý
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở trang thống kê quản trị
    P1->>P2: Kiểm tra vai trò và phạm vi truy cập
    P2->>P3: Đối chiếu tài khoản và vai trò
    P3-->>P2: Dữ liệu kiểm tra
  alt Có quyền quản lý
    P2->>P3: Tổng hợp số liệu theo nhóm
    P3-->>P2: Số liệu hệ thống
    P2-->>P1: Số liệu hệ thống
    P1-->>P0: Tổng hợp tài khoản, bài và yêu cầu
  else Trường hợp khác
    P2-->>P1: Từ chối truy cập
    P1-->>P0: Từ chối truy cập
  end
```

## UC26 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Gửi email khôi phục và nhận hướng dẫn") --> B("Mở liên kết và nhập mật khẩu mới") --> Q{"Mã và mật khẩu hợp lệ?"}
  Q -->|"Có"| L("Đổi mật khẩu và đăng nhập lại")
  Q -->|"Không"| R("Yêu cầu sửa hoặc gửi lại liên kết")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC26 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người dùng
  participant P1 as Giao diện
  participant P2 as API xác thực
  participant P3 as Supabase Auth
    P0->>P1: Nhập email khôi phục
    P1->>P2: Gửi yêu cầu đặt lại
    P2->>P3: Yêu cầu gửi liên kết
    P3-->>P2: Kết quả tiếp nhận
    P2-->>P1: Phản hồi chung
    P1-->>P0: Nhắc kiểm tra email
    P0->>P1: Mở liên kết và nhập mật khẩu mới
    P1->>P2: Gửi mã và mật khẩu mới
    P2->>P3: Xác minh mã khôi phục
    P3-->>P2: Kết quả xác minh
  alt Mã và mật khẩu hợp lệ
    P2->>P3: Đổi mật khẩu, thu hồi phiên
    P3-->>P2: Đã cập nhật
    P2-->>P1: Xác nhận thành công
    P1-->>P0: Mời đăng nhập lại
  else Mã hết hạn hoặc dữ liệu sai
    P2-->>P1: Trả lỗi
    P1-->>P0: Hướng dẫn thử lại
  end
```

## UC27 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Lọc thư viện và xem chi tiết đề") --> B("Chọn làm bài từ đề công khai") --> Q{"Có phiên người học?"}
  Q -->|"Có"| L("Chuyển đến UC07")
  Q -->|"Không"| R("Mời đăng nhập")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC27 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người xem
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở thư viện và lọc đề
    P1->>P2: Tra nội dung công khai
    P2->>P3: Lọc bộ đề và kỹ năng đã đăng
    P3-->>P2: Thông tin công khai
    P2-->>P1: Trả danh sách
    P1-->>P0: Hiển thị bộ đề
    P0->>P1: Chọn đề và yêu cầu làm bài
  alt Khách chưa có phiên
    P1-->>P0: Mời đăng nhập
  else Người học có phiên
    P1-->>P0: Chuyển đến bước chọn bài UC07
  end
```

## UC28 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Chọn bộ từ hoặc nhập từ khóa") --> B("Tra các mục từ công khai") --> Q{"Có từ phù hợp?"}
  Q -->|"Có"| L("Xem nghĩa, phiên âm và ví dụ")
  Q -->|"Không"| R("Đề nghị đổi từ khóa")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC28 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người xem
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn bộ từ hoặc nhập từ khóa
    P1->>P2: Tra các mục từ công khai
    P2->>P3: Lọc mục từ theo bộ và từ khóa
    P3-->>P2: Các mục từ phù hợp
  alt Có từ phù hợp
    P2-->>P1: Các mục từ phù hợp
    P1-->>P0: Xem nghĩa, phiên âm và ví dụ
  else Trường hợp khác
    P2-->>P1: Đề nghị đổi từ khóa
    P1-->>P0: Đề nghị đổi từ khóa
  end
```

## UC29 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Chọn một mục từ") --> B("Kiểm tra quyền và trạng thái yêu thích") --> Q{"Thao tác đã chọn?"}
  Q -->|"Thêm"| L("Lưu liên kết người học và mục từ")
  Q -->|"Bỏ"| R("Xóa liên kết, giữ ghi chú")
  L --> M{" "}
  R --> M
  M --> Z("Cập nhật danh sách yêu thích") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC29 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn thao tác yêu thích
    P1->>P2: Gửi mã mục từ và lựa chọn
    P2->>P3: Kiểm tra tài khoản và mục từ
    P3-->>P2: Trạng thái mục từ
  alt Thêm yêu thích
    P2->>P3: Ghi liên kết không trùng
    P3-->>P2: Đã lưu
  else Bỏ yêu thích
    P2->>P3: Bỏ liên kết, giữ ghi chú
    P3-->>P2: Đã bỏ
  end
    P2-->>P1: Trả trạng thái mới
    P1-->>P0: Cập nhật danh sách
```

## UC30 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở mục từ và chỉnh ghi chú") --> B("Kiểm tra chủ sở hữu và nội dung") --> Q{"Đủ điều kiện lưu?"}
  Q -->|"Có"| L("Lưu ghi chú riêng của người học")
  Q -->|"Không"| R("Giữ nội dung nhập và báo lỗi")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC30 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở mục từ và chỉnh ghi chú
    P1->>P2: Kiểm tra chủ sở hữu và nội dung
    P2->>P3: Kiểm tra chủ ghi chú và từ
    P3-->>P2: Dữ liệu kiểm tra
  alt Đủ điều kiện lưu
    P2->>P3: Ghi chú theo người học và từ
    P3-->>P2: Nội dung đã lưu
    P2-->>P1: Nội dung đã lưu
    P1-->>P0: Lưu ghi chú riêng của người học
  else Trường hợp khác
    P2-->>P1: Giữ nội dung nhập và báo lỗi
    P1-->>P0: Giữ nội dung nhập và báo lỗi
  end
```

## UC31 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Nhập band và số phiên mục tiêu") --> B("Kiểm tra giới hạn từng giá trị") --> Q{"Mục tiêu hợp lệ?"}
  Q -->|"Có"| L("Lưu mốc mới và cập nhật tiến độ")
  Q -->|"Không"| R("Đánh dấu ô cần sửa")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC31 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Nhập band và số phiên mục tiêu
    P1->>P2: Kiểm tra giới hạn từng giá trị
    P2->>P3: Tra hồ sơ và giới hạn mục tiêu
    P3-->>P2: Dữ liệu kiểm tra
  alt Mục tiêu hợp lệ
    P2->>P3: Thêm mục tiêu theo thời điểm
    P3-->>P2: Mục tiêu hiện hành
    P2-->>P1: Mục tiêu hiện hành
    P1-->>P0: Lưu mốc mới và cập nhật tiến độ
  else Trường hợp khác
    P2-->>P1: Đánh dấu ô cần sửa
    P1-->>P0: Đánh dấu ô cần sửa
  end
```

## UC32 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở trang và hiện câu theo mốc 5 phút") --> B("Đến mốc mới hoặc quay lại thẻ") --> Q{"Khoảng thời gian đã đổi?"}
  Q -->|"Có"| L("Chọn lại thông điệp theo đồng hồ")
  Q -->|"Không"| R("Giữ câu đang hiển thị")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC32 · Tuần tự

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

## UC33 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Yêu cầu tải bài đã lưu") --> B("Xác nhận chủ bài và hạn còn hiệu lực") --> Q{"Loại bài cần tải?"}
  Q -->|"Writing"| L("Lấy văn bản để trình duyệt tạo DOCX")
  Q -->|"Speaking"| R("Cấp quyền tải âm thanh có hạn")
  L --> M{" "}
  R --> M
  M --> Z("Trình duyệt thực hiện tải xuống") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC33 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as Kho bài nộp
    P0->>P1: Chọn tải bài
    P1->>P2: Xin tải theo mã lượt
    P2->>P3: Kiểm tra chủ bài và hạn hiệu lực
    P3-->>P2: Quyền và trạng thái nội dung
  alt Writing còn quyền tải
    P2->>P3: Đọc văn bản các Task
    P3-->>P2: Nội dung đã lưu
    P2-->>P1: Trả văn bản các Task
    P1-->>P0: Tạo và tải tệp DOCX
  else Speaking còn quyền tải
    P2->>P3: Lấy tham chiếu bản ghi
    P3-->>P2: Thông tin bản ghi
    P2-->>P1: Cấp quyền tải có thời hạn
    P1-->>P0: Tải bản ghi âm
  else Không đủ quyền hoặc hết hạn
    P2-->>P1: Từ chối tải
    P1-->>P0: Báo không thể tải
  end
```

## UC34 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Chọn bài và xác nhận hình thức chấm") --> B("Xác nhận bài và lượt đủ điều kiện") --> Q{"Hình thức đã xác nhận?"}
  Q -->|"AI"| L("Dùng lượt và tạo tác vụ, giữ hạn gốc")
  Q -->|"Giáo viên"| R("Dùng lượt, giữ bài và chờ phân công tối đa 72 giờ")
  L --> M{" "}
  R --> M
  M --> Z("Theo dõi trạng thái trong lịch sử") --> F((( )))
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC34 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn AI hoặc Giáo viên
    P1-->>P0: Hiện lượt và yêu cầu xác nhận
    P0->>P1: Xác nhận dùng lượt
    P1->>P2: Gửi mã bài và lựa chọn
    P2->>P3: Kiểm tra chủ bài, hạn và yêu cầu
    P3-->>P2: Trạng thái và số lượt còn lại
  alt Yêu cầu AI mới hợp lệ
    P2->>P3: Ghi lượt cùng tác vụ AI
    P3-->>P2: Mã tác vụ và hạn gốc
    P2-->>P1: Trả trạng thái chờ AI
  else Yêu cầu Giáo viên mới hợp lệ
    P2->>P3: Ghi lượt, giữ bài và tạo yêu cầu
    P3-->>P2: Mã yêu cầu và hạn phân công
    P2-->>P1: Trả trạng thái phân công
  else Gửi lặp hoặc không hợp lệ
    P2-->>P1: Trả trạng thái, không trừ thêm
  end
    P1-->>P0: Hiển thị trạng thái trong lịch sử
```

## UC35 · Hoạt động

```mermaid
flowchart TD
  I(( )) --> A("Mở hộp thông báo") --> B("Lọc theo người nhận và thời gian") --> Q{"Có thông báo?"}
  Q -->|"Có"| L("Chọn đọc và kiểm tra quyền khi mở đích")
  Q -->|"Không"| R("Hiện danh sách trống")
  L --> F((( )))
  R --> F
  style Q fill:#fff4dc,stroke:#98600B
  style L fill:#E4F5F0,stroke:#096960
```

## UC35 · Tuần tự

```mermaid
sequenceDiagram
  actor P0 as Người dùng
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở hộp thông báo
    P1->>P2: Tải thông báo của phiên
    P2->>P3: Lọc theo người nhận
    P3-->>P2: Danh sách và mốc đọc
    P2-->>P1: Thông báo mới nhất trước
    P1-->>P0: Hiện trạng thái đã đọc
  opt Chọn một thông báo
    P0->>P1: Chọn xem chi tiết
    P1->>P2: Đánh dấu đã đọc
    P2->>P3: Cập nhật đúng người nhận
    P3-->>P2: Kết quả ghi
    P2-->>P1: Trả trạng thái
    P1-->>P0: Mở đích sau khi kiểm tra quyền
  end
```
