# IELTSpace — Mã nguồn sơ đồ

Mỗi khối dưới đây là một sơ đồ độc lập. Trong draw.io, chọn Arrange → Insert → Mermaid rồi dán phần mã bên trong một khối. Chọn Diagram nếu muốn sửa từng hình. Bản .drawio đã căn chỉnh thủ công theo nhóm nên bố cục tự động khi nhập lại có thể khác. Các trang ER đi từ bảng được tham chiếu tới bảng mang khóa ngoại. auth_users là auth.users của Supabase.

## 1.1 · Cấu trúc nội dung

```mermaid
flowchart TD
  P0["Danh mục và bộ đề"]
  P1["Đề thi"]
  P0 --> P1
  P2["Phiên bản kỹ năng"]
  P1 --> P2
  P2 --> t00["Listening và Reading"]
  t00 --> t01["Section hoặc Passage"]
  t01 --> t02["Nhóm câu và câu hỏi"]
  t02 --> t03["Đáp án và lời giải"]
  P2 --> t10["Writing và Speaking"]
  t10 --> t11["Task hoặc Part"]
  t11 --> t12["Bài viết hoặc bản ghi"]
  t12 --> t13["Phiếu chấm theo tiêu chí"]

```

## 3.1 · Kiến trúc hệ thống

```mermaid
flowchart TD
  N0["Trình duyệt<br/>React 18 và Vite 5"]
  N1["API Express<br/>Xác thực và phân quyền"]
  N2["Dịch vụ nghiệp vụ<br/>Đề thi, lượt làm, chấm bài và tiến độ"]
  N3["Supabase Auth"]
  N4["PostgreSQL<br/>Prisma và SQL"]
  N5["Kho tệp<br/>Storage và R2"]
  N6["Tác vụ nền<br/>Phân công và AI"]
  N0 --> N1
  N1 --> N2
  N1 --> N3
  N2 --> N4
  N2 --> N5
  N2 --> N6

```

## 3.2 · Tác nhân và chức năng

```mermaid
flowchart LR
  a0["Khách"] --- b00(["Giới thiệu, đề và bài mẫu"])
  a0["Khách"] --- b01(["Đăng ký và khôi phục tài khoản"])
  a1["Người học"] --- b10(["Làm đề và luyện từng phần"])
  a1["Người học"] --- b11(["Xem kết quả và yêu cầu chấm"])
  a1["Người học"] --- b12(["Ôn từ vựng và theo dõi tiến độ"])
  a2["Giáo viên"] --- b20(["Xem hàng đợi được giao"])
  a2["Giáo viên"] --- b21(["Chấm bài và tra lịch sử"])
  a3["Quản lý"] --- b30(["Quản lý tài khoản và điều phối"])
  a3["Quản lý"] --- b31(["Quản lý nội dung và thống kê"])

```

## UC01 · Hoạt động — Đăng nhập

```mermaid
flowchart TD
  I(( )) --> A("Nhập email và mật khẩu") --> B("Xác thực qua Supabase Auth") --> Q{"Hồ sơ hoạt động?"}
  Q -->|Có| S("Tạo phiên và điều hướng theo vai trò") --> F((( )))
  Q -->|Không| E("Từ chối đăng nhập") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC01 · Tuần tự — Đăng nhập

```mermaid
sequenceDiagram
  actor P0 as Người dùng
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as Auth và hồ sơ
    P0->>P1: Nhập email và mật khẩu
    P1->>P2: Xác thực qua Supabase Auth
  alt Hồ sơ hoạt động
    P2->>P3: Tra hồ sơ qua auth_user_id
    P3-->>P2: Vai trò và trạng thái
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Tạo phiên và điều hướng theo vai trò
  else Trường hợp khác
    P2-->>P1: Từ chối đăng nhập
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC02 · Hoạt động — Đăng xuất

```mermaid
flowchart TD
  I(( )) --> A("Chọn đăng xuất") --> B("Dừng lịch làm mới phiên") --> Q{"Còn phiên máy chủ?"}
  Q -->|Có| S("Thu hồi phiên và về trang đăng nhập") --> F((( )))
  Q -->|Không| E("Xóa phiên cục bộ") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC02 · Tuần tự — Đăng xuất

```mermaid
sequenceDiagram
  actor P0 as Người dùng
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as Supabase Auth
    P0->>P1: Chọn đăng xuất
    P1->>P2: Dừng lịch làm mới phiên
  alt Còn phiên máy chủ
    P2->>P3: Kết thúc phiên hiện tại
    P3-->>P2: Kết quả thu hồi
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Thu hồi phiên và về trang đăng nhập
  else Trường hợp khác
    P2-->>P1: Xóa phiên cục bộ
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC03 · Hoạt động — Xem trang giới thiệu

```mermaid
flowchart TD
  I(( )) --> A("Mở trang giới thiệu") --> B("Tải dữ liệu công khai") --> Q{"Có nội dung?"}
  Q -->|Có| S("Giới thiệu đề, từ vựng và bài mẫu") --> F((( )))
  Q -->|Không| E("Hiện trạng thái trống") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC03 · Tuần tự — Xem trang giới thiệu

```mermaid
sequenceDiagram
  actor P0 as Khách
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở trang giới thiệu
    P1->>P2: Tải dữ liệu công khai
  alt Có nội dung
    P2->>P3: Lọc nội dung đã công bố
    P3-->>P2: Danh sách công khai
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Giới thiệu đề, từ vựng và bài mẫu
  else Trường hợp khác
    P2-->>P1: Hiện trạng thái trống
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC04 · Hoạt động — Đăng ký tài khoản

```mermaid
flowchart TD
  I(( )) --> A("Nhập họ tên, email và mật khẩu") --> B("Kiểm tra dữ liệu đăng ký") --> Q{"Dữ liệu hợp lệ?"}
  Q -->|Có| S("Gửi hướng dẫn xác minh email") --> F((( )))
  Q -->|Không| E("Báo lỗi nhập liệu") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC04 · Tuần tự — Đăng ký tài khoản

```mermaid
sequenceDiagram
  actor P0 as Khách
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as Supabase Auth
    P0->>P1: Nhập họ tên, email và mật khẩu
    P1->>P2: Kiểm tra dữ liệu đăng ký
  alt Dữ liệu hợp lệ
    P2->>P3: Đăng ký tài khoản người học
    P3-->>P2: Trạng thái tiếp nhận
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Gửi hướng dẫn xác minh email
  else Trường hợp khác
    P2-->>P1: Báo lỗi nhập liệu
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC05 · Hoạt động — Xem bài mẫu

```mermaid
flowchart TD
  I(( )) --> A("Chọn kỹ năng và chủ đề") --> B("Tìm bài mẫu đã công bố") --> Q{"Bài còn hiển thị?"}
  Q -->|Có| S("Đọc bài mẫu hoặc nghe bản ghi") --> F((( )))
  Q -->|Không| E("Báo bài không khả dụng") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC05 · Tuần tự — Xem bài mẫu

```mermaid
sequenceDiagram
  actor P0 as Người xem
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn kỹ năng và chủ đề
    P1->>P2: Tìm bài mẫu đã công bố
  alt Bài còn hiển thị
    P2->>P3: Lấy phiên bản công khai
    P3-->>P2: Nội dung và tệp liên quan
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Đọc bài mẫu hoặc nghe bản ghi
  else Trường hợp khác
    P2-->>P1: Báo bài không khả dụng
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC06 · Hoạt động — Quản lý thông tin cá nhân

```mermaid
flowchart TD
  I(( )) --> A("Mở hồ sơ và chỉnh thông tin") --> B("Kiểm tra phiên và trường thay đổi") --> Q{"Cho phép cập nhật?"}
  Q -->|Có| S("Lưu và hiển thị hồ sơ mới") --> F((( )))
  Q -->|Không| E("Giữ dữ liệu cũ, báo lỗi") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC06 · Tuần tự — Quản lý thông tin cá nhân

```mermaid
sequenceDiagram
  actor P0 as Người dùng
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở hồ sơ và chỉnh thông tin
    P1->>P2: Kiểm tra phiên và trường thay đổi
  alt Cho phép cập nhật
    P2->>P3: Cập nhật hồ sơ của chủ phiên
    P3-->>P2: Hồ sơ sau khi lưu
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Lưu và hiển thị hồ sơ mới
  else Trường hợp khác
    P2-->>P1: Giữ dữ liệu cũ, báo lỗi
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC07 · Hoạt động — Làm bài kiểm tra

```mermaid
flowchart TD
  I(( )) --> A("Chọn kỹ năng và chế độ") --> B("Tạo lượt trên phiên bản được phép") --> Q{"Có đáp án chuẩn?"}
  Q -->|Có| L("Nộp bài Nghe hoặc Đọc") --> Z("Xem kết quả và lịch sử")
  Q -->|Không| R("Nộp bài Viết hoặc Nói") --> Z
  Z --> F((( )))
```

## UC07 · Tuần tự — Làm bài kiểm tra

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn đề, kỹ năng và chế độ
    P1->>P2: Kiểm tra phiên bản và lượt đang làm
  alt Có thể bắt đầu
    P2->>P3: Tạo hoặc đọc lượt đúng phiên bản
    P3-->>P2: Nội dung thi đã ẩn đáp án
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Mở lượt thi, nhận câu trả lời và nộp bài
  else Trường hợp khác
    P2-->>P1: Hiện lý do chưa mở đề
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC08 · Hoạt động — Luyện tập theo dạng câu hỏi

```mermaid
flowchart TD
  I(( )) --> A("Chọn dạng câu, Task hoặc Part") --> B("Xác định phạm vi luyện tập") --> Q{"Còn nội dung phù hợp?"}
  Q -->|Có| S("Làm và nộp phần đã chọn") --> F((( )))
  Q -->|Không| E("Đề nghị chọn phần khác") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC08 · Tuần tự — Luyện tập theo dạng câu hỏi

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn dạng câu, Task hoặc Part
    P1->>P2: Xác định phạm vi luyện tập
  alt Còn nội dung phù hợp
    P2->>P3: Ghi phạm vi vào lượt luyện
    P3-->>P2: Câu hỏi trong phạm vi
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Làm và nộp phần đã chọn
  else Trường hợp khác
    P2-->>P1: Đề nghị chọn phần khác
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC09 · Hoạt động — Xem kết quả và lời giải

```mermaid
flowchart TD
  I(( )) --> A("Mở kết quả Nghe hoặc Đọc") --> B("Kiểm tra chủ bài và trạng thái nộp") --> Q{"Được xem lời giải?"}
  Q -->|Có| S("Đối chiếu câu trả lời và lời giải") --> F((( )))
  Q -->|Không| E("Không trả đáp án") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC09 · Tuần tự — Xem kết quả và lời giải

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở kết quả Nghe hoặc Đọc
    P1->>P2: Kiểm tra chủ bài và trạng thái nộp
  alt Được xem lời giải
    P2->>P3: Đọc điểm và đáp án đúng phiên bản
    P3-->>P2: Số câu đúng và lời giải
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Đối chiếu câu trả lời và lời giải
  else Trường hợp khác
    P2-->>P1: Không trả đáp án
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC10 · Hoạt động — Hoàn thành và lưu bài Writing/Speaking

```mermaid
flowchart TD
  I(( )) --> A("Xác nhận hoàn thành bài") --> B("Kiểm tra chủ bài và trạng thái") --> Q{"Đã chốt lượt?"}
  Q -->|Có| L("Trả kết quả lần nộp trước") --> Z("Hiện hạn bài, không trừ lượt")
  Q -->|Không| R("Lưu bài và tính hạn 30 ngày") --> Z
  Z --> F((( )))
```

## UC10 · Tuần tự — Hoàn thành và lưu bài Writing/Speaking

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as Kho bài nộp
    P0->>P1: Hoàn tất bài viết hoặc ghi âm
    P1->>P2: Kiểm tra nội dung và lượt làm
  alt Đủ điều kiện nộp
    P2->>P3: Chốt lượt và ghi hạn nội dung
    P3-->>P2: Trạng thái và hạn gốc
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Lưu bài 30 ngày, giữ nguyên lượt chấm
  else Trường hợp khác
    P2-->>P1: Báo phần cần kiểm tra
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC11 · Hoạt động — Xem nhận xét của Giáo viên

```mermaid
flowchart TD
  I(( )) --> A("Mở bài đã gửi Giáo viên") --> B("Kiểm tra quyền xem phiếu chấm") --> Q{"Đã công bố?"}
  Q -->|Có| S("Xem điểm và nhận xét từng tiêu chí") --> F((( )))
  Q -->|Không| E("Hiện trạng thái xử lý") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC11 · Tuần tự — Xem nhận xét của Giáo viên

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở bài đã gửi Giáo viên
    P1->>P2: Kiểm tra quyền xem phiếu chấm
  alt Đã công bố
    P2->>P3: Đọc phiếu đã công bố của bài
    P3-->>P2: Điểm và nhận xét
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Xem điểm và nhận xét từng tiêu chí
  else Trường hợp khác
    P2-->>P1: Hiện trạng thái xử lý
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC12 · Hoạt động — Ôn tập từ vựng bằng flashcard

```mermaid
flowchart TD
  I(( )) --> A("Mở bộ thẻ và lật thẻ") --> B("Tự đánh giá từng từ") --> Q{"Đủ số thẻ quy định?"}
  Q -->|Có| S("Ghi nhận phiên ôn hợp lệ") --> F((( )))
  Q -->|Không| E("Giữ trạng thái chưa đủ") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC12 · Tuần tự — Ôn tập từ vựng bằng flashcard

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở bộ thẻ và lật thẻ
    P1->>P2: Tự đánh giá từng từ
  alt Đủ số thẻ quy định
    P2->>P3: Lưu tự đánh giá và tổng số thẻ
    P3-->>P2: Trạng thái phiên ôn
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Ghi nhận phiên ôn hợp lệ
  else Trường hợp khác
    P2-->>P1: Giữ trạng thái chưa đủ
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC13 · Hoạt động — Xem lịch sử và thống kê

```mermaid
flowchart TD
  I(( )) --> A("Mở lịch sử học tập") --> B("Phân loại lượt thi và luyện tập") --> Q{"Có bài đủ điều kiện?"}
  Q -->|Có| S("Xem band trung bình theo kỹ năng") --> F((( )))
  Q -->|Không| E("Để trống band trung bình") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC13 · Tuần tự — Xem lịch sử và thống kê

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở lịch sử học tập
    P1->>P2: Phân loại lượt thi và luyện tập
  alt Có bài đủ điều kiện
    P2->>P3: Tổng hợp lượt REAL đủ kỹ năng
    P3-->>P2: Điểm và hai lần thi gần nhất
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Xem band trung bình theo kỹ năng
  else Trường hợp khác
    P2-->>P1: Để trống band trung bình
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC14 · Hoạt động — Tùy chỉnh giao diện

```mermaid
flowchart TD
  I(( )) --> A("Mở tùy chọn giao diện") --> B("Chọn chế độ sáng hoặc tối") --> Q{"Lưu được trên máy?"}
  Q -->|Có| S("Dùng lại giao diện khi tải trang") --> F((( )))
  Q -->|Không| E("Áp dụng cho phiên này") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC14 · Tuần tự — Tùy chỉnh giao diện

```mermaid
sequenceDiagram
  actor P0 as Người dùng
  participant P1 as Giao diện
  participant P2 as Quản lý giao diện
  participant P3 as Bộ nhớ web
    P0->>P1: Mở tùy chọn giao diện
    P1->>P2: Chọn chế độ sáng hoặc tối
  alt Lưu được trên máy
    P2->>P3: Ghi lựa chọn giao diện
    P3-->>P2: Chế độ đã lưu
    P2-->>P1: Trả kết quả
    P1-->>P0: Dùng lại giao diện khi tải trang
  else Trường hợp khác
    P2-->>P1: Áp dụng cho phiên này
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC15 · Hoạt động — Xem hàng đợi bài chờ chấm

```mermaid
flowchart TD
  I(( )) --> A("Mở hàng đợi chấm") --> B("Lọc bài theo người được giao") --> Q{"Có bài được giao?"}
  Q -->|Có| S("Xem danh sách theo kỹ năng") --> F((( )))
  Q -->|Không| E("Hiện hàng đợi trống") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC15 · Tuần tự — Xem hàng đợi bài chờ chấm

```mermaid
sequenceDiagram
  actor P0 as Giáo viên
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở hàng đợi chấm
    P1->>P2: Lọc bài theo người được giao
  alt Có bài được giao
    P2->>P3: Tìm các yêu cầu đã phân công
    P3-->>P2: Bài thuộc giáo viên
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Xem danh sách theo kỹ năng
  else Trường hợp khác
    P2-->>P1: Hiện hàng đợi trống
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC16 · Hoạt động — Chấm bài Writing/Speaking

```mermaid
flowchart TD
  I(( )) --> A("Mở bài được phân công") --> B("Đọc bài hoặc nghe bản ghi") --> Q{"Công bố ngay?"}
  Q -->|Có| L("Kiểm tra và chốt phiếu điểm") --> Z("Cập nhật hàng đợi của giáo viên")
  Q -->|Không| R("Lưu nháp theo tiêu chí") --> Z
  Z --> F((( )))
```

## UC16 · Tuần tự — Chấm bài Writing/Speaking

```mermaid
sequenceDiagram
  actor P0 as Giáo viên
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở bài và nhập điểm theo tiêu chí
    P1->>P2: Kiểm tra phân công và phiếu chấm
  alt Đủ điều kiện công bố
    P2->>P3: Chốt phiếu, điểm và hạn nội dung
    P3-->>P2: Phiếu đã công bố
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Công bố, đặt lại hạn 30 ngày
  else Trường hợp khác
    P2-->>P1: Báo lỗi và giữ nháp
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC17 · Hoạt động — Xem lịch sử bài đã chấm

```mermaid
flowchart TD
  I(( )) --> A("Chọn bộ lọc lịch sử") --> B("Tra các phiếu đã công bố") --> Q{"Có phiếu phù hợp?"}
  Q -->|Có| S("Xem lại điểm và nhận xét đã gửi") --> F((( )))
  Q -->|Không| E("Hiện danh sách trống") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC17 · Tuần tự — Xem lịch sử bài đã chấm

```mermaid
sequenceDiagram
  actor P0 as Giáo viên
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn bộ lọc lịch sử
    P1->>P2: Tra các phiếu đã công bố
  alt Có phiếu phù hợp
    P2->>P3: Lọc phiếu của giáo viên
    P3-->>P2: Các bài đã chấm
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Xem lại điểm và nhận xét đã gửi
  else Trường hợp khác
    P2-->>P1: Hiện danh sách trống
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC18 · Hoạt động — Theo dõi hoạt động hỗ trợ chấm bài

```mermaid
flowchart TD
  I(( )) --> A("Mở màn hình điều phối chấm") --> B("Tổng hợp tải theo kỹ năng") --> Q{"Có yêu cầu phù hợp?"}
  Q -->|Có| S("Xem phân công và hạn chờ") --> F((( )))
  Q -->|Không| E("Hiện trạng thái trống") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC18 · Tuần tự — Theo dõi hoạt động hỗ trợ chấm bài

```mermaid
sequenceDiagram
  actor P0 as Quản lý
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở màn hình điều phối chấm
    P1->>P2: Tổng hợp tải theo kỹ năng
  alt Có yêu cầu phù hợp
    P2->>P3: Tra trạng thái và tải giáo viên
    P3-->>P2: Số bài chờ và đã giao
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Xem phân công và hạn chờ
  else Trường hợp khác
    P2-->>P1: Hiện trạng thái trống
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC19 · Hoạt động — Quản lý người dùng

```mermaid
flowchart TD
  I(( )) --> A("Chọn tài khoản và thao tác") --> B("Kiểm tra quyền và ràng buộc tài khoản") --> Q{"Được phép thay đổi?"}
  Q -->|Có| S("Cập nhật trạng thái và quyền") --> F((( )))
  Q -->|Không| E("Từ chối và nêu lý do") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC19 · Tuần tự — Quản lý người dùng

```mermaid
sequenceDiagram
  actor P0 as Quản lý
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn tài khoản và thao tác
    P1->>P2: Kiểm tra quyền và ràng buộc tài khoản
  alt Được phép thay đổi
    P2->>P3: Ghi thay đổi và nhật ký
    P3-->>P2: Trạng thái tài khoản
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Cập nhật trạng thái và quyền
  else Trường hợp khác
    P2-->>P1: Từ chối và nêu lý do
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC20 · Hoạt động — Quản lý Bộ đề và Đề thi

```mermaid
flowchart TD
  I(( )) --> A("Chỉnh bản nháp của kỹ năng") --> B("Kiểm tra cấu trúc và tài nguyên") --> Q{"Đủ điều kiện đăng?"}
  Q -->|Có| S("Công bố phiên bản kỹ năng") --> F((( )))
  Q -->|Không| E("Giữ nháp và nêu lỗi") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC20 · Tuần tự — Quản lý Bộ đề và Đề thi

```mermaid
sequenceDiagram
  actor P0 as Quản lý
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chỉnh bản nháp của kỹ năng
    P1->>P2: Kiểm tra cấu trúc và tài nguyên
  alt Đủ điều kiện đăng
    P2->>P3: Ghi phiên bản và trạng thái
    P3-->>P2: Phiên bản đã đăng
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Công bố phiên bản kỹ năng
  else Trường hợp khác
    P2-->>P1: Giữ nháp và nêu lỗi
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC21 · Hoạt động — Quản lý bài mẫu

```mermaid
flowchart TD
  I(( )) --> A("Soạn bài mẫu Viết hoặc Nói") --> B("Kiểm tra phiên bản nháp và tệp") --> Q{"Có thể công bố?"}
  Q -->|Có| S("Đăng nội dung và tệp hợp lệ") --> F((( )))
  Q -->|Không| E("Giữ bản công khai cũ") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC21 · Tuần tự — Quản lý bài mẫu

```mermaid
sequenceDiagram
  actor P0 as Quản lý
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Soạn bài mẫu Viết hoặc Nói
    P1->>P2: Kiểm tra phiên bản nháp và tệp
  alt Có thể công bố
    P2->>P3: Cập nhật nội dung công bố
    P3-->>P2: Phiên bản mới
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Đăng nội dung và tệp hợp lệ
  else Trường hợp khác
    P2-->>P1: Giữ bản công khai cũ
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC22 · Hoạt động — Quản lý từ vựng

```mermaid
flowchart TD
  I(( )) --> A("Chỉnh bộ từ và các mục từ") --> B("Kiểm tra nghĩa và thứ tự") --> Q{"Bộ từ hợp lệ?"}
  Q -->|Có| S("Lưu bộ từ và liên kết mục từ") --> F((( )))
  Q -->|Không| E("Đánh dấu mục cần sửa") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC22 · Tuần tự — Quản lý từ vựng

```mermaid
sequenceDiagram
  actor P0 as Quản lý
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chỉnh bộ từ và các mục từ
    P1->>P2: Kiểm tra nghĩa và thứ tự
  alt Bộ từ hợp lệ
    P2->>P3: Ghi bộ từ cùng danh sách mục
    P3-->>P2: Bộ từ đã cập nhật
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Lưu bộ từ và liên kết mục từ
  else Trường hợp khác
    P2-->>P1: Đánh dấu mục cần sửa
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC23 · Hoạt động — Nhập dữ liệu hàng loạt

```mermaid
flowchart TD
  I(( )) --> A("Nạp bảng tính và tệp kèm theo") --> B("Kiểm tra khóa yêu cầu nhập") --> Q{"Lô đã xử lý?"}
  Q -->|Có| L("Đọc lại biên nhận hiện có") --> Z("Trả kết quả nhập cho Quản lý")
  Q -->|Không| R("Kiểm tra dữ liệu và ghi lô hợp lệ") --> Z
  Z --> F((( )))
```

## UC23 · Tuần tự — Nhập dữ liệu hàng loạt

```mermaid
sequenceDiagram
  actor P0 as Quản lý
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn tệp XLSX và tài nguyên
    P1->>P2: Đọc đúng mẫu, kiểm tra từng dòng
  alt Dữ liệu hợp lệ
    P2->>P3: Kiểm tra khóa lặp và ghi giao dịch
    P3-->>P2: Kết quả lô nhập
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Ghi lô nhập và trả biên nhận
  else Trường hợp khác
    P2-->>P1: Trả lỗi theo vị trí
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC24 · Hoạt động — Kiểm tra hợp lệ dữ liệu

```mermaid
flowchart TD
  I(( )) --> A("Chọn mẫu nhập đề") --> B("Đối chiếu sheet, cột và tệp đính kèm") --> Q{"Khớp quy tắc?"}
  Q -->|Có| S("Cho phép xác nhận nhập") --> F((( )))
  Q -->|Không| E("Chỉ ra dòng hoặc tệp lỗi") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC24 · Tuần tự — Kiểm tra hợp lệ dữ liệu

```mermaid
sequenceDiagram
  actor P0 as Quản lý
  participant P1 as Giao diện
  participant P2 as Bộ đọc XLSX
  participant P3 as Bộ kiểm tra
    P0->>P1: Chọn mẫu nhập đề
    P1->>P2: Đối chiếu sheet, cột và tệp đính kèm
  alt Khớp quy tắc
    P2->>P3: Đối chiếu cấu trúc từng kỹ năng
    P3-->>P2: Danh sách lỗi hoặc dữ liệu hợp lệ
    P2-->>P1: Trả kết quả
    P1-->>P0: Cho phép xác nhận nhập
  else Trường hợp khác
    P2-->>P1: Chỉ ra dòng hoặc tệp lỗi
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC25 · Hoạt động — Xem thống kê hệ thống

```mermaid
flowchart TD
  I(( )) --> A("Mở trang thống kê") --> B("Kiểm tra quyền quản lý") --> Q{"Đúng vai trò?"}
  Q -->|Có| S("Xem số tài khoản, bài và yêu cầu") --> F((( )))
  Q -->|Không| E("Từ chối truy cập") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC25 · Tuần tự — Xem thống kê hệ thống

```mermaid
sequenceDiagram
  actor P0 as Quản lý
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở trang thống kê
    P1->>P2: Kiểm tra quyền quản lý
  alt Đúng vai trò
    P2->>P3: Tổng hợp số liệu theo nhóm
    P3-->>P2: Số liệu hệ thống
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Xem số tài khoản, bài và yêu cầu
  else Trường hợp khác
    P2-->>P1: Từ chối truy cập
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC26 · Hoạt động — Khôi phục mật khẩu

```mermaid
flowchart TD
  I(( )) --> A("Mở liên kết khôi phục từ email") --> B("Nhập mật khẩu mới và xác nhận") --> Q{"Liên kết còn hiệu lực?"}
  Q -->|Có| S("Đổi mật khẩu và đăng nhập lại") --> F((( )))
  Q -->|Không| E("Yêu cầu gửi lại liên kết") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC26 · Tuần tự — Khôi phục mật khẩu

```mermaid
sequenceDiagram
  actor P0 as Khách
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as Supabase Auth
    P0->>P1: Mở liên kết khôi phục từ email
    P1->>P2: Nhập mật khẩu mới và xác nhận
  alt Liên kết còn hiệu lực
    P2->>P3: Xác minh mã và cập nhật mật khẩu
    P3-->>P2: Kết quả đổi mật khẩu
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Đổi mật khẩu và đăng nhập lại
  else Trường hợp khác
    P2-->>P1: Yêu cầu gửi lại liên kết
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC27 · Hoạt động — Xem thư viện đề

```mermaid
flowchart TD
  I(( )) --> A("Mở thư viện đề") --> B("Lọc bộ đề và kỹ năng công khai") --> Q{"Có kết quả?"}
  Q -->|Có| S("Xem chi tiết bộ đề và các kỹ năng") --> F((( )))
  Q -->|Không| E("Đề nghị đổi bộ lọc") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC27 · Tuần tự — Xem thư viện đề

```mermaid
sequenceDiagram
  actor P0 as Người xem
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở thư viện đề
    P1->>P2: Lọc bộ đề và kỹ năng công khai
  alt Có kết quả
    P2->>P3: Tra cứu bộ đề đang hiển thị
    P3-->>P2: Danh sách không chứa đáp án
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Xem chi tiết bộ đề và các kỹ năng
  else Trường hợp khác
    P2-->>P1: Đề nghị đổi bộ lọc
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC28 · Hoạt động — Tra cứu thư viện từ vựng

```mermaid
flowchart TD
  I(( )) --> A("Chọn bộ từ hoặc tìm kiếm") --> B("Tra các mục từ công khai") --> Q{"Tìm thấy từ?"}
  Q -->|Có| S("Xem nghĩa, phiên âm và ví dụ") --> F((( )))
  Q -->|Không| E("Hiện gợi ý tìm lại") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC28 · Tuần tự — Tra cứu thư viện từ vựng

```mermaid
sequenceDiagram
  actor P0 as Người xem
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn bộ từ hoặc tìm kiếm
    P1->>P2: Tra các mục từ công khai
  alt Tìm thấy từ
    P2->>P3: Lọc mục từ theo bộ và từ khóa
    P3-->>P2: Các mục từ phù hợp
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Xem nghĩa, phiên âm và ví dụ
  else Trường hợp khác
    P2-->>P1: Hiện gợi ý tìm lại
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC29 · Hoạt động — Quản lý từ yêu thích

```mermaid
flowchart TD
  I(( )) --> A("Bật hoặc bỏ dấu yêu thích") --> B("Kiểm tra chủ phiên và mục từ") --> Q{"Từ còn khả dụng?"}
  Q -->|Có| S("Đồng bộ danh sách yêu thích") --> F((( )))
  Q -->|Không| E("Giữ danh sách cũ") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC29 · Tuần tự — Quản lý từ yêu thích

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Bật hoặc bỏ dấu yêu thích
    P1->>P2: Kiểm tra chủ phiên và mục từ
  alt Từ còn khả dụng
    P2->>P3: Thêm hoặc bỏ cặp người học và từ
    P3-->>P2: Trạng thái yêu thích
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Đồng bộ danh sách yêu thích
  else Trường hợp khác
    P2-->>P1: Giữ danh sách cũ
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC30 · Hoạt động — Quản lý ghi chú

```mermaid
flowchart TD
  I(( )) --> A("Mở mục từ và sửa ghi chú") --> B("Kiểm tra chủ sở hữu và nội dung") --> Q{"Nội dung hợp lệ?"}
  Q -->|Có| S("Lưu ghi chú riêng của người học") --> F((( )))
  Q -->|Không| E("Báo lỗi và giữ nội dung nhập") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC30 · Tuần tự — Quản lý ghi chú

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở mục từ và sửa ghi chú
    P1->>P2: Kiểm tra chủ sở hữu và nội dung
  alt Nội dung hợp lệ
    P2->>P3: Ghi chú theo người học và từ
    P3-->>P2: Nội dung đã lưu
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Lưu ghi chú riêng của người học
  else Trường hợp khác
    P2-->>P1: Báo lỗi và giữ nội dung nhập
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC31 · Hoạt động — Thiết lập mục tiêu học tập

```mermaid
flowchart TD
  I(( )) --> A("Nhập band và số phiên mục tiêu") --> B("Kiểm tra giới hạn từng giá trị") --> Q{"Mục tiêu hợp lệ?"}
  Q -->|Có| S("Ghi mốc hiệu lực và cập nhật tiến độ") --> F((( )))
  Q -->|Không| E("Chỉ ra ô cần sửa") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC31 · Tuần tự — Thiết lập mục tiêu học tập

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Nhập band và số phiên mục tiêu
    P1->>P2: Kiểm tra giới hạn từng giá trị
  alt Mục tiêu hợp lệ
    P2->>P3: Thêm mục tiêu theo thời điểm
    P3-->>P2: Mục tiêu hiện hành
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Ghi mốc hiệu lực và cập nhật tiến độ
  else Trường hợp khác
    P2-->>P1: Chỉ ra ô cần sửa
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC32 · Hoạt động — Xem thông điệp động lực

```mermaid
flowchart TD
  I(( )) --> A("Mở trang học tập") --> B("Tính khoảng thời gian 5 phút") --> Q{"Đến mốc đổi câu?"}
  Q -->|Có| S("Hiển thị thông điệp tiếp theo") --> F((( )))
  Q -->|Không| E("Tiếp tục hiển thị câu hiện tại") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC32 · Tuần tự — Xem thông điệp động lực

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as Bộ chọn câu
  participant P3 as Đồng hồ máy
    P0->>P1: Mở trang học tập
    P1->>P2: Tính khoảng thời gian 5 phút
  alt Đến mốc đổi câu
    P2->>P3: Đọc thời điểm hiện tại
    P3-->>P2: Mốc thời gian để chọn câu
    P2-->>P1: Trả kết quả
    P1-->>P0: Hiển thị thông điệp tiếp theo
  else Trường hợp khác
    P2-->>P1: Tiếp tục hiển thị câu hiện tại
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC33 · Hoạt động — Tải bài làm Writing/Speaking

```mermaid
flowchart TD
  I(( )) --> A("Chọn tải bài viết hoặc bản ghi") --> B("Kiểm tra chủ bài và hạn nội dung") --> Q{"Còn quyền tải?"}
  Q -->|Có| S("Nhận tệp bài làm, giữ nguyên hạn") --> F((( )))
  Q -->|Không| E("Báo nội dung không khả dụng") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC33 · Tuần tự — Tải bài làm Writing/Speaking

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as Kho bài nộp
    P0->>P1: Chọn tải bài viết hoặc bản ghi
    P1->>P2: Kiểm tra chủ bài và hạn nội dung
  alt Còn quyền tải
    P2->>P3: Đọc nội dung được phép tải
    P3-->>P2: Văn bản hoặc tệp âm thanh
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Nhận tệp bài làm, giữ nguyên hạn
  else Trường hợp khác
    P2-->>P1: Báo nội dung không khả dụng
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC34 · Hoạt động — Gửi yêu cầu hỗ trợ chấm Writing/Speaking

```mermaid
flowchart TD
  I(( )) --> A("Chọn bài còn hạn và xác nhận") --> B("Kiểm tra yêu cầu và giữ một lượt") --> Q{"Gửi Giáo viên?"}
  Q -->|Có| L("Giữ bài, chờ phân công tối đa 72 giờ") --> Z("Theo dõi trạng thái trong lịch sử")
  Q -->|Không| R("Tạo tác vụ AI, giữ nguyên hạn bài") --> Z
  Z --> F((( )))
```

## UC34 · Tuần tự — Gửi yêu cầu hỗ trợ chấm Writing/Speaking

```mermaid
sequenceDiagram
  actor P0 as Người học
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Chọn chấm AI hoặc gửi Giáo viên
    P1->>P2: Kiểm tra bài, hạn, yêu cầu và lượt
  alt Đủ điều kiện
    P2->>P3: Giữ lượt và tạo yêu cầu nguyên tử
    P3-->>P2: Mã xử lý và lượt còn lại
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Dùng một lượt và tạo tác vụ đã chọn
  else Trường hợp khác
    P2-->>P1: Giữ nguyên lượt, báo lý do
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## UC35 · Hoạt động — Xem và quản lý thông báo

```mermaid
flowchart TD
  I(( )) --> A("Mở hộp thông báo") --> B("Kiểm tra người nhận") --> Q{"Đúng người nhận?"}
  Q -->|Có| S("Đánh dấu đã đọc và mở liên kết") --> F((( )))
  Q -->|Không| E("Từ chối truy cập") --> F
  style A fill:#EBF3FC,stroke:#265C8B
  style Q fill:#FFF4DC,stroke:#98600B
  style S fill:#E4F5F0,stroke:#096960
  style E fill:#FCEDED,stroke:#9C3E44
```

## UC35 · Tuần tự — Xem và quản lý thông báo

```mermaid
sequenceDiagram
  actor P0 as Người dùng
  participant P1 as Giao diện
  participant P2 as API Express
  participant P3 as PostgreSQL
    P0->>P1: Mở hộp thông báo
    P1->>P2: Kiểm tra người nhận
  alt Đúng người nhận
    P2->>P3: Cập nhật thời điểm đọc
    P3-->>P2: Trạng thái mới
    P2-->>P1: Trả kết quả xử lý
    P1-->>P0: Đánh dấu đã đọc và mở liên kết
  else Trường hợp khác
    P2-->>P1: Từ chối truy cập
    P1-->>P0: Hiện trạng thái tương ứng
  end
```

## ER01 · auth.users

```mermaid
erDiagram
  auth_users |o--o| users : "auth_user_id"

```

## ER02 · users

```mermaid
erDiagram
  users ||--o{ teacher_permissions : "teacher_id"
  users ||--o| staff_invitations : "user_id"
  users ||--o{ staff_invitations : "invited_by"
  users ||--o{ user_login_events : "user_id"
  users ||--o{ admin_action_codes : "actor_id"
  users ||--o| account_deletion_jobs : "user_id"
  users |o--o{ exam_set_categories : "created_by"
  users |o--o{ exam_sets : "created_by"

```

## ER03 · users

```mermaid
erDiagram
  users |o--o{ exams : "created_by"
  users |o--o{ exam_skills : "created_by"
  users ||--o{ listening_transcription_jobs : "actor_id"
  users ||--o{ attempts : "user_id"
  users ||--o{ support_credits : "user_id"
  users |o--o{ grading_requests : "cancelled_by"
  users |o--o{ grading_requests : "teacher_id"
  users ||--o{ grading_reviews : "teacher_id"

```

## ER04 · users

```mermaid
erDiagram
  users |o--o{ vocabulary_set_drafts : "updated_by"
  users ||--o{ favorite_vocabularies : "user_id"
  users ||--o{ vocabulary_notes : "user_id"
  users ||--o{ flashcard_sessions : "user_id"
  users ||--o{ study_goals : "user_id"
  users ||--o{ learner_checkins : "user_id"
  users ||--o{ learning_activities : "user_id"
  users |o--o{ sample_answers : "created_by"

```

## ER05 · users

```mermaid
erDiagram
  users ||--o{ sample_answer_drafts : "updated_by"
  users ||--o{ sample_media_assets : "created_by"
  users ||--o{ sample_import_receipts : "created_by"
  users |o--o{ import_batches : "created_by"
  users ||--o{ announcements : "created_by"
  users ||--o{ notifications : "recipient_id"
  users ||--o{ notification_settings : "updated_by"
  users ||--o{ support_reports : "owner_id"

```

## ER06 · users

```mermaid
erDiagram
  users ||--o{ support_report_updates : "actor_id"
  users |o--o{ audit_logs : "actor_id"
  users |o--o{ system_settings : "updated_by"

```

## ER07 · exam_set_categories

```mermaid
erDiagram
  exam_set_categories ||--o{ exam_sets : "category_id"

```

## ER08 · exam_sets

```mermaid
erDiagram
  exam_sets ||--o{ exams : "exam_set_id"

```

## ER09 · exams

```mermaid
erDiagram
  exams ||--o{ exam_skills : "exam_id"
  exams ||--o{ attempts : "exam_id"
  exams |o--o{ sample_answers : "exam_id"
  exams |o--o{ import_batches : "exam_id"

```

## ER10 · exam_skills

```mermaid
erDiagram
  exam_skills ||--o{ exam_sections : "exam_skill_id"
  exam_skills ||--o{ exam_sections : "exam_skill_id, section_skill"
  exam_skills ||--o{ listening_transcription_jobs : "skill_id"
  exam_skills ||--o{ skill_attempts : "exam_skill_id"
  exam_skills ||--o{ ai_feedback_jobs : "exam_skill_id"

```

## ER11 · exam_sections

```mermaid
erDiagram
  exam_sections ||--o{ question_groups : "section_id"
  exam_sections |o--o{ skill_attempts : "section_id"
  exam_sections ||--o{ attempt_section_states : "section_id"
  exam_sections ||--o{ submission_contents : "section_id"
  exam_sections |o--o{ grading_scores : "section_id"
  exam_sections |o--o{ sample_answers : "section_id"

```

## ER12 · question_groups

```mermaid
erDiagram
  question_groups ||--o{ questions : "question_group_id"
  question_groups |o--o{ skill_attempts : "question_group_id"

```

## ER13 · questions

```mermaid
erDiagram
  questions ||--o{ question_options : "question_id"
  questions ||--o| question_answers : "question_id"
  questions ||--o{ attempt_answers : "question_id"

```

## ER14 · band_scales

```mermaid
erDiagram
  band_scales |o--o{ exam_skills : "band_scale_id"
  band_scales |o--o{ exam_skills : "band_scale_id, skill, form"
  band_scales |o--o{ skill_attempts : "band_scale_id"

```

## ER15 · grading_rules

```mermaid
erDiagram
  grading_rules |o--o{ exam_skills : "grading_rule_id"
  grading_rules ||--o{ rubric_criteria : "grading_rule_id"
  grading_rules |o--o{ skill_attempts : "grading_rule_id"
  grading_rules ||--o{ grading_reviews : "grading_rule_id"
  grading_rules |o--o{ ai_feedback_jobs : "rubric_rule_id"

```

## ER16 · rubric_criteria

```mermaid
erDiagram
  rubric_criteria ||--o{ grading_scores : "criterion_id"

```

## ER17 · attempts

```mermaid
erDiagram
  attempts ||--o{ skill_attempts : "attempt_id"
  attempts |o--o| learning_activities : "attempt_id"

```

## ER18 · skill_attempts

```mermaid
erDiagram
  skill_attempts ||--o{ attempt_section_states : "skill_attempt_id"
  skill_attempts ||--o{ attempt_answers : "skill_attempt_id"
  skill_attempts ||--o{ submission_contents : "skill_attempt_id"
  skill_attempts ||--o{ grading_requests : "skill_attempt_id"
  skill_attempts ||--o{ ai_feedback_jobs : "skill_attempt_id"

```

## ER19 · support_credits

```mermaid
erDiagram
  support_credits ||--o| grading_requests : "used_credit_id"
  support_credits |o--o| credit_refunds : "bonus_credit_id"
  support_credits |o--o| ai_feedback_jobs : "used_credit_id"

```

## ER20 · grading_requests

```mermaid
erDiagram
  grading_requests ||--o| grading_reviews : "grading_request_id"
  grading_requests ||--o| credit_refunds : "grading_request_id"

```

## ER21 · grading_reviews

```mermaid
erDiagram
  grading_reviews ||--o{ grading_scores : "grading_review_id"

```

## ER22 · vocabulary_sets

```mermaid
erDiagram
  vocabulary_sets ||--o| vocabulary_set_drafts : "set_id"
  vocabulary_sets ||--o{ vocabulary_set_items : "set_id"
  vocabulary_sets |o--o{ flashcard_sessions : "set_id"

```

## ER23 · vocabularies

```mermaid
erDiagram
  vocabularies ||--o{ vocabulary_set_items : "vocabulary_id"
  vocabularies ||--o{ favorite_vocabularies : "vocabulary_id"
  vocabularies ||--o{ vocabulary_notes : "vocabulary_id"
  vocabularies ||--o{ flashcard_session_items : "vocabulary_id"

```

## ER24 · flashcard_sessions

```mermaid
erDiagram
  flashcard_sessions ||--o{ flashcard_session_items : "session_id"
  flashcard_sessions |o--o| learning_activities : "flashcard_session_id"

```

## ER25 · sample_answers

```mermaid
erDiagram
  sample_answers ||--o| sample_answer_drafts : "sample_id"
  sample_answers ||--o{ sample_media_assets : "sample_id"

```

## ER26 · import_batches

```mermaid
erDiagram
  import_batches ||--o{ import_assets : "batch_id"
  import_batches ||--o{ import_errors : "batch_id"

```

## ER27 · support_reports

```mermaid
erDiagram
  support_reports ||--o{ support_report_updates : "report_id"

```

## 3.3 · Dữ liệu cốt lõi

```mermaid
erDiagram
  exam_sets ||--o{ exams : "exam_set_id"
  exams ||--o{ exam_skills : "exam_id"
  exam_skills ||--o{ exam_sections : "exam_skill_id"
  exam_sections ||--o{ question_groups : "section_id"
  question_groups ||--o{ questions : "question_group_id"
  users ||--o{ attempts : "user_id"
  exams ||--o{ attempts : "exam_id"
  attempts ||--o{ skill_attempts : "attempt_id"
  exam_skills ||--o{ skill_attempts : "exam_skill_id"
  skill_attempts ||--o{ submission_contents : "skill_attempt_id"
  exam_sections ||--o{ submission_contents : "section_id"
  users ||--o{ support_credits : "user_id"
  support_credits ||--o| grading_requests : "used_credit_id"
  grading_requests ||--o| grading_reviews : "grading_request_id"
  grading_reviews ||--o{ grading_scores : "grading_review_id"
  rubric_criteria ||--o{ grading_scores : "criterion_id"
  grading_rules ||--o{ rubric_criteria : "grading_rule_id"
  questions ||--o{ attempt_answers : "question_id"
  skill_attempts ||--o{ grading_requests : "skill_attempt_id"
  skill_attempts ||--o{ attempt_answers : "skill_attempt_id"
  skill_attempts ||--o{ ai_feedback_jobs : "skill_attempt_id"

```

## DB1 · Tài khoản và phân quyền

```mermaid
erDiagram
  users {
    uuid id PK
    uuid auth_user_id FK
    text full_name 
    text display_name 
    text email 
    text avatar_url 
    text role 
    text status 
    timestamptz created_at 
    timestamptz updated_at 
    timestamptz deleted_at 
    boolean must_change_password 
  }
  teacher_permissions {
    uuid id PK
    uuid teacher_id FK
    text skill 
    integer max_pending 
    boolean is_accepting 
    text status 
    timestamptz last_assigned_at 
    timestamptz updated_at 
  }
  staff_invitations {
    uuid user_id PK,FK
    uuid invited_by FK
    text token_digest 
    timestamptz expires_at 
    timestamptz sent_at 
    boolean writing 
    boolean speaking 
    integer max_pending 
  }
  user_login_events {
    uuid id PK
    uuid user_id FK
    text method 
    text session_digest 
    timestamptz created_at 
  }
  admin_action_codes {
    uuid id PK
    uuid actor_id FK
    text code_digest 
    timestamptz created_at 
    timestamptz expires_at 
    smallint failed_attempts 
    timestamptz consumed_at 
  }
  account_deletion_jobs {
    uuid user_id PK,FK
    uuid auth_user_id 
    text avatar_reference 
    textArray recordings 
    uuid lease_id 
    timestamptz lease_until 
    timestamptz completed_at 
  }

```

## DB2 · Bộ đề và câu hỏi

```mermaid
erDiagram
  exam_set_categories {
    uuid id PK
    text code 
    text name 
    integer order_no 
    uuid created_by FK
    timestamptz created_at 
    timestamptz updated_at 
  }
  exam_sets {
    uuid id PK
    text name 
    text description 
    text cover_url 
    text status 
    uuid created_by FK
    timestamptz created_at 
    timestamptz updated_at 
    timestamptz published_at 
    uuid category_id FK
  }
  exams {
    uuid id PK
    uuid exam_set_id FK
    text title 
    text description 
    uuid created_by FK
    timestamptz created_at 
    timestamptz updated_at 
    integer order_no 
  }
  exam_skills {
    uuid id PK
    text skill FK
    integer duration_minutes 
    uuid band_scale_id FK
    uuid grading_rule_id FK
    uuid exam_id FK
    text form FK
    integer version_number 
    text status 
    uuid created_by FK
    timestamptz created_at 
    timestamptz published_at 
    timestamptz updated_at 
  }
  exam_sections {
    uuid id PK
    uuid exam_skill_id FK
    text title 
    text section_type 
    text instruction 
    jsonb content 
    jsonb transcript 
    text audio_path 
    text image_path 
    integer order_no 
    jsonb config 
    text section_skill FK
  }
  question_groups {
    uuid id PK
    uuid section_id FK
    text title 
    text question_type 
    text instruction 
    jsonb content 
    text audio_path 
    text image_path 
    integer order_no 
    jsonb config 
    integer question_from 
    integer question_to 
  }
  questions {
    uuid id PK
    uuid question_group_id FK
    jsonb content 
    text question_type 
    integer answer_count 
    numeric max_score 
    jsonb explanation 
    integer order_no 
    integer number_from 
    integer number_to 
  }
  question_options {
    uuid id PK
    uuid question_id FK
    text label 
    text content 
    integer order_no 
  }
  question_answers {
    uuid id PK
    uuid question_id FK
    jsonb accepted_answers 
    jsonb matching_rule 
    jsonb evidence 
  }
  listening_transcription_jobs {
    uuid id PK
    uuid actor_id FK
    uuid skill_id FK
    integer section_no 
    text audio_path 
    text status 
    jsonb paragraphs 
    timestamptz created_at 
  }

```

## DB3 · Thang điểm và tiêu chí

```mermaid
erDiagram
  band_scales {
    uuid id PK
    text name 
    text skill 
    integer version 
    jsonb conversion_rules 
    text form 
  }
  grading_rules {
    uuid id PK
    text name 
    text skill 
    text assessment_scope 
    integer version 
    jsonb aggregation_rules 
    jsonb rounding_rules 
  }
  rubric_criteria {
    uuid id PK
    uuid grading_rule_id FK
    text name 
    text description 
    numeric weight 
    numeric min_score 
    numeric max_score 
    numeric score_step 
    integer order_no 
  }

```

## DB4 · Lượt làm và bài nộp

```mermaid
erDiagram
  attempts {
    uuid id PK
    uuid user_id FK
    text attempt_type 
    jsonb selected_scope 
    text status 
    timestamptz started_at 
    timestamptz completed_at 
    uuid exam_id FK
    uuid client_attempt_id 
  }
  skill_attempts {
    uuid id PK
    uuid attempt_id FK
    uuid exam_skill_id FK
    uuid section_id FK
    uuid question_group_id FK
    text status 
    timestamptz started_at 
    timestamptz deadline_at 
    timestamptz completed_at 
    integer duration_seconds 
    integer correct_count 
    integer total_questions 
    numeric accuracy 
    numeric band_score 
    uuid band_scale_id FK
    uuid grading_rule_id FK
    timestamptz initial_expires_at 
    timestamptz content_expires_at 
    text content_status 
    timestamptz content_deleted_at 
    text mode 
    integer time_limit_minutes 
  }
  attempt_section_states {
    uuid id PK
    uuid skill_attempt_id FK
    uuid section_id FK
    text status 
    timestamptz started_at 
    timestamptz completed_at 
    timestamptz listening_started_at 
    timestamptz recording_started_at 
    timestamptz recording_locked_at 
  }
  attempt_answers {
    uuid id PK
    uuid skill_attempt_id FK
    uuid question_id FK
    jsonb answer_data 
    numeric earned_score 
    integer correct_count 
    timestamptz updated_at 
  }
  submission_contents {
    uuid id PK
    uuid skill_attempt_id FK
    uuid section_id FK
    text text_content 
    text audio_path 
    text file_type 
    bigint file_size 
    numeric audio_duration 
    text recording_status 
    timestamptz updated_at 
    text question_key 
  }

```

## DB5 · Lượt hỗ trợ và chấm bài

```mermaid
erDiagram
  support_credits {
    uuid id PK
    uuid user_id FK
    text credit_type 
    date week_start 
    timestamptz valid_from 
    timestamptz expires_at 
    timestamptz used_at 
    timestamptz created_at 
    smallint weekly_slot 
  }
  grading_requests {
    uuid id PK
    uuid skill_attempt_id FK
    uuid used_credit_id FK
    text status 
    timestamptz requested_at 
    timestamptz assignment_deadline 
    uuid teacher_id FK
    timestamptz assigned_at 
    text cancel_reason 
    text cancel_note 
    timestamptz cancelled_at 
    uuid cancelled_by FK
  }
  grading_reviews {
    uuid id PK
    uuid grading_request_id FK
    uuid teacher_id FK
    uuid grading_rule_id FK
    text status 
    numeric overall_score 
    text general_comment 
    timestamptz updated_at 
    timestamptz published_at 
  }
  grading_scores {
    uuid id PK
    uuid grading_review_id FK
    uuid criterion_id FK
    text assessment_scope 
    uuid section_id FK
    numeric score 
    text comment 
  }
  credit_refunds {
    uuid id PK
    uuid grading_request_id FK
    uuid bonus_credit_id FK
    text status 
    timestamptz created_at 
    timestamptz refunded_at 
    text error_message 
  }
  ai_feedback_jobs {
    uuid id PK
    uuid skill_attempt_id FK
    uuid exam_skill_id FK
    uuid rubric_rule_id FK
    text mode 
    integerArray sections 
    text status 
    jsonb details 
    integer revision 
    timestamptz created_at 
    timestamptz updated_at 
    timestamptz lease_until 
    integer run_count 
    uuid used_credit_id FK
    jsonb previous_transcript 
    jsonb transcript_rows 
    jsonb retained_band 
  }
  ai_feedback_gemini_cooldowns {
    text project PK
    text model PK
    timestamptz retry_at 
  }
  ai_feedback_gemini_budget {
    boolean singleton PK
    integer reserved_requests 
    integer reserved_tokens 
    integer reserved_audio_seconds 
    bigint reported_tokens 
  }

```

## DB6 · Từ vựng và tiến độ

```mermaid
erDiagram
  vocabulary_sets {
    uuid id PK
    text name 
    text description 
    text status 
    timestamptz created_at 
    timestamptz updated_at 
  }
  vocabulary_set_drafts {
    uuid set_id PK,FK
    integer revision 
    jsonb content 
    uuid updated_by FK
    timestamptz updated_at 
  }
  vocabularies {
    uuid id PK
    text word 
    text phonetic 
    jsonb definitions 
    text audio_url 
    jsonb sources 
    timestamptz fetched_at 
    text status 
    timestamptz created_at 
    timestamptz updated_at 
  }
  vocabulary_set_items {
    uuid id PK
    uuid set_id FK
    uuid vocabulary_id FK
    integer order_no 
  }
  vocabulary_image_assets {
    uuid id PK
    text bucket 
    text object_key 
    text mime_type 
    integer size_bytes 
    text source 
    text state 
    timestamptz created_at 
  }
  favorite_vocabularies {
    uuid id PK
    uuid user_id FK
    uuid vocabulary_id FK
    timestamptz created_at 
  }
  vocabulary_notes {
    uuid id PK
    uuid user_id FK
    uuid vocabulary_id FK
    text content 
    timestamptz updated_at 
  }
  flashcard_sessions {
    uuid id PK
    uuid user_id FK
    text source_type 
    uuid set_id FK
    integer total_cards 
    integer minimum_cards 
    integer reviewed_count 
    text status 
    boolean is_qualified 
    timestamptz started_at 
    timestamptz completed_at 
    text title 
    text finish_reason 
    integer elapsed_seconds 
  }
  flashcard_session_items {
    uuid id PK
    uuid session_id FK
    uuid vocabulary_id FK
    integer order_no 
    boolean is_reviewed 
    text self_rating 
    timestamptz reviewed_at 
  }
  study_goals {
    uuid id PK
    uuid user_id FK
    numeric overall_target 
    numeric listening_target 
    numeric reading_target 
    numeric writing_target 
    numeric speaking_target 
    integer daily_session_target 
    timestamptz effective_from 
  }
  learner_checkins {
    uuid user_id PK,FK
    timestamptz checked_in_at 
    date checkin_date PK
  }
  learning_activities {
    uuid id PK
    uuid user_id FK
    text activity_type 
    uuid attempt_id FK
    uuid flashcard_session_id FK
    timestamptz completed_at 
    date activity_date 
  }

```

## DB7 · Bài mẫu và nhập liệu

```mermaid
erDiagram
  sample_answers {
    uuid id PK
    text title 
    text skill 
    text sample_type 
    text topic 
    text prompt 
    text content 
    uuid exam_id FK
    uuid section_id FK
    text status 
    uuid created_by FK
    timestamptz created_at 
    timestamptz updated_at 
    jsonb published_payload 
    integer published_revision 
    timestamptz published_at 
  }
  sample_answer_drafts {
    uuid sample_id PK,FK
    integer revision 
    jsonb payload 
    uuid updated_by FK
    timestamptz updated_at 
  }
  sample_media_assets {
    uuid id PK
    uuid sample_id FK
    text kind 
    text bucket 
    text path 
    text original_name 
    text mime_type 
    integer size_bytes 
    text state 
    uuid created_by FK
    timestamptz created_at 
  }
  sample_import_receipts {
    uuid request_key PK
    uuid created_by FK
    text payload_hash 
    text file_name 
    jsonb result 
    timestamptz created_at 
  }
  import_batches {
    uuid id PK
    uuid request_key 
    text import_type 
    text file_name 
    text temporary_path 
    text status 
    integer total_records 
    integer valid_records 
    integer error_records 
    uuid created_by FK
    timestamptz created_at 
    timestamptz completed_at 
    uuid exam_id FK
    text skill 
    text form 
    jsonb exam_receipt 
  }
  import_assets {
    uuid id PK
    uuid batch_id FK
    text file_name 
    text storage_path 
    text file_type 
    bigint file_size 
    text status 
  }
  import_errors {
    uuid id PK
    uuid batch_id FK
    text sheet_name 
    integer row_number 
    text field_name 
    text severity 
    text message 
  }

```

## DB8 · Thông báo, hỗ trợ và vận hành

```mermaid
erDiagram
  announcements {
    uuid id PK
    uuid created_by FK
    uuid request_id 
    text title 
    text content 
    text audience 
    text status 
    integer revision 
    timestamptz scheduled_at 
    timestamptz sent_at 
    integer recipient_count 
    timestamptz created_at 
  }
  notifications {
    uuid id PK
    uuid recipient_id FK
    text event_key 
    text type 
    text title 
    text content 
    text reference_type 
    uuid reference_id 
    timestamptz created_at 
    timestamptz read_at 
  }
  notification_settings {
    text event_type PK
    text title_template 
    text body_template 
    boolean enabled 
    integer lead_hours 
    integer revision 
    uuid updated_by FK
    timestamptz updated_at 
  }
  support_reports {
    uuid id PK
    uuid owner_id FK
    uuid request_id 
    text content 
    text status 
    text reply 
    integer revision 
    timestamptz created_at 
    timestamptz updated_at 
  }
  support_report_updates {
    uuid report_id PK,FK
    integer revision PK
    uuid actor_id FK
    text previous_status 
    text status 
    text reply 
    timestamptz created_at 
  }
  audit_logs {
    uuid id PK
    uuid actor_id FK
    text actor_type 
    text action 
    text entity_type 
    uuid entity_id 
    jsonb change_data 
    text reason 
    timestamptz created_at 
  }
  system_settings {
    text key PK
    jsonb value 
    text description 
    timestamptz updated_at 
    uuid updated_by FK
  }

```

## Toàn bộ lược đồ public và liên kết đến auth.users

```mermaid
erDiagram
  auth_users |o--o| users : "auth_user_id"
  users ||--o{ teacher_permissions : "teacher_id"
  users ||--o| staff_invitations : "user_id"
  users ||--o{ staff_invitations : "invited_by"
  users ||--o{ user_login_events : "user_id"
  users ||--o{ admin_action_codes : "actor_id"
  users ||--o| account_deletion_jobs : "user_id"
  users |o--o{ exam_set_categories : "created_by"
  users |o--o{ exam_sets : "created_by"
  users |o--o{ exams : "created_by"
  users |o--o{ exam_skills : "created_by"
  users ||--o{ listening_transcription_jobs : "actor_id"
  users ||--o{ attempts : "user_id"
  users ||--o{ support_credits : "user_id"
  users |o--o{ grading_requests : "cancelled_by"
  users |o--o{ grading_requests : "teacher_id"
  users ||--o{ grading_reviews : "teacher_id"
  users |o--o{ vocabulary_set_drafts : "updated_by"
  users ||--o{ favorite_vocabularies : "user_id"
  users ||--o{ vocabulary_notes : "user_id"
  users ||--o{ flashcard_sessions : "user_id"
  users ||--o{ study_goals : "user_id"
  users ||--o{ learner_checkins : "user_id"
  users ||--o{ learning_activities : "user_id"
  users |o--o{ sample_answers : "created_by"
  users ||--o{ sample_answer_drafts : "updated_by"
  users ||--o{ sample_media_assets : "created_by"
  users ||--o{ sample_import_receipts : "created_by"
  users |o--o{ import_batches : "created_by"
  users ||--o{ announcements : "created_by"
  users ||--o{ notifications : "recipient_id"
  users ||--o{ notification_settings : "updated_by"
  users ||--o{ support_reports : "owner_id"
  users ||--o{ support_report_updates : "actor_id"
  users |o--o{ audit_logs : "actor_id"
  users |o--o{ system_settings : "updated_by"
  exam_set_categories ||--o{ exam_sets : "category_id"
  exam_sets ||--o{ exams : "exam_set_id"
  exams ||--o{ exam_skills : "exam_id"
  exams ||--o{ attempts : "exam_id"
  exams |o--o{ sample_answers : "exam_id"
  exams |o--o{ import_batches : "exam_id"
  exam_skills ||--o{ exam_sections : "exam_skill_id"
  exam_skills ||--o{ exam_sections : "exam_skill_id, section_skill"
  exam_skills ||--o{ listening_transcription_jobs : "skill_id"
  exam_skills ||--o{ skill_attempts : "exam_skill_id"
  exam_skills ||--o{ ai_feedback_jobs : "exam_skill_id"
  exam_sections ||--o{ question_groups : "section_id"
  exam_sections |o--o{ skill_attempts : "section_id"
  exam_sections ||--o{ attempt_section_states : "section_id"
  exam_sections ||--o{ submission_contents : "section_id"
  exam_sections |o--o{ grading_scores : "section_id"
  exam_sections |o--o{ sample_answers : "section_id"
  question_groups ||--o{ questions : "question_group_id"
  question_groups |o--o{ skill_attempts : "question_group_id"
  questions ||--o{ question_options : "question_id"
  questions ||--o| question_answers : "question_id"
  questions ||--o{ attempt_answers : "question_id"
  band_scales |o--o{ exam_skills : "band_scale_id"
  band_scales |o--o{ exam_skills : "band_scale_id, skill, form"
  band_scales |o--o{ skill_attempts : "band_scale_id"
  grading_rules |o--o{ exam_skills : "grading_rule_id"
  grading_rules ||--o{ rubric_criteria : "grading_rule_id"
  grading_rules |o--o{ skill_attempts : "grading_rule_id"
  grading_rules ||--o{ grading_reviews : "grading_rule_id"
  grading_rules |o--o{ ai_feedback_jobs : "rubric_rule_id"
  rubric_criteria ||--o{ grading_scores : "criterion_id"
  attempts ||--o{ skill_attempts : "attempt_id"
  attempts |o--o| learning_activities : "attempt_id"
  skill_attempts ||--o{ attempt_section_states : "skill_attempt_id"
  skill_attempts ||--o{ attempt_answers : "skill_attempt_id"
  skill_attempts ||--o{ submission_contents : "skill_attempt_id"
  skill_attempts ||--o{ grading_requests : "skill_attempt_id"
  skill_attempts ||--o{ ai_feedback_jobs : "skill_attempt_id"
  support_credits ||--o| grading_requests : "used_credit_id"
  support_credits |o--o| credit_refunds : "bonus_credit_id"
  support_credits |o--o| ai_feedback_jobs : "used_credit_id"
  grading_requests ||--o| grading_reviews : "grading_request_id"
  grading_requests ||--o| credit_refunds : "grading_request_id"
  grading_reviews ||--o{ grading_scores : "grading_review_id"
  vocabulary_sets ||--o| vocabulary_set_drafts : "set_id"
  vocabulary_sets ||--o{ vocabulary_set_items : "set_id"
  vocabulary_sets |o--o{ flashcard_sessions : "set_id"
  vocabularies ||--o{ vocabulary_set_items : "vocabulary_id"
  vocabularies ||--o{ favorite_vocabularies : "vocabulary_id"
  vocabularies ||--o{ vocabulary_notes : "vocabulary_id"
  vocabularies ||--o{ flashcard_session_items : "vocabulary_id"
  flashcard_sessions ||--o{ flashcard_session_items : "session_id"
  flashcard_sessions |o--o| learning_activities : "flashcard_session_id"
  sample_answers ||--o| sample_answer_drafts : "sample_id"
  sample_answers ||--o{ sample_media_assets : "sample_id"
  import_batches ||--o{ import_assets : "batch_id"
  import_batches ||--o{ import_errors : "batch_id"
  support_reports ||--o{ support_report_updates : "report_id"
  users {
    uuid id PK
    uuid auth_user_id FK
    text full_name 
    text display_name 
    text email 
    text avatar_url 
    text role 
    text status 
    timestamptz created_at 
    timestamptz updated_at 
    timestamptz deleted_at 
    boolean must_change_password 
  }
  teacher_permissions {
    uuid id PK
    uuid teacher_id FK
    text skill 
    integer max_pending 
    boolean is_accepting 
    text status 
    timestamptz last_assigned_at 
    timestamptz updated_at 
  }
  staff_invitations {
    uuid user_id PK,FK
    uuid invited_by FK
    text token_digest 
    timestamptz expires_at 
    timestamptz sent_at 
    boolean writing 
    boolean speaking 
    integer max_pending 
  }
  user_login_events {
    uuid id PK
    uuid user_id FK
    text method 
    text session_digest 
    timestamptz created_at 
  }
  admin_action_codes {
    uuid id PK
    uuid actor_id FK
    text code_digest 
    timestamptz created_at 
    timestamptz expires_at 
    smallint failed_attempts 
    timestamptz consumed_at 
  }
  account_deletion_jobs {
    uuid user_id PK,FK
    uuid auth_user_id 
    text avatar_reference 
    textArray recordings 
    uuid lease_id 
    timestamptz lease_until 
    timestamptz completed_at 
  }
  exam_set_categories {
    uuid id PK
    text code 
    text name 
    integer order_no 
    uuid created_by FK
    timestamptz created_at 
    timestamptz updated_at 
  }
  exam_sets {
    uuid id PK
    text name 
    text description 
    text cover_url 
    text status 
    uuid created_by FK
    timestamptz created_at 
    timestamptz updated_at 
    timestamptz published_at 
    uuid category_id FK
  }
  exams {
    uuid id PK
    uuid exam_set_id FK
    text title 
    text description 
    uuid created_by FK
    timestamptz created_at 
    timestamptz updated_at 
    integer order_no 
  }
  exam_skills {
    uuid id PK
    text skill FK
    integer duration_minutes 
    uuid band_scale_id FK
    uuid grading_rule_id FK
    uuid exam_id FK
    text form FK
    integer version_number 
    text status 
    uuid created_by FK
    timestamptz created_at 
    timestamptz published_at 
    timestamptz updated_at 
  }
  exam_sections {
    uuid id PK
    uuid exam_skill_id FK
    text title 
    text section_type 
    text instruction 
    jsonb content 
    jsonb transcript 
    text audio_path 
    text image_path 
    integer order_no 
    jsonb config 
    text section_skill FK
  }
  question_groups {
    uuid id PK
    uuid section_id FK
    text title 
    text question_type 
    text instruction 
    jsonb content 
    text audio_path 
    text image_path 
    integer order_no 
    jsonb config 
    integer question_from 
    integer question_to 
  }
  questions {
    uuid id PK
    uuid question_group_id FK
    jsonb content 
    text question_type 
    integer answer_count 
    numeric max_score 
    jsonb explanation 
    integer order_no 
    integer number_from 
    integer number_to 
  }
  question_options {
    uuid id PK
    uuid question_id FK
    text label 
    text content 
    integer order_no 
  }
  question_answers {
    uuid id PK
    uuid question_id FK
    jsonb accepted_answers 
    jsonb matching_rule 
    jsonb evidence 
  }
  listening_transcription_jobs {
    uuid id PK
    uuid actor_id FK
    uuid skill_id FK
    integer section_no 
    text audio_path 
    text status 
    jsonb paragraphs 
    timestamptz created_at 
  }
  band_scales {
    uuid id PK
    text name 
    text skill 
    integer version 
    jsonb conversion_rules 
    text form 
  }
  grading_rules {
    uuid id PK
    text name 
    text skill 
    text assessment_scope 
    integer version 
    jsonb aggregation_rules 
    jsonb rounding_rules 
  }
  rubric_criteria {
    uuid id PK
    uuid grading_rule_id FK
    text name 
    text description 
    numeric weight 
    numeric min_score 
    numeric max_score 
    numeric score_step 
    integer order_no 
  }
  attempts {
    uuid id PK
    uuid user_id FK
    text attempt_type 
    jsonb selected_scope 
    text status 
    timestamptz started_at 
    timestamptz completed_at 
    uuid exam_id FK
    uuid client_attempt_id 
  }
  skill_attempts {
    uuid id PK
    uuid attempt_id FK
    uuid exam_skill_id FK
    uuid section_id FK
    uuid question_group_id FK
    text status 
    timestamptz started_at 
    timestamptz deadline_at 
    timestamptz completed_at 
    integer duration_seconds 
    integer correct_count 
    integer total_questions 
    numeric accuracy 
    numeric band_score 
    uuid band_scale_id FK
    uuid grading_rule_id FK
    timestamptz initial_expires_at 
    timestamptz content_expires_at 
    text content_status 
    timestamptz content_deleted_at 
    text mode 
    integer time_limit_minutes 
  }
  attempt_section_states {
    uuid id PK
    uuid skill_attempt_id FK
    uuid section_id FK
    text status 
    timestamptz started_at 
    timestamptz completed_at 
    timestamptz listening_started_at 
    timestamptz recording_started_at 
    timestamptz recording_locked_at 
  }
  attempt_answers {
    uuid id PK
    uuid skill_attempt_id FK
    uuid question_id FK
    jsonb answer_data 
    numeric earned_score 
    integer correct_count 
    timestamptz updated_at 
  }
  submission_contents {
    uuid id PK
    uuid skill_attempt_id FK
    uuid section_id FK
    text text_content 
    text audio_path 
    text file_type 
    bigint file_size 
    numeric audio_duration 
    text recording_status 
    timestamptz updated_at 
    text question_key 
  }
  support_credits {
    uuid id PK
    uuid user_id FK
    text credit_type 
    date week_start 
    timestamptz valid_from 
    timestamptz expires_at 
    timestamptz used_at 
    timestamptz created_at 
    smallint weekly_slot 
  }
  grading_requests {
    uuid id PK
    uuid skill_attempt_id FK
    uuid used_credit_id FK
    text status 
    timestamptz requested_at 
    timestamptz assignment_deadline 
    uuid teacher_id FK
    timestamptz assigned_at 
    text cancel_reason 
    text cancel_note 
    timestamptz cancelled_at 
    uuid cancelled_by FK
  }
  grading_reviews {
    uuid id PK
    uuid grading_request_id FK
    uuid teacher_id FK
    uuid grading_rule_id FK
    text status 
    numeric overall_score 
    text general_comment 
    timestamptz updated_at 
    timestamptz published_at 
  }
  grading_scores {
    uuid id PK
    uuid grading_review_id FK
    uuid criterion_id FK
    text assessment_scope 
    uuid section_id FK
    numeric score 
    text comment 
  }
  credit_refunds {
    uuid id PK
    uuid grading_request_id FK
    uuid bonus_credit_id FK
    text status 
    timestamptz created_at 
    timestamptz refunded_at 
    text error_message 
  }
  ai_feedback_jobs {
    uuid id PK
    uuid skill_attempt_id FK
    uuid exam_skill_id FK
    uuid rubric_rule_id FK
    text mode 
    integerArray sections 
    text status 
    jsonb details 
    integer revision 
    timestamptz created_at 
    timestamptz updated_at 
    timestamptz lease_until 
    integer run_count 
    uuid used_credit_id FK
    jsonb previous_transcript 
    jsonb transcript_rows 
    jsonb retained_band 
  }
  ai_feedback_gemini_cooldowns {
    text project PK
    text model PK
    timestamptz retry_at 
  }
  ai_feedback_gemini_budget {
    boolean singleton PK
    integer reserved_requests 
    integer reserved_tokens 
    integer reserved_audio_seconds 
    bigint reported_tokens 
  }
  vocabulary_sets {
    uuid id PK
    text name 
    text description 
    text status 
    timestamptz created_at 
    timestamptz updated_at 
  }
  vocabulary_set_drafts {
    uuid set_id PK,FK
    integer revision 
    jsonb content 
    uuid updated_by FK
    timestamptz updated_at 
  }
  vocabularies {
    uuid id PK
    text word 
    text phonetic 
    jsonb definitions 
    text audio_url 
    jsonb sources 
    timestamptz fetched_at 
    text status 
    timestamptz created_at 
    timestamptz updated_at 
  }
  vocabulary_set_items {
    uuid id PK
    uuid set_id FK
    uuid vocabulary_id FK
    integer order_no 
  }
  vocabulary_image_assets {
    uuid id PK
    text bucket 
    text object_key 
    text mime_type 
    integer size_bytes 
    text source 
    text state 
    timestamptz created_at 
  }
  favorite_vocabularies {
    uuid id PK
    uuid user_id FK
    uuid vocabulary_id FK
    timestamptz created_at 
  }
  vocabulary_notes {
    uuid id PK
    uuid user_id FK
    uuid vocabulary_id FK
    text content 
    timestamptz updated_at 
  }
  flashcard_sessions {
    uuid id PK
    uuid user_id FK
    text source_type 
    uuid set_id FK
    integer total_cards 
    integer minimum_cards 
    integer reviewed_count 
    text status 
    boolean is_qualified 
    timestamptz started_at 
    timestamptz completed_at 
    text title 
    text finish_reason 
    integer elapsed_seconds 
  }
  flashcard_session_items {
    uuid id PK
    uuid session_id FK
    uuid vocabulary_id FK
    integer order_no 
    boolean is_reviewed 
    text self_rating 
    timestamptz reviewed_at 
  }
  study_goals {
    uuid id PK
    uuid user_id FK
    numeric overall_target 
    numeric listening_target 
    numeric reading_target 
    numeric writing_target 
    numeric speaking_target 
    integer daily_session_target 
    timestamptz effective_from 
  }
  learner_checkins {
    uuid user_id PK,FK
    timestamptz checked_in_at 
    date checkin_date PK
  }
  learning_activities {
    uuid id PK
    uuid user_id FK
    text activity_type 
    uuid attempt_id FK
    uuid flashcard_session_id FK
    timestamptz completed_at 
    date activity_date 
  }
  sample_answers {
    uuid id PK
    text title 
    text skill 
    text sample_type 
    text topic 
    text prompt 
    text content 
    uuid exam_id FK
    uuid section_id FK
    text status 
    uuid created_by FK
    timestamptz created_at 
    timestamptz updated_at 
    jsonb published_payload 
    integer published_revision 
    timestamptz published_at 
  }
  sample_answer_drafts {
    uuid sample_id PK,FK
    integer revision 
    jsonb payload 
    uuid updated_by FK
    timestamptz updated_at 
  }
  sample_media_assets {
    uuid id PK
    uuid sample_id FK
    text kind 
    text bucket 
    text path 
    text original_name 
    text mime_type 
    integer size_bytes 
    text state 
    uuid created_by FK
    timestamptz created_at 
  }
  sample_import_receipts {
    uuid request_key PK
    uuid created_by FK
    text payload_hash 
    text file_name 
    jsonb result 
    timestamptz created_at 
  }
  import_batches {
    uuid id PK
    uuid request_key 
    text import_type 
    text file_name 
    text temporary_path 
    text status 
    integer total_records 
    integer valid_records 
    integer error_records 
    uuid created_by FK
    timestamptz created_at 
    timestamptz completed_at 
    uuid exam_id FK
    text skill 
    text form 
    jsonb exam_receipt 
  }
  import_assets {
    uuid id PK
    uuid batch_id FK
    text file_name 
    text storage_path 
    text file_type 
    bigint file_size 
    text status 
  }
  import_errors {
    uuid id PK
    uuid batch_id FK
    text sheet_name 
    integer row_number 
    text field_name 
    text severity 
    text message 
  }
  announcements {
    uuid id PK
    uuid created_by FK
    uuid request_id 
    text title 
    text content 
    text audience 
    text status 
    integer revision 
    timestamptz scheduled_at 
    timestamptz sent_at 
    integer recipient_count 
    timestamptz created_at 
  }
  notifications {
    uuid id PK
    uuid recipient_id FK
    text event_key 
    text type 
    text title 
    text content 
    text reference_type 
    uuid reference_id 
    timestamptz created_at 
    timestamptz read_at 
  }
  notification_settings {
    text event_type PK
    text title_template 
    text body_template 
    boolean enabled 
    integer lead_hours 
    integer revision 
    uuid updated_by FK
    timestamptz updated_at 
  }
  support_reports {
    uuid id PK
    uuid owner_id FK
    uuid request_id 
    text content 
    text status 
    text reply 
    integer revision 
    timestamptz created_at 
    timestamptz updated_at 
  }
  support_report_updates {
    uuid report_id PK,FK
    integer revision PK
    uuid actor_id FK
    text previous_status 
    text status 
    text reply 
    timestamptz created_at 
  }
  audit_logs {
    uuid id PK
    uuid actor_id FK
    text actor_type 
    text action 
    text entity_type 
    uuid entity_id 
    jsonb change_data 
    text reason 
    timestamptz created_at 
  }
  system_settings {
    text key PK
    jsonb value 
    text description 
    timestamptz updated_at 
    uuid updated_by FK
  }
```
