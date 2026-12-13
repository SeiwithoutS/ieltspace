# Tổng hợp chấm AI và chấm giáo viên cho Speaking và Writing

Cập nhật ngày 13/12/2026. Các đợt thử chấm audio bên dưới được giữ để đối chiếu lịch sử.

## Phạm vi và trạng thái

Học viên mở kết quả bài Luyện tập đã lưu để chọn **Chấm bằng AI** hoặc **Gửi Giáo viên chấm**. Mỗi yêu cầu mới được chấp nhận dùng một lượt trong quỹ năm lượt miễn phí mỗi tuần. Nếu gửi AI rồi gửi giáo viên cho cùng bài, tổng cộng dùng hai lượt. Mở hộp thoại, gửi trùng, tải lại trang hoặc chấm lại đúng yêu cầu lỗi đủ điều kiện đều giữ nguyên số lượt.

**Speaking.** Groq Whisper phiên âm từng bản ghi. Gemini chỉ nhận văn bản theo Part. Khi có nhiều câu, Gemini nhận xét từng câu và cho một cặp điểm Từ vựng, Ngữ pháp chung cho cả Part nếu đủ dẫn chứng. Mạch ý có nhận xét bằng lời. Giáo viên nghe bản ghi, quyết định đủ bốn điểm và công bố kết quả. Bài cũ còn hạn thiếu toàn văn có thể phiên âm lại miễn lượt.

**Writing.** Gemini dùng rubric `writing-task-v4`. Backend kiểm tra dẫn chứng, tính điểm theo Task và tính band khi đủ dữ liệu. Khi nhà cung cấp gặp lỗi, backend xử lý theo mã lỗi, khóa và hạn mức của từng project. Thông tin model và nguồn phiên âm chỉ phục vụ đối chiếu kỹ thuật.

- [Kiểm tra ngày 13/12](2026-12-13-ra-soat-toan-du-an.md#speaking-từ-bản-chép-lời) · [Đối chiếu rubric và bài mẫu](#đối-chiếu-rubric-ielts-và-bài-mẫu-công-khai) · [Báo cáo từng đợt](#phụ-lục-báo-cáo-theo-từng-đợt).

## Công việc đã thực hiện

| Task | Trạng thái theo mã hiện tại |
|---|---|
| AI-WS-01 | Hợp đồng kết quả v1 dùng chung cho hai kỹ năng. Có fixtures cho phạm vi, trạng thái, điểm thiếu và ba dạng dẫn chứng. |
| AI-WS-02 | API ghi và đọc một job cho mỗi cặp lượt kỹ năng và chế độ. Kiểm chủ bài, phiên bản đề, loại bài, hạn lưu và chống gửi trùng. Writing và Speaking có thể chấm lại lỗi đủ điều kiện khi bài còn hạn bằng lượt đã dùng. |
| AI-WS-03 | Worker cho Speaking và Writing, tối đa ba lần nhận job. Có thời hạn giữ quyền xử lý để tiến trình khác nhận lại khi restart. Kết quả và dẫn chứng hết hạn được dọn. |
| AI-WS-04 | Danh sách khóa Gemini ngăn bằng dấu phẩy. Backend lưu giờ chờ quota và thử key hoặc model kế tiếp. App đã gỡ trần gọi Gemini tích lũy. |
| AI-WS-05 | Trạng thái và kết quả nằm trong giao diện chính dưới nhãn **Chấm bằng AI**. F5 đọc lại cùng job. Các trang HTML thử đã được gỡ. |
| AI-WS-06 | Chấm AI có sẵn trong luồng học viên cho bài luyện của mình. Đã kiểm Edge với Gemini và Groq thật trên bài mẫu ở đợt trước. |
| AI-S-01 | Đã chốt Groq từ bản ghi lưu và gỡ Web Speech khỏi frontend và API Speaking. Safari và quy trình với micro thật còn chờ thiết bị và bộ bài phù hợp. |
| AI-S-02 | Worker dùng Groq Whisper cho bản ghi Speaking đã lưu. Đã xác nhận đúng Part, câu và bản ghi, cùng ca lỗi quyền, MIME, upload, kho và hết hạn. Đã đo tỷ lệ lỗi từ trên bộ đối chứng tổng hợp nhỏ. |
| AI-S-03 | Nhận xét từ transcript theo Part, kiểm dẫn chứng trích đúng câu. Có nhận xét mạch ý, từ vựng và ngữ pháp. Chế độ này không có điểm phát âm, độ trôi chảy hay band Speaking toàn bài. |
| AI-S-04 | Job Speaking hiện Part, bản chép lời theo từng câu, trích dẫn và lý do thiếu điểm sau F5. Nguồn phiên âm được lưu trong dữ liệu job. Đối chiếu với giáo viên còn mở. |
| AI-S-05 | Đã thử xử lý bản ghi WebM/Opus, MP4/AAC và WAV. Điểm audio thang 100 nằm trong kết quả thử trước đây. Chấm bản ghi âm hiện dùng luồng gửi giáo viên. |
| AI-S-06 | Giữ kết quả và bằng chứng đã lưu của bài cũ. Speaking mới chỉ có hai điểm AI theo Part. Band Speaking do giáo viên quyết định sau khi đánh giá đủ bốn tiêu chí. |
| AI-S-07 | Có công cụ hiệu chuẩn và bài kiểm nhiễu tổng hợp. Thiếu bộ Speaking có đủ ba Part, bản chép lời, phiếu chấm độc lập và biến thể giọng Việt, micro thật, tiếng nền. |
| AI-W-01 | Lấy đề, form, nội dung từng Task và ảnh Task 1 Academic từ đúng phiên bản đã lưu. Có bộ ca biểu đồ, bản đồ, quy trình, General và dữ liệu cũ hoặc thiếu. |
| AI-W-02 | Writing dùng `writing-task-v4`, chấm bốn tiêu chí theo Task và kiểm dẫn chứng. Thiếu ảnh, bài ngắn, lạc đề và thiếu Task có phản hồi theo phần còn căn cứ. Đã thử Gemini thật trên bài General Task 1 và Academic Task 2 tự tạo. |
| AI-W-03 | Có band từng Task nếu đủ căn cứ. Band Writing dùng điểm thô hai Task theo trọng số 1:2 và làm tròn một lần. Đã kiểm mốc làm tròn và các ca thiếu điểm. |
| AI-W-04 | Giao diện kết quả hiện từng Task, trích dẫn và ưu tiên cải thiện. F5 giữ Task đang xem và không ghi vào điểm giáo viên. |
| AI-W-05 | Có công cụ hiệu chuẩn và đã kiểm bằng dữ liệu mẫu. Thiếu bộ Academic và General có hai giáo viên chấm độc lập để kết luận sai số thực tế. |

## Kiểm tra và bằng chứng

### Kết quả kiểm tra ngày 13/12/2026

| Phạm vi | Kết quả |
|---|---|
| Phản hồi sai ở Part 1 | Kiểm tra Supabase chỉ đọc ghi nhận đủ 5/5 câu đã phiên âm, mã lỗi `INVALID_PROVIDER_RESPONSE`. Không có phản hồi thô để xác định trường sai. Với Part nhiều câu, Gemini chọn mã đoạn và backend lấy nguyên văn đúng câu. |
| Chấm lại Speaking | **Chấm lại bằng AI** dùng lại yêu cầu lỗi định dạng còn hạn. Bản chép lời trùng mã câu và phiên bản ghi âm được dùng lại. Worker từ chối chấm audio AI. |
| Gemini thật | Văn bản tự tạo với 5 câu Part 1, 1 câu Part 2 và 3 câu Part 3 đều trả hai điểm mỗi Part. Part 1 và Part 3 trả đủ nhận xét từng câu. Chưa đo sai số so với giáo viên. |
| Phiếu giáo viên | Mục ngắn Speaking chỉ có Từ vựng và Ngữ pháp. Mục chi tiết giữ bản chép lời, dẫn chứng và nhận xét mạch ý. Chỉ phiếu mới tự điền điểm hợp lệ. F5 giữ bản nháp, kể cả ô giáo viên đã xóa. Cả Speaking và Writing đều bỏ khối hướng dẫn màu vàng. |
| Edge 159 với bài mẫu và dịch vụ mô phỏng | Học viên giữ bảng bốn tiêu chí cũ. Các điểm thiếu và band chưa có hiển thị dấu gạch ngang. Số lượt từ 5 còn 4 sau chấm AI, còn 3 sau gửi giáo viên. Giáo viên công bố 7,5 và học viên xem lại được sau F5. Phiếu Writing vẫn có bốn nhận xét và bốn điểm gợi ý. |
| Kiểm tra mã | Build backend và frontend đạt. 67 kiểm thử backend và 19 kiểm thử frontend đạt, không bỏ qua ca nào trong các bộ đã chọn. Vite còn cảnh báo import tĩnh và động của `attempt-sync.ts`. Đợt này không cần migration mới và chưa triển khai. |

Xem [chi tiết cách kiểm tra](2026-12-13-ra-soat-toan-du-an.md#speaking-từ-bản-chép-lời). Các mục tiếp theo ghi nhận hành vi và kết quả theo thời điểm từng đợt.

### Rà soát trước khi đưa lên Git

| Kiểm tra | Môi trường | Kết quả |
|---|---|---|
| Nhãn, kết quả cũ và F5 | Edge 158, dữ liệu mẫu giả lập | Không hiện tên nhà cung cấp và model ở Writing, chấm bản chép lời, kết quả Speaking đã lưu hoặc phần phiên âm lại. F5 giữ bản chép lời, nhận xét, điểm và Task đang xem. Đã thử chuyển sang giáo viên và phục hồi sau lỗi đọc 503. |
| Build và kiểm thử | Local, PGlite | Build backend và frontend thành công. 103 kiểm thử backend liên quan chấm điểm và 196 kiểm thử frontend đạt. |
| Tệp đang thay đổi | Git, nhánh `THuong` | Các tệp nằm trong backend, frontend và tài liệu. `.env` thật và tệp thử trong `.tmp` được Git bỏ qua. |

### Kiểm thử các đợt trước

| Kiểm tra | Môi trường | Kết quả |
|---|---|---|
| Backend | Typecheck, build và bộ local có PGlite | 180 test đạt, 5 bỏ qua, 0 lỗi. Ba file kiểm thử rộng ngoài AI phụ thuộc PostgreSQL riêng không nằm trong lệnh local. |
| Frontend | Build và Node test với loader TypeScript | 203 test đạt, 0 lỗi. Bản build chỉ có `index.html`. |
| Speaking từ transcript và từ audio | Edge 158.0.4370.45, API và worker local, PGlite, provider mô phỏng | Gửi đúng bản ghi đã lưu. F5 đọc lại cùng job, trích dẫn và mốc thời gian. Kiểm thiếu dẫn chứng, band đủ ba Part, quyền chủ bài, hết hạn, retry và tab ẩn. |
| Writing Academic và General | Edge cùng môi trường trên | Academic đủ hai Task và ảnh Task 1, chuyển Task bằng bàn phím, giữ Task sau F5, hiện riêng điểm giáo viên. General một Task chỉ hiện phần đó. Cả hai giữ đúng job. |
| Điểm vào và giao diện | Edge, API mô phỏng | Đi từ Lịch sử và Hoàn thành đến kết quả của lượt mẫu. Kiểm 8 tổ hợp kích thước và sáng/tối. Bản build production qua 4 kích thước cho giao diện xem trước và không phát sinh yêu cầu ghi AI. |
| Sự cố trong bài kiểm Speaking trước | Edge, tái hiện bằng đúng câu nhận xét đã gặp timeout | Bộ chọn so khớp nguyên văn tìm 0 phần tử vì cùng ô còn chứa lý do và dẫn chứng. Tìm trong vùng nhận xét xác nhận câu đó hiện 3 lần sau F5 với fixture. Đây là lỗi của bộ chọn kiểm thử. |
| Đọc trạng thái gặp lỗi tạm thời | Edge, trả 503 cho một lần đọc job đã gửi | Bảng dừng tự cập nhật sau lỗi và không gửi GET trong hơn một chu kỳ 3 giây. Nút **Kiểm tra lại** đọc lại được trạng thái mà không gửi thêm POST. |
| Kết quả provider thật đã ghi nhận | Edge, PostgreSQL nội bộ, mẫu tổng hợp | Groq chép đúng 7 từ của câu 4 giây. Gemini trả nhận xét cho hai kỹ năng. Writing có 4 tiêu chí và 12 trích dẫn sau F5, Gemini báo 897 token. Lần đó dùng 1 request Groq và 4 request Gemini. Đợt rà soát này dùng phản hồi mô phỏng. |

### Kiểm lại sau khi sửa kết quả Speaking và chốt Groq

| Kiểm tra | Môi trường | Kết quả |
|---|---|---|
| Nghe mốc và nguồn transcript sau F5 | Edge 158.0.4370.45, Chrome 158.0.8127.108, job mẫu qua API và worker, PGlite, provider mô phỏng | Cả hai trình duyệt hiển thị nguồn Groq cho câu đã phiên âm sau F5. Nút dẫn chứng của revision 2 bắt đầu ở 1,00 giây và dừng ở 2,95 giây. Yêu cầu revision 1 trả 409. |
| Mất mạng và lỗi GET | Edge và Chrome, ngắt một GET trong lúc job đang chạy và thử 503 | Tự đọc lại trạng thái và xóa báo lỗi khi có phản hồi mới. F5, tự đọc, kiểm tra bằng tay và mở lại từ lịch sử đều không phát sinh job trùng. Tab ẩn tạm dừng polling. |
| Hồi quy Speaking và Writing | Edge và Chrome, 8 tổ hợp cửa sổ và giao diện mỗi trình duyệt | Đạt hai chế độ Speaking và cả Writing Academic, General. Giữ Task sau F5, xử lý quyền, hết hạn và ngân sách. |
| Build và bộ test hiện tại | Local, PGlite, Edge cho bản build production | Typecheck và build đạt. Backend 181 đạt và 5 bỏ qua. Frontend 196 đạt sau khi bỏ 7 ca của Web Speech. Giao diện xem trước production qua 4 kích thước, không gửi yêu cầu chấm AI. |
| Đo WER với Groq Whisper thật | `whisper-large-v3-turbo`, WAV tổng hợp có lời chép chuẩn | Mỗi bản có 16 từ, khớp cả bản yên, nhiễu 12 dB và nhiễu 4 dB. Tổng 48 từ đối chiếu, 0 lỗi từ, WER 0% trên ba biến thể. Độ trễ lần lượt 876, 523 và 532 ms. Dùng 3 request, tổng 26,22 giây audio theo Groq. |

Kiểm thử chấm đầu-cuối dùng provider mô phỏng. Lượt Groq thật chỉ đo phiên âm từ bộ WAV tổng hợp. Ba biến thể cùng một lời đáp, nên số đo chưa đại diện cho người nói khác giọng hoặc bản ghi thực tế.

### Năm lượt chấm mỗi tuần và đối chiếu rubric

- Năm lượt dùng chung cho Writing/Speaking, Giáo viên/AI khi luồng tương ứng có quyền. Mỗi job AI mới hoặc yêu cầu Giáo viên mới dùng một lượt. Gửi lặp hoặc worker chạy lại cùng job không trừ lại. Tuần đổi lúc 00:00 thứ Hai giờ Việt Nam. Bonus và hoàn yêu cầu Giáo viên giữ quy tắc hiện hành.
- Migration 33 giữ lượt tuần cũ ở ô đầu và gắn job mới với lượt đã trừ. Đã kiểm hai kênh cùng gửi khi còn một lượt, chỉ một yêu cầu được nhận. Hết lượt, gửi lại, đổi tuần và không tạo debit dư đều có ca kiểm. Cấu hình production và PostgreSQL dùng chung chưa thay đổi.
- Prompt v2 cho Writing, Speaking transcript và Speaking audio diễn giải tiêu chí IELTS riêng, phân biệt lỗi lặp với lỗi lẻ, đánh giá theo đúng đề và dẫn chứng. Mẫu công khai dùng để đối chiếu quy tắc và phạm vi điểm công bố. Hai bài chạy thật đều tự tạo. [Nguồn và giới hạn bộ mẫu](#đối-chiếu-rubric-ielts-và-bài-mẫu-công-khai).

| Phản hồi API thật | Kết quả |
|---|---|
| Speaking transcript, câu tổng hợp 4 giây | Groq chép đúng 7 từ. Gemini nhận xét đúng câu trả lời về quê hương và cấu trúc câu đơn, kèm 3 trích dẫn. Bốn ô điểm để trống vì mẫu quá ngắn và không dùng chế độ chấm audio. |
| Writing General Task 1, thư tự tạo đủ 150 từ | Gemini trả 8/8/8/8 và backend tính band Task 1 là 8,0. 12 trích dẫn khớp bài gốc. Nhận xét nhận diện đúng mục đích thư, ba yêu cầu và bố cục. Một số gợi ý cải thiện còn chung. Điểm 8,0 chưa có band giám khảo để xác nhận. |
| Edge, POST, F5 và lượt còn lại | Hai bài tạo hai job, 2 POST. F5 trả lại đúng job và các nhận xét; còn 3 lượt. Tổng cộng 1 request Groq và 4 request Gemini. |
| Điều kiện công bố | Giữ pilot nội bộ. Chưa có số đo đủ để duyệt chất lượng band ở cấp kỹ năng và chưa xác minh cấu hình 18+ phù hợp điều khoản provider cho ứng dụng của người học. [Điều kiện mở thử](../intent/dieu-kien-mo-thu-cham-ai.md). |

### Đối chiếu thử với bài IELTS có band giám khảo

- Chọn hai bài **Academic Writing Task 2** cùng đề, band giám khảo 5,5 và 7,5. Nguồn có nhận xét về cả bốn tiêu chí và chỉ công bố band từng Task. Chọn thêm bảy lượt hỏi đáp trong transcript **Speaking Part 3** của Monika. Band 8 ở nguồn thuộc cấp Speaking, nên chỉ đối chiếu nhận xét về mạch ý, từ vựng và ngữ pháp trong đoạn trích. [Writing Task 2, bài 1](https://takeielts.britishcouncil.org/sites/default/files/%5Bdownloads%5D/ielts-academic-writing-example-responses-to-parts-1-and-2-with-band-scores-and-examiner-comments_1.pdf#page=4) · [Writing Task 2, bài 2](https://takeielts.britishcouncil.org/sites/default/files/%5Bdownloads%5D/ielts-academic-writing-example-responses-to-parts-1-and-2-with-band-scores-and-examiner-comments_1.pdf#page=5) · [Speaking, transcript và nhận xét giám khảo](https://ielts.org/organisations/ielts-for-organisations/understanding-ielts-scoring/resources-for-setting-your-ielts-scores).
- Chạy suy luận cục bộ qua `llama.cpp` và đấu nối vào cùng bộ xử lý, schema và bước kiểm dẫn chứng của ứng dụng. Adapter thử nghiệm dùng định dạng JSON và giới hạn độ dài nhận xét, giữ nguyên rubric. Chỉ đưa đề và bài làm vào mô hình. Band và nhận xét giám khảo được đối chiếu sau khi nhận phản hồi. Bài mẫu nằm trong thư mục làm việc cục bộ do quyền dùng lại qua dịch vụ miễn phí chưa được xác nhận. [Điều khoản IELTS](https://ielts.org/legal/ielts-copyright-and-trade-mark-statement) · [Điều khoản dữ liệu Gemini API](https://aistudio.google.com/docs/terms#data-use-unpaid).
- Dùng Qwen2.5-3B cho lượt chạy sơ bộ. Bộ kiểm dẫn chứng đã từ chối phản hồi của cả hai bài Writing và đoạn transcript Speaking. Đợt đối chiếu chi tiết dùng Qwen3-4B-Instruct-2507 Q4_K_M và phần chữ trích trực tiếp từ PDF Writing, giữ lỗi chính tả của thí sinh. [Mô hình Qwen3](https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507) · [Trọng số lượng tử hóa sử dụng](https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF/blob/75818336d16b082f8427aeac9d13afb6e7b983d9/Qwen3-4B-Instruct-2507-Q4_K_M.gguf).

| Bài mẫu | Điểm có thể đối chiếu | Nhận xét và bằng chứng |
|---|---|---|
| Academic Task 2, bài 1 | Giám khảo **5,5**. Ứng dụng để trống band vì bài có 198 từ, dưới ngưỡng 250 từ của luồng thử. | Backend nhận bốn nhận xét và bốn trích dẫn khớp văn bản. AI đồng ý rằng ý cần triển khai thêm và từ ngữ thiếu chính xác. AI đánh giá chưa rõ lập trường, trong khi giám khảo thấy lập trường rõ ngay từ đầu. AI cũng nhầm khi cho rằng một câu có chủ ngữ rõ ràng bị thiếu chủ ngữ. Edge mở lại đúng nội dung và trạng thái sau F5. |
| Academic Task 2, bài 2 | Giám khảo **7,5**. AI **7,0**, thấp hơn **0,5 band** ở cùng Task. Bốn điểm AI theo thứ tự tiêu chí là `7/7/7/7`. | AI nhận ra lập trường, lý do chính, bố cục và phạm vi cấu trúc câu. AI bỏ qua việc thí sinh cân nhắc ý kiến đối lập và dùng ngôn ngữ giảm mức khẳng định, hai điểm giám khảo ghi nhận. AI cũng gán lỗi thiếu chủ ngữ cho một cấu trúc có chủ ngữ. Cả bốn trích dẫn ở trường dẫn chứng khớp văn bản, nhưng một cụm AI nêu trong nhận xét từ vựng không xuất hiện nguyên văn trong bài. |
| Speaking, đoạn Part 3 của Monika | Band **8,0** của nguồn thuộc cả kỹ năng Speaking. Hai điểm 7 cho từ vựng và ngữ pháp trong phản hồi thô bị từ chối. Không có cặp điểm cùng phạm vi để tính chênh lệch. | Phản hồi thô ghi nhận từ vựng cụ thể, câu phức và ý được phát triển, tương đồng với một số nhận xét của giám khảo. AI ít chỉ ra các lỗi dùng từ và cấu trúc lẻ. Một trong ba trích dẫn bỏ một từ lặp trong transcript nên backend trả `INVALID_FEEDBACK_RESPONSE`. Ca kiểm chỉ dùng transcript. Phát âm, tốc độ và ngắt nghỉ cần audio. |

- Edge 158 gửi hai job Writing trên cơ sở dữ liệu thử cục bộ. Hai lần F5 đọc lại đúng job, trạng thái, nhận xét và band Task 2 nếu có. Tổng cộng hai POST. `overallBand` để trống cho cả hai lượt chỉ có Task 2. Hai mẫu tham chiếu chỉ có một band mỗi Task nên mức 7/7/7/7 chưa có điểm giám khảo tương ứng để so. Chỉ có một cặp band hợp lệ, chưa đủ tính sai số đại diện.
- Kiểm dẫn chứng phát hiện trích dẫn bị thay đổi trong trường dẫn chứng. Nhận xét tự do vẫn có thể diễn giải sai hoặc nêu cụm từ ngoài bài dù các trường dẫn chứng hợp lệ. Lượt này chưa đo độ chính xác của Gemini hay Groq trên bộ mẫu. Pilot tiếp tục giới hạn nội bộ.

### Mở luồng chấm AI cho tài khoản học viên

AI-WS-06 ngày 06/12/2026. Trang hoàn thành, lịch sử và kết quả dùng luồng chấm trên bài luyện Speaking/Writing đã hoàn thành và còn hạn. Điểm và nhận xét được lưu riêng theo job. Một job mới trừ một trong năm lượt tuần dùng chung với giáo viên. Bản local bật bằng `AI_FEEDBACK_LEARNERS_ENABLED`, `AI_FEEDBACK_WORKER_ENABLED` và `VITE_AI_FEEDBACK_LEARNERS_ENABLED`. Đợt chạy local có trần 24 request Gemini, 96.000 token dự trù và 600 giây audio gửi Gemini, theo các cờ Free Tier đã xác nhận.

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Speaking | Edge, Groq Whisper và Gemini 3.5 Flash-Lite thật, PostgreSQL cô lập | Groq phiên âm đúng 7 từ từ một đoạn 4 giây tự tạo. Gemini trả nhận xét với ba trích dẫn khớp transcript. Ứng dụng giữ band trống vì lượt chỉ có một câu ngắn. F5 đọc lại đúng job, nhận xét và nguồn transcript. |
| Writing | Edge, Gemini 3.5 Flash-Lite thật, PostgreSQL cô lập | Lá thư General Task 1 tự tạo nhận band tham khảo **8,0**, bốn tiêu chí và 12 trích dẫn khớp bài. Band toàn kỹ năng để trống. F5 đọc lại đúng job và kết quả. Mẫu chưa có điểm giám khảo. |
| Quyền và hạn mức | Backend chạy `NODE_ENV=production` trong bài kiểm Edge, cờ học viên bật, cả hai danh sách ID trống | Bài của tài khoản khác và bài Thi thật trả 404 khi đọc hoặc gửi. Hai lượt hợp lệ tạo đúng hai job và dùng hai lượt hỗ trợ. F5 không tạo POST mới, số dư còn ba lượt. Tổng một request Groq và bốn request Gemini. |
| Migration | Supabase chính | Áp dụng 30–33 trong một giao dịch. Kiểm tra bảng job, lease, hạn mức Gemini, index tuần và liên kết lượt chấm. Số lượt và số lượt đã dùng trước/sau khớp. RLS đang bật và role `anon`/`authenticated` không đọc trực tiếp bảng job. |
| App local đang chạy | Giao diện cổng 4450, API cổng 4451 | Giao diện và health API trả HTTP 200. Worker AI chạy với Supabase chính. Giữ hai tiến trình đang chạy trên cổng 3000–3001. |
| Build và hồi quy | Local, PostgreSQL cô lập | Build frontend/backend đạt. 48 kiểm thử backend đạt, gồm kiểm quyền chủ bài và revision đối với tuyến nghe lại dẫn chứng. Kiểm tra chỉ đọc trên Supabase chính cho thấy một đề Speaking và hai đề Writing đang công bố đều có rubric gắn sẵn. |

### Dữ liệu gửi tới Gemini Free

- Gemini Free có thể dùng đầu vào và đầu ra để phát triển dịch vụ. Vì chưa xác nhận quyền chuyển bộ bài mẫu IELTS công khai cho dịch vụ như vậy, lần đối chiếu band trước dùng Qwen chạy cục bộ. Lượt kiểm Edge của bản học viên dùng bài tự tạo. Trong ứng dụng, Writing gửi bài viết để nhận xét. Speaking gửi transcript và có thể gửi thêm bản ghi tùy chế độ. [Điều khoản Gemini về dữ liệu](https://aistudio.google.com/docs/terms#data-use-unpaid) · [Điều khoản bản quyền IELTS](https://ielts.org/legal/ielts-copyright-and-trade-mark-statement).

### Kiểm lại app học viên tại địa chỉ chính

- Chấm AI và worker bật mặc định trong app. Chỉ chủ bài luyện đã lưu có thể gửi và đọc kết quả qua API học viên. Khách nhận 401. Giáo viên và Quản lý nhận 403 từ guard học viên. Học viên khác nhận 404. Thiếu cấu hình xử lý bị chặn trước khi trừ lượt.
- Kiểm tra chỉ đọc trên Supabase `vnssjipyagfqunskgvke` xác nhận đủ bảng job, bộ đếm/cooldown Gemini, lease, retry, liên kết lượt và index tuần. Ba bảng AI bật RLS, `anon` và `authenticated` không đọc hoặc ghi trực tiếp. Một đề Speaking và hai đề Writing đang công bố đều gắn rubric.
- Edge 158 trên `http://localhost:3000` gửi hai bài tự tạo bằng học viên thử vào backend cổng 3001 và worker dùng Supabase chính. Speaking dùng Groq Whisper và Gemini, có ba trích dẫn và giữ band trống. Writing General Task 1 có band tham khảo 8,0 và 12 trích dẫn. Hai lượt F5 đọc lại đúng job và kết quả, còn ba trong năm lượt tuần. Tài khoản, hai bài thử, đề ẩn, thông báo thử và tệp thu thử đã được dọn.
- Build frontend/backend đạt, 65 kiểm thử backend liên quan và 196 kiểm thử frontend đạt. Ba bộ kiểm thử quản lý đề cần kết nối DB ngoài sandbox nên lượt kiểm tra toàn bộ trong sandbox không hoàn tất. Không chạy các bộ ghi dữ liệu quản lý đề trên Supabase chính.
- Chủ dự án xác nhận địa chỉ sử dụng là cổng 3000. Hai tiến trình thử riêng cổng 4450–4451 đã dừng.

### Một lượt chấm cả Speaking transcript và audio

- Đối chiếu đúng lượt Cambridge IELTS Academic 18 · Test 1, Part 2 trên Supabase bằng metadata. `provider=GEMINI`, model `gemini-3.5-flash-lite`, prompt `speaking-transcript-v2`. `transcript_source=GROQ_WHISPER`. Dòng tóm tắt trong ảnh là nhãn của ứng dụng. Ca kiểm chỉ đọc metadata nhà cung cấp.
- Một nút gửi Speaking tạo một job và trừ một lượt. Worker dùng Groq Whisper lấy transcript và mốc thời gian từ mỗi clip. Gemini chấm từ vựng/ngữ pháp trên text và độ trôi chảy/mạch lạc/phát âm trong yêu cầu riêng có audio. Gemini nhận audio theo phương án người dùng xác nhận. [Groq Speech to Text](https://console.groq.com/docs/speech-to-text).
- Backend ghép bốn tiêu chí và làm tròn trung bình một lần về nửa band. Band toàn kỹ năng cần đủ bằng chứng của cả ba Part. Bài luyện Part hiển thị band phần đó nếu đủ bốn điểm. Kết quả cũ chỉ có transcript vẫn mở được và ghi rõ nguồn Gemini.
- Edge trên `http://localhost:3000` dùng một bản ghi tự tạo ngắn. Một POST chuyển số dư từ 5 xuống 4. Cả hai mục Gemini có tổng cộng bốn dẫn chứng. F5 đọc lại đúng kết quả và nguồn Groq. Band để trống vì câu nói chưa đủ dài. Đã dọn dữ liệu thử. 61 kiểm thử backend đạt, gồm kiểm tra dùng một lần phiên âm, hai lần đánh giá, dẫn chứng đúng nguồn và ví dụ làm tròn toàn kỹ năng từ 6, 7, 6, 6 ra 6,5.

### Chấm AI dùng luồng học viên thông thường

- Bỏ công tắc hiển thị và khởi chạy worker trong backend/frontend. Xóa cấu hình ID bài mẫu và phần giao diện minh họa khỏi luồng học viên. API xác thực chủ bài và trạng thái Luyện tập. Worker Speaking/Writing chạy cùng backend và dọn kết quả theo hạn lưu. Cấu hình khóa và hạn mức vẫn áp dụng cho yêu cầu tới Gemini và Groq.
- Lỗi dịch vụ khi gửi chấm và job `FAILED` hiển thị hộp thoại **Chấm AI đang gặp sự cố**. Nút **Mở lịch sử bài làm** đưa học viên tới luồng gửi giáo viên hiện có. Chọn nút này không tạo yêu cầu chấm hay trừ lượt. Khi backend trả thiếu dẫn chứng sau chấm, giao diện giữ trạng thái kết quả tương ứng.
- Kiểm Edge trên app cổng 3000 với API giả lập lỗi 503 và job thất bại. Hộp thoại xuất hiện ở cả hai ca, chỉ hiện một lần khi đọc lại cùng job trong trang. Ca thiếu dẫn chứng không hiện hộp thoại. Đường dẫn sang Lịch sử mở được nút gửi giáo viên. Build backend/frontend đạt, 66 kiểm thử backend liên quan và 196 kiểm thử frontend đạt.

### Chấm thêm audio cho bài Speaking đã chấm bản chép lời

- Trang kết quả hiện **Chấm thêm bản ghi âm** cho chủ bài đã có kết quả bản chép lời và bản ghi còn hạn. **Kiểm tra lại** đọc trạng thái. Job chấm bổ sung dùng đúng phạm vi, cùng mã yêu cầu và lượt đã dùng. Gemini đánh giá bản ghi và bản chép lời riêng. Groq Whisper phiên âm. [Gemini audio](https://ai.google.dev/gemini-api/docs/audio) · [Groq Speech to Text](https://console.groq.com/docs/speech-to-text).
- Nhận xét cũ vẫn đọc được khi job đang xử lý, gặp lỗi hoặc trả thiếu bằng chứng. Khi có kết quả đầy đủ hoặc bài hết hạn, worker xóa bản nhận xét dự phòng. Bài luyện một Part hiện band phần đó khi đủ bốn tiêu chí.

| Kiểm tra | Môi trường | Kết quả |
|---|---|---|
| Cùng job, gửi đồng thời, quyền chủ bài, lỗi cấu hình và hết hạn | PostgreSQL cô lập, API backend | 49 kiểm thử backend liên quan đạt. Hai yêu cầu giữ cùng job và số lượt, kết quả cũ đọc lại được khi thiếu dẫn chứng, hết hạn dọn nội dung dự phòng. |
| Nút chấm bổ sung, popup, hai phần chấm và F5 | Edge 158, app cổng 3000, API mô phỏng | Nút dùng được với số dư bằng 0. Kiểm việc bấm từ bàn phím, giữ nhận xét cũ nếu lỗi và hiển thị band Part sau F5. 196 kiểm thử frontend đạt. Build frontend và backend đạt. |
| Cột nhận xét dự phòng | Supabase chính | Áp dụng migration 34 và xác nhận ràng buộc, cột PostgreSQL và quyền truy cập bảng. |

Ca kiểm mới dùng bài mẫu. Có thể tái hiện ở Edge bằng `node .tmp/qa-ai-transcript-upgrade-edge.mjs`. Bản ghi của người học chỉ gửi khi người học bấm nút. [API](../API.md#lưu-yêu-cầu-và-kết-quả-chấm-ai-ws) · [Migration](../csdl/34_ai_feedback_previous_transcript.sql).

### Kiểm tra Groq Whisper và lỗi chấm bổ sung

- Đọc metadata trên Supabase chính. Job Speaking Part 2 chuyển sang `FAILED` lúc 08:25:34 ngày 06/12/2026 (giờ Việt Nam) sau hai lần chạy. Mã cuối là `INVALID_PROVIDER_RESPONSE`. Job giữ nhận xét bản chép lời cũ. Mã này không chỉ ra bước xử lý cụ thể. Lần kiểm tra chỉ đọc trạng thái.
- Groq Whisper cung cấp bản chép lời, mốc từng từ/đoạn và chỉ số nhận diện. API không có điểm phát âm, độ trôi chảy hay band để dùng cho IELTS. Chưa đổi luồng chấm. [Groq Speech to Text](https://console.groq.com/docs/speech-to-text) · [IELTS Speaking Band Descriptors](https://ielts.org/cdn/ielts-guides/ielts-speaking-band-descriptors.pdf).

### Tách hai lượt Speaking và thử Azure Pronunciation Assessment

> Kết quả của đợt thử trước. Trạng thái học viên hiện tại được ghi ở mục [Chấm bản ghi âm và chuyển sang chấm giáo viên](#chấm-bản-ghi-âm-và-chuyển-sang-chấm-giáo-viên).

#### Phạm vi và trạng thái

Bài Luyện tập đã lưu dùng hai nút **Chấm bản chép lời** và **Chấm bản ghi âm**. Đã có mã, migration và kiểm thử hai job. Phần Azure đang chờ resource F0 của dự án để xác nhận điểm trả về thật.

#### Công việc đã thực hiện

- Groq Whisper phiên âm cho job văn bản. Gemini nhận transcript và câu hỏi, trả nhận xét mạch ý và điểm từ vựng, ngữ pháp nếu đủ dẫn chứng. Azure nhận audio từ đúng revision trong job riêng, chấm nói tự do `en-US` và trả độ chính xác phát âm, độ trôi chảy thang 100.
- Azure Speech SDK xử lý liên tục, FFmpeg chuyển WebM/Opus, MP4/AAC và WAV về PCM 16 kHz mono. Giữ mốc nghe lại và dùng worker riêng để job văn bản có thể chạy trong lúc Azure xử lý. Tùy chọn prosody tính thêm phí được để mặc định tắt. [Azure Pronunciation Assessment](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment) · [Giá Azure Speech](https://azure.microsoft.com/en-us/pricing/details/speech/).
- Mỗi chế độ chấp nhận một job trên mỗi lượt kỹ năng. Gửi trùng trả cùng job. Thiếu cấu hình F0 bị chặn trước khi dùng lượt. Kết quả kết hợp cũ và nhận xét dự phòng còn đọc được. Supabase giữ số job, lượt đã dùng và nhận xét dự phòng sau migration 35.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả |
|---|---|---|
| Hai job và lượt, lỗi cấu hình, hết hạn, quyền sở hữu, chống trùng | PostgreSQL cô lập và API | 51 kiểm thử backend liên quan đạt. Đọc riêng dữ liệu Azure và Gemini. Thiếu F0 giữ nguyên số lượt. |
| Gửi và đọc lại hai kết quả sau F5 | Edge 158, API mô phỏng và tệp audio thật | Số lượt 5 → 4 → 3. Hiện 78,5 và 81,25 trên thang 100 của phản hồi giả lập. Phát lại đúng đoạn 1,2–2,6 giây theo revision. 196 kiểm thử frontend đạt. |
| Phiên âm và chấm transcript từ một mẫu | Groq và Gemini thật, WAV tổng hợp 8,74 giây | Groq phiên âm 16 từ. Gemini nhận text, trả ba mục nhận xét và sáu dẫn chứng; thiếu độ dài để ước tính điểm. |
| Hợp đồng dữ liệu và giải mã | Build TypeScript, FFmpeg cục bộ | Build frontend/backend đạt. WAV, WebM/Opus và MP4/AAC giải mã được. Phản hồi Azure giả lập thiếu clip chỉ lưu phần có dẫn chứng. |

#### Phần còn mở

- Chưa có Azure Speech F0 nên ca gọi mẫu dừng trước khi gửi audio. Chưa có dữ liệu Azure thật để đối chiếu. Tài liệu IELTS đánh giá cả khả năng nghe hiểu, trọng âm, ngữ điệu, độ trôi chảy và mạch lạc. Hai chỉ số Azure căn bản đo phạm vi khác và không đủ để suy ra band bằng đổi tỷ lệ. [IELTS Speaking Band Descriptors](https://ielts.org/cdn/ielts-guides/ielts-speaking-band-descriptors.pdf).

#### Bước tiếp theo

1. Tạo resource Speech gói Free F0. Thêm `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` và `AZURE_SPEECH_FREE_TIER_CONFIRMED=true` vào `backend/.env`.
2. Dùng `node .tmp/qa-azure-speaking-sample.mjs` chạy đúng tệp mẫu tổng hợp. Đối chiếu cặp chỉ số Azure với điểm từng tiêu chí của giám khảo trên cùng bản thu trước khi xét quy đổi.

#### Tài liệu và cách tái hiện

- [API chấm AI](../API.md#lưu-yêu-cầu-và-kết-quả-chấm-ai-ws) · [Migration 35](../csdl/35_ai_feedback_jobs_by_mode.sql). Kiểm Edge bằng `node .tmp/qa-speaking-two-jobs-edge.mjs`.

### Chấm bản ghi âm và chuyển sang chấm giáo viên

- Học viên bấm **Chấm bản ghi âm** để mở **Tính năng đang phát triển**. Nút vẫn mở được khi số dư bằng 0. Bấm **Chuyển sang chấm giáo viên** để mở xác nhận cho chính bài đang xem nếu bản ghi còn hạn và bài có thể gửi. Bài đã có yêu cầu hoặc hết hạn mở lịch sử để xem trạng thái.
- Chỉ nút **Gửi yêu cầu** trong hộp thoại xác nhận gọi API chấm giáo viên. Đóng hoặc hủy giữ nguyên số lượt. Gửi trực tiếp yêu cầu Azure mới bị API từ chối với mã `AI_FEEDBACK_AUDIO_IN_DEVELOPMENT`. Bài đã có kết quả AI vẫn đọc được. Trang lịch sử ghi đúng năm lượt mỗi tuần theo quy tắc hiện hành.

| Kiểm tra | Môi trường | Kết quả |
|---|---|---|
| Popup audio, xác nhận và hủy | Edge 158, chiều rộng 375 px, dữ liệu mẫu và API mô phỏng | Mở hộp thoại bằng bàn phím với số dư 0. Hủy gửi giữ nguyên dữ liệu. Xác nhận gửi đúng mã lượt làm, đúng một POST chấm giáo viên và 0 POST Azure. |
| Chấm bản chép lời và đọc kết quả | Edge, tải lại trang, API mô phỏng | Nút chấm transcript gửi job riêng. Cùng bài vẫn dùng được luồng giáo viên. |
| API, số lượt, kết quả cũ | PostgreSQL cô lập | 51 kiểm thử backend liên quan đạt. API chặn job Azure mới trước khi ghi hoặc trừ lượt. Kết quả Azure đã lưu đọc được đến hạn. |
| Build và hồi quy giao diện | TypeScript, Vite và bộ kiểm thử frontend | Build frontend và backend đạt. 196 kiểm thử frontend đạt. |

### Rà lại chấm AI và hiển thị bản chép lời Speaking

#### Phạm vi và trạng thái

Đã rà từ trang hoàn thành và lịch sử đến API, kiểm chủ bài, lượt chấm, Groq/Gemini, retry, hạn lưu và xem lại sau F5. Có thay đổi trên trang kết quả AI và cơ sở dữ liệu. Migration 36 đã áp dụng trên Supabase chính.

#### Công việc đã thực hiện

- Groq Whisper lưu bản chép lời của đúng câu và lần thu trước khi Gemini chấm. Giao diện đọc toàn văn trong lúc chấm và đặt khối này trước nhận xét. Khi Gemini cần thử lại, worker kiểm tra lại bản ghi và dùng bản chép lời đã lưu. Kết quả lỗi vẫn giữ toàn văn cho chủ bài đến hết hạn.
- Gom nút chấm bản chép lời và bản ghi vào một cụm trạng thái. **Kiểm tra lại** xuất hiện khi đang xử lý hoặc có lỗi. Kết quả cũ có nội dung được thu gọn. Phản hồi Speaking chỉ từ transcript trình bày mạch ý, từ vựng và ngữ pháp.
- Chặn gửi bài chưa có rubric trước khi ghi yêu cầu và dùng lượt. API từ chối mở trạng thái chấm khi lượt làm chưa hoàn thành.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả |
|---|---|---|
| Speaking, Writing, số lượt và quyền | Unit test và PostgreSQL cô lập | 172 kiểm thử đạt, một bỏ qua. Kiểm transcript có trước lượt gọi Gemini, đọc sau lỗi hạn mức, dùng lại đúng bản phiên âm và dọn khi bài hết hạn. Cả hai luồng tiếp tục chống trùng. |
| Gom nút, hiển thị và mở lại | Edge 158, API giả lập | Thấy nguyên văn trước nhận xét, tự khôi phục sau GET 503, giữ kết quả sau F5. Writing giữ Task 2 sau F5. Luồng giáo viên chỉ gửi đúng bài sau xác nhận và có 0 POST Azure. |
| Groq và Gemini thật | Một WAV tổng hợp 8,74 giây | Groq nhận 16 từ. Gemini nhận văn bản và trả năm dẫn chứng hợp lệ. |
| Cơ sở dữ liệu | Supabase chính | Migration 36, ràng buộc, RLS và quyền đọc trực tiếp đã kiểm. Giữ nguyên số job và số lượt đã dùng. |
| Build và hồi quy frontend | TypeScript, Vite và Node | Build backend/frontend đạt. 196 kiểm thử frontend đạt. |

#### Phần còn mở

- Job chấm trước đợt này chỉ lưu nguồn và trích dẫn nên không có toàn văn để hiện. Bản chép lời được lưu từ job mới.
- Năm ca của ba file kiểm thử quản lý đề cần PostgreSQL ngoài sandbox và chưa kết nối được trong lần rà này. Các ca chấm AI trên PostgreSQL cô lập đạt.

#### Tài liệu và cách tái hiện

- [Hợp đồng dữ liệu](../intent/hop-dong-phan-hoi-ai-ws-v1.md) · [Migration 36](../csdl/36_ai_feedback_speaking_transcript.sql). Edge dùng `node .tmp/qa-speaking-audio-development-edge.mjs`.

### Phiên âm lại bài Speaking đã chấm

#### Phạm vi và trạng thái

Chủ bài Speaking luyện tập đã có nhận xét AI và bản ghi còn hạn có thể bấm **Phiên âm lại bản ghi** khi bài thiếu bản chép lời. Kết quả hiện theo câu trước phần nhận xét.

#### Công việc đã thực hiện

- Groq Whisper đọc đúng bản ghi đã lưu và xử lý qua hàng đợi sẵn có. Job phiên âm giữ mã riêng và chưa bao giờ gắn lượt hỗ trợ. Điểm, nhận xét và ngày chấm của job cũ giữ nguyên. Bấm lặp và tải lại dùng lại job đã tạo.
- Giao diện ghi **Bản chép lời phiên âm lại** để người học biết nội dung đến từ lượt phiên âm hiện tại. Nội dung có thể khác vài từ so với bản từng dùng để chấm. Bài hết hạn không cho tạo yêu cầu và bản chép lời được dọn theo hạn của bài.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả |
|---|---|---|
| Quyền, gửi trùng, giữ kết quả và hết hạn | PostgreSQL cô lập, Groq giả lập | 49 kiểm thử backend liên quan đạt. Cùng job khi gửi đồng thời, gọi đúng tệp một lần, giữ nguyên lượt và kết quả cũ. |
| Nút và kết quả sau F5 | Edge 158, dữ liệu mẫu | Mở và bấm được với số dư bằng 0. Một POST phiên âm lại. Trạng thái chờ và toàn văn đều đọc lại được. |
| Ràng buộc DB | Supabase chính | Áp dụng migration 37. Giữ nguyên số job và số lượt đã dùng. |

#### Phần còn mở

- Đợt này dùng audio mẫu và phản hồi Groq giả lập để kiểm luồng phiên âm lại.

#### Tài liệu và cách tái hiện

- [Migration 37](../csdl/37_ai_feedback_repeat_transcription.sql) · [API chấm AI](../API.md#lưu-yêu-cầu-và-kết-quả-chấm-ai-ws). Kiểm Edge bằng `node .tmp/qa-speaking-audio-development-edge.mjs`.

### Hiệu chỉnh và kiểm thử chấm Writing

#### Hiệu chỉnh Gemini Writing từ bài được giáo viên chấm

##### Phạm vi và trạng thái

Đã đọc hai tài liệu Word kèm điểm theo tiêu chí, đề và nhận xét sửa bài. Đối chiếu bản nộp với các đoạn chữa để rút quy tắc chung. Mẫu và thông tin người học nằm trong tệp đính kèm, không đưa vào prompt hay kho mã.

##### Công việc đã thực hiện

- Bổ sung `writing-task-v3` cho Gemini. Academic Task 1 phân biệt overview sai xu hướng hoặc đơn vị với sai số nhỏ, hỗ trợ biểu đồ, bản đồ và quy trình. General Task 1 xét mục đích thư, từng yêu cầu và giọng điệu. Task 2 xét đủ vế đề, lập trường, bước lập luận và cơ sở cân nhắc hai phía.
- Mỗi tiêu chí có mô tả mức điểm riêng. Đánh giá độ tiến triển và tham chiếu, độ chính xác từ và collocation, độ đa dạng và kiểm soát ngữ pháp. Kiểm tra chủ ngữ chung trước khi nêu lỗi và phân biệt lỗi cục bộ với lỗi lặp. Trích văn bản bài nộp riêng khỏi ví dụ sửa.
- Sai dẫn chứng làm trống tiêu chí liên quan và band cần đủ tiêu chí. Các tiêu chí có dẫn chứng hợp lệ vẫn được lưu. Backend tiếp tục tính band, áp trọng số Task 2 gấp đôi Task 1 và ghi phiên bản prompt.
- Đã kiểm rule và hợp đồng phản hồi Speaking. Luồng chính dùng Groq phiên âm và Gemini nhận xét mạch ý, từ vựng, ngữ pháp. Rubric thử nghiệm audio có đủ bốn tiêu chí, kiểm mốc theo đúng câu và phần. Luồng đang dùng giữ nguyên cách tính và trả kết quả.

##### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả |
|---|---|---|
| Writing Academic, General và Speaking | PostgreSQL cô lập, Gemini giả lập, kiểm thử rubric và schema | 63 kiểm thử đạt. Kiểm đúng prompt theo dạng bài, schema và trích dẫn sai Task. Kiểm điểm tham khảo từng Task, trọng số toàn bài và hồi quy Speaking. |
| Gọi Gemini một bài General tự tạo | Cấu hình và ngân sách app hiện tại | Bị chặn với `FEEDBACK_BUDGET_EXHAUSTED`. Bộ đếm request Gemini của app còn 0. |

##### Phần còn mở

- Chưa có kết quả Gemini thật với prompt v3 để tính độ lệch với nhãn chấm. Hai tài liệu dùng làm căn cứ hiệu chỉnh quy tắc, gồm cả nhận xét và mức điểm ước lượng theo Task.

##### Tài liệu và cách tái hiện

- [Rubric Writing trong mã](../../backend/src/modules/grading/writing-feedback-rubric.ts) · [Rubric Speaking transcript](../../backend/src/integrations/ai/speaking-feedback.ts) · [Rubric Speaking audio](../../backend/src/integrations/ai/speaking-rubric.ts) · [IELTS Writing Band Descriptors](https://ielts.org/cdn/ielts-downloadable-assets/ielts-guidance-and-support/ielts-guides/ielts-writing-band-descriptors.pdf) · [IELTS Speaking Band Descriptors](https://ielts.org/cdn/ielts-guides/ielts-speaking-band-descriptors.pdf).

#### Writing · Đối chiếu thêm hai mẫu giáo viên chấm

##### Công việc đã thực hiện

- Prompt Gemini `writing-task-v4` yêu cầu đối chiếu đề gốc từng vế. Với đề hỏi yếu tố quan trọng nhất, nhận xét phải kiểm tra bài có chọn và bảo vệ một ưu tiên hay không. Phần lập luận chỉ ra chỗ thiếu giữa luận điểm, giải thích, ví dụ và hệ quả. Mẫu diễn đạt của giáo viên được dùng để rút quy tắc chung.
- Với Academic Task 1 có nhiều hình, kiểm tra đặc điểm chính của từng hình và đối chiếu đúng số liệu với từng nhóm. Tách tỷ lệ rất hài lòng, khá hài lòng và không hài lòng khi biểu đồ phân loại riêng. Hai bài đính kèm được đọc trên máy để hiệu chỉnh prompt.

##### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả |
|---|---|---|
| Hợp đồng, tích hợp, ngân sách và bộ đo Writing | PostgreSQL cô lập | Build backend và 50 kiểm thử đạt. |
| Gửi một Task 2 tự tạo, nhận nhận xét và tải lại | Edge, API và worker của app, PostgreSQL cô lập, Gemini giả lập | Bốn điểm tiêu chí `5/6/7/8` cho band Task 2 là `6.5`. Nhận xét và dẫn chứng hiển thị. Tải lại bằng F5 đọc đúng job đã lưu. Lượt tuần giảm một lần từ 5 xuống 4. |

##### Phần còn mở

- Ngân sách Gemini do app cấu hình còn 0 request tại thời điểm kiểm tra đợt này. Xem kiểm tra lại với Gemini thật ở phần kế tiếp.

#### Bỏ trần tích lũy của app và kiểm Writing với Gemini thật

##### Công việc đã thực hiện

- Mốc 0 ở đợt trước là từ bộ đếm tích lũy của app, theo giới hạn `GEMINI_FEEDBACK_MAX_REQUESTS=24` lúc đó. Backend đã bỏ bước giữ chỗ, ba biến ngân sách thử và yêu cầu `countTokens` trước khi chấm. Lượt hỗ trợ theo tuần của học viên tiếp tục tính theo từng yêu cầu.
- Backend thử key trong danh sách rồi chuyển model theo thứ tự 3.5 Flash-Lite, 3.6 Flash, 3.8 Flash, 3.1 Flash-Lite và 2.5 Flash-Lite. Key cùng project chia sẻ quota của Gemini. Job hết lựa chọn do quota hiện hộp thoại hướng dẫn gửi giáo viên. [Cấu hình Gemini](../API.md#khóa-và-model-gemini) · [Hạn mức Gemini](https://aistudio.google.com/docs/rate-limits).

##### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả |
|---|---|---|
| Chấm một bài Task 2 tự tạo | Edge 158, API và worker của app, PostgreSQL cô lập, Gemini thật | Một lần gọi `generateContent` trả HTTP 200 từ `gemini-3.5-flash-lite`. Job hoàn tất, giao diện hiện bốn điểm, nhận xét và dẫn chứng nguyên văn. Kịch bản đã tải lại trang nhưng bộ lọc phản hồi bắt nhầm module Vite, nên chưa xác nhận lần đọc sau F5 với chính kết quả thật. |
| Mở kết quả sau F5 và khi hết quota | Edge 158, Gemini giả lập | F5 đọc lại đúng job với bốn điểm, nhận xét, dẫn chứng và một lượt học viên đã dùng. Giả lập 429 mở đúng hộp thoại và có nút mở lịch sử bài làm để gửi giáo viên. |
| Build và hồi quy | Backend, frontend và PostgreSQL cô lập | Hai build thành công. 61 kiểm thử đạt, gồm xoay key, đổi model, hết quota và cooldown theo model qua restart. |

##### Phần còn mở

- Bài thật xác nhận luồng chấm và kiểm dẫn chứng với bài tự tạo. Sai số so với điểm giáo viên vẫn cần bài đối chứng có điểm theo cùng phạm vi. Các model dự phòng đã qua kiểm thử mô phỏng.

#### Khôi phục Writing đã lỗi do giới hạn cũ

##### Phạm vi và trạng thái

Đối chiếu chỉ đọc trên Supabase. Bài Writing Task 2 được báo lỗi còn hạn, job có trạng thái `FAILED`, lý do `BUDGET_EXHAUSTED` và đã dùng một lượt. Nút kiểm tra trước đây chỉ đọc lại trạng thái đã lưu.

##### Công việc đã thực hiện

- **Chấm lại bằng AI** đưa đúng job Writing đủ điều kiện trở lại hàng đợi. Backend kiểm tra chủ bài, hạn lưu và thời điểm lỗi mà giao diện đang hiển thị. Gửi lại cùng yêu cầu giữ ID job và lượt đã dùng. Hộp thoại gửi giáo viên vẫn áp dụng cho lỗi dịch vụ hiện tại.

##### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả |
|---|---|---|
| Chấm lại Task 2 đã lưu lỗi `BUDGET_EXHAUSTED` | Edge 158, Gemini 3.5 Flash-Lite thật, PostgreSQL cô lập | Một lần gọi trả HTTP 200. Bốn điểm là 6, 7, 7, 7, band Task 2 là 7.0. Giao diện hiển thị bốn nhận xét và 11 trích dẫn khớp nguyên văn. F5 đọc lại đúng job. Lượt tuần giữ 4 trước và sau thử lại. |
| Quyền, gửi trùng và build | Backend, frontend, PostgreSQL cô lập | 49 kiểm thử backend đạt, gồm từ chối tài khoản khác và giữ lượt khi gửi lặp. Typecheck backend và hai build thành công. |

##### Phần còn mở

- Job trên Supabase vẫn chờ chủ bài bấm **Chấm lại bằng AI**. Lượt gọi thật dùng bài tự tạo.

### Chuyển bản ghi Speaking sang chấm giáo viên ngày 07/12/2026

- Nút **Chấm bản ghi âm** mở một hộp thoại xác nhận, ghi rõ giáo viên sẽ nghe bản ghi và yêu cầu dùng một lượt. Học viên xác nhận để gửi đúng bài qua API chấm giáo viên. Nút gửi xuất hiện với bài có bản ghi đủ điều kiện gửi.
- Hai chế độ job AI bản ghi âm cũ bị chặn khi tạo mới. Worker kết thúc job audio đang chờ khi đến lượt xử lý và giữ lịch sử kết quả để đọc.

| Kiểm tra | Môi trường | Kết quả |
|---|---|---|
| Hủy, hết lượt, xác nhận, mở lại | Edge 158, dữ liệu thử giả lập | Bấm từ bàn phím mở một hộp thoại. Hủy không gửi. Hết lượt hiện lỗi. Xác nhận khi còn lượt gửi một POST chấm giáo viên, số dư từ 4 xuống 3 và giữ sau F5. |
| API, hàng đợi và lượt chấm | PostgreSQL cô lập | 43 kiểm thử backend và build hai phần đạt. Hai chế độ AI audio từ chối yêu cầu mới trước khi tính lượt. Chấm giáo viên vẫn dùng cơ chế chống gửi trùng hiện có. |

### Gửi bài Speaking thật và chia sẻ phần tham khảo với giáo viên ngày 07/12/2026

- Bản chép lời đã phiên âm lại từ file ghi âm được hiển thị trong mục **Nhận xét bản chép lời trước đây**. Bài Cambridge IELTS Academic 18, Test 1, Speaking Part 2 có một bản ghi và một bản chép lời đã lưu. Phần phiên âm lại dùng job cũ và không sử dụng lượt.
- Phiếu của giáo viên được giao có mục **Nhận xét AI và bản chép lời** trong khung bài làm hiện có. API chỉ trả nội dung đúng phạm vi Part, cho phiếu được phép đọc và khi bản ghi còn hạn. Dữ liệu tham khảo không điền vào phiếu điểm giáo viên.

| Kiểm tra | Môi trường | Kết quả |
|---|---|---|
| Gửi bài Speaking Part 2 thật và tải lại | Edge 158, app và Supabase chính | Có một yêu cầu chấm, số lượt từ 5 xuống 4. Lịch sử hiện **Chờ phân công** ngay sau gửi. Sau F5, yêu cầu đã sang **Đang chấm** do worker phân công. F5 cũng mở lại được toàn văn trong mục nhận xét cũ. |
| Phiếu dành cho giáo viên được giao | Service đọc đúng phiếu trên Supabase chính, giao diện Edge dùng dữ liệu giả lập | Service trả một bản ghi, một transcript và một nhóm nhận xét Part 2. Giao diện kiểm được accordion sau F5 và ô điểm giáo viên vẫn trống. |
| Quyền đọc và giới hạn nội dung | PostgreSQL cô lập | 43 kiểm thử backend đạt. Kiểm giáo viên khác bị từ chối, Part ngoài phạm vi không được trả, phiếu hết hạn không trả nội dung tham khảo. Build hai phần thành công. |

### Gộp bản chép lời và căn menu lịch sử ngày 07/12/2026

- Gộp bản chép lời đã lưu, dữ liệu phiên âm lại và dữ liệu cũ vào một khung **Bản chép lời gốc** theo câu. Ưu tiên câu có toàn văn và dùng bản từ lần chấm hiện tại khi đã có. Nhận xét cũ vẫn mở trong mục riêng.
- Nút ba chấm của lịch sử Writing/Speaking căn theo mép phải của cột thao tác trong cả dòng có nút gửi và dòng đã gửi giáo viên.
- Kiểm trên Edge với bài Part 2 đã gửi. Sau khi mở nhận xét cũ, chỉ còn một khung toàn văn. Bốn menu của bảng lịch sử cùng tọa độ mép phải, gồm bài chưa gửi và bài đang chấm. Mở menu vẫn có các thao tác đã có. Build frontend đạt.

### Rà soát toàn bộ luồng chấm trước khi commit ngày 07/12/2026

#### Công việc đã thực hiện

- Đối chiếu thay đổi trên nhánh `THuong` với bản đang có trên GitHub. Kiểm từ yêu cầu của học viên đến worker AI, phân công giáo viên, lưu nháp, công bố, lịch sử và kết quả sau F5. Cập nhật hợp đồng API về worker hiện tại, các migration 30–37 và trạng thái của đánh giá bản ghi âm.
- Kiểm Supabase chính của IELTSpace bằng giao dịch chỉ đọc. Dấu hiệu schema 30–37 có đủ, gồm lease, số lần xử lý, lịch sử transcript, khóa theo chế độ và lượt tuần. Chín bảng liên quan bật RLS và không cấp quyền đọc/ghi trực tiếp cho `anon` hoặc `authenticated`.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả |
|---|---|---|
| Build, kiểu dữ liệu và các bộ kiểm | Backend và frontend, PostgreSQL cô lập | Typecheck backend và hai build đạt. Backend cô lập có 183 ca đạt, 5 ca bỏ qua do thiếu cấu hình dịch vụ/cơ sở dữ liệu riêng. Frontend có 196 ca đạt. Lượt chạy backend rộng ban đầu có 5 ca quản lý đề trong ba tệp lỗi kết nối PostgreSQL, sau đó đã tách các ca đó khỏi lượt chạy cô lập. |
| Writing AI, gửi giáo viên, lưu nháp và công bố | Edge 158, API thật trên PostgreSQL cô lập, Gemini giả lập | Chấm lại Writing giữ ID job và lượt. Gửi giáo viên hai lần tạo một yêu cầu và dùng một lượt. Phân công, F5 đọc lại nháp và công bố đạt. Học viên tải lại thấy điểm giáo viên 8.0 và band AI 7.0 tách riêng. |
| Speaking, lịch sử và phiếu giáo viên | Edge 158 và kiểm thử PostgreSQL cô lập | Gửi giáo viên đúng bài, hủy giữ lượt, hết lượt báo lỗi, F5 không gửi lại. Bản chép lời hiển thị một lần, phiên âm lại không dùng lượt, giáo viên được giao đọc đúng Part và phần tham khảo không điền vào ô chấm. Bộ backend kiểm tiếp tranh lượt, phân công, thu hồi quyền, trùng yêu cầu, hủy và hoàn bonus. |
| Phiên âm Groq thật | Một WAV Speaking tổng hợp 8,74 giây | Bản chép lời khớp fixture, API mất khoảng 2,2 giây. 34 ca của bộ W/S tích hợp đạt ở lần chạy này. |
| Gemini thật | Writing Task 2 tự tạo, Edge, PostgreSQL cô lập | Model 3.5 Flash-Lite trả HTTP 503. Ca chạy riêng 3.6 Flash không nhận được phản hồi thành công. 3.8 Flash vượt thời gian chờ. Cả ba đưa job về `RETRY_SCHEDULED`, lý do `TEMPORARY_UNAVAILABLE`. Luồng tự đổi key/model đã được kiểm bằng phản hồi giả lập trong bộ tích hợp. |
| Toàn vẹn dữ liệu chấm | Supabase chính, chỉ đọc | Không thấy trùng job AI, trùng yêu cầu giáo viên đang mở, lượt dùng chung cho hai yêu cầu, phiên âm lại bị tính lượt, job quá hạn xử lý, phiếu quá hạn phân công hoặc phiếu hoàn tất thiếu bản công bố. Bài Speaking Part 2 đã thử vẫn có một phiếu `ASSIGNED`, đã dùng một lượt, và một job phiên âm lại miễn lượt. |

#### Phần còn mở

- Chưa xác nhận Gemini thật trả kết quả thành công trong đợt rà này. Việc lưu nháp, công bố và chấm thử dùng dữ liệu cô lập. Ca kiểm Supabase chính chỉ đọc.

### Khôi phục chấm Writing khi Gemini trả 503 ngày 07/12/2026

- Ca trước sửa tái hiện HTTP 503 ở model chính. Model tiếp theo dùng hết thời hạn chờ chung và worker lên lịch thử lại trước khi đến các lựa chọn còn lại.
- Backend thử thêm một khóa khi gặp 408 hoặc 5xx. Mỗi lần gọi có tối đa 15 giây. Khi một lần gọi quá thời gian hoặc mất kết nối, backend chuyển model trong giới hạn chung của bước nhận xét. Model dự phòng ưu tiên là `gemini-3.1-flash-lite`, đã phản hồi khi hai model Flash khác gặp 503 hoặc quá thời gian. Hợp đồng điểm, số lượt và giao diện giữ nguyên.

| Kiểm tra | Môi trường | Kết quả |
|---|---|---|
| Gửi chấm Writing bằng Gemini thật | Edge 158.0.4370.61, một Task 2 tự tạo, API và PostgreSQL cô lập | Một yêu cầu dùng một lượt, từ 5 xuống 4. Model chính trả HTTP 200. Task 2 đạt 7.0, bốn tiêu chí lần lượt 6, 7, 7, 7. Kiểm bốn nhận xét và 12 trích dẫn nguyên văn. F5 đọc lại đúng ID và toàn bộ kết quả, với một POST duy nhất. |
| Xoay khóa và đổi model khi gặp 503 | Cùng bài Task 2 trên Edge, lỗi đầu chuỗi mô phỏng và cuộc gọi dự phòng thật | Khi các lựa chọn đầu trả 503 mô phỏng, key số 2 nhận HTTP 200 thật từ `gemini-3.1-flash-lite`. Một ca nhận xét thiếu dẫn chứng để trống tiêu chí từ vựng theo hợp đồng. Ca chạy lại có khoảng chờ tự động vì Gemini quá thời gian, rồi hoàn tất cùng job với điểm 5, 7, 7, 7 và band Task 2 là 6.5. Kiểm bốn nhận xét và tám trích dẫn nguyên văn. Sau F5 vẫn còn đúng trạng thái và toàn bộ kết quả, số lượt 5 xuống 4 với một lần gửi. |
| Điều phối khi gặp 503 và quá thời gian | Backend build và typecheck, bộ kiểm chấm Writing, Speaking và giáo viên | 56 ca đạt, gồm thử khóa thứ hai, bỏ qua model phản hồi chậm và dừng khi hết thời hạn chung. |

## Phần còn mở

### Tương thích với kết quả đã lưu

- Job cũ thiếu revision dẫn chứng vẫn hiển thị mốc thời gian. Nút nghe xuất hiện khi job có đủ thông tin lần thu, gồm trường hợp revision `null` đã xác định cho bản ghi đời cũ.

### Nghiệm thu và điều kiện mở cho học viên

- **AI-S-01/02/04:** Kiểm trên Safari và đo Groq với bộ thu độc lập, gồm giọng Việt, micro thật, tiếng nền và bản chép tay. Số đo hiện tại đến từ cùng một lời đáp tổng hợp ở ba điều kiện.
- **AI-S-07 và AI-W-05:** Đã đối chiếu thăm dò trên mẫu công khai bằng mô hình cục bộ. Hiệu chuẩn Gemini cần bộ bài được phép dùng qua API và có nhãn cùng phạm vi. Đo sai số theo tiêu chí và band, tỷ lệ có band, tỷ lệ thiếu dữ liệu, độ trễ và chi phí. Với Speaking tách nhóm giọng Việt, tiếng nền và micro. Với Writing tách Academic/General và Task 1/2. Ngưỡng trước khi xét mở band là ít nhất 30 bài độc lập có cặp band mỗi kỹ năng, MAE ≤ 0,5 và ít nhất 80% cặp nằm trong ±0,5.
- **AI-WS-06:** Bản local đã có luồng học viên. Chưa deploy ứng dụng. Trước khi dùng API với học viên thật, xác minh quyền xử lý bài và điều kiện độ tuổi của nhà cung cấp. [Điều khoản Gemini](https://aistudio.google.com/docs/terms#age-requirements).

## Bước tiếp theo

1. Dùng bộ đối chứng nhiều giọng và kiểm trên Safari khi có thiết bị.
2. Hoàn tất hiệu chuẩn hai kỹ năng bằng bộ đối chứng có phiếu chấm độc lập. Dùng số đo để quyết định phạm vi có thể mở.

## Tài liệu và cách tái hiện

- [Backlog](../intent/backlog-cham-diem-speaking-writing-ai.md) · [Điều kiện mở thử](../intent/dieu-kien-mo-thu-cham-ai.md) · [Hợp đồng v1](../intent/hop-dong-phan-hoi-ai-ws-v1.md) · [API](../API.md#lưu-yêu-cầu-và-kết-quả-chấm-ai-ws).
- Backend, từ thư mục `backend`: `npm run typecheck`, `npm run build`, đặt `SAMPLE_TEST_PGLITE_MODULE` rồi chạy `node --test tests/ws-attempts.integration.mjs tests/gemini-feedback-pilot.integration.mjs`. Bộ đầy đủ local chạy thêm unit test và các integration test tương thích.
- Frontend, từ thư mục `frontend`: `npm run build` và `node --import ../backend/node_modules/tsx/dist/loader.mjs --test tests/*.test.mjs`.
- Đợt 07/12 trên Edge dùng `node .tmp/qa-speaking-audio-teacher-edge.mjs` để thử popup và chuyển sang chấm giáo viên trên bài mẫu.
- Bản kiểm đoạn nghe và phục hồi mạng trên máy hiện tại: `node .tmp/qa-ai-edge-fixed.mjs`. Bản Chrome dùng `QA_CHROME=1` và `node .tmp/qa-ai-chrome-fixed.mjs`. Chỉ đo WER với `node .tmp/qa-groq-transcript-wer.mjs` khi gói Groq Free còn quota.

## Phụ lục báo cáo theo từng đợt

Các phần bên dưới lưu bằng chứng và quyết định tại thời điểm thử. Xem trạng thái học viên hiện tại ở đầu báo cáo.

Các mục dưới đây giữ chi tiết, số đo và nhận định tại thời điểm từng đợt. Đường dẫn localhost và thao tác với lab cũ là bằng chứng lịch sử. Các trang lab đã được bỏ khỏi mã hiện tại. Dùng phần kiểm tra và hướng dẫn ở trên để tái hiện phiên bản hiện tại.

### 2026-12-06-ai-s-01-ai-s-02-edge-groq

<details>
<summary>Tiến độ thử transcript trên Edge và dự phòng Groq ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

Hoàn thiện kiểm tra gói tiếng Anh trong lab AI-S-01 và thử một phần AI-S-02 bằng audio tổng hợp. Lab và đường dự phòng chạy trên Vite dev qua loopback. Worker, nội dung bài nộp và mở tính năng cho học viên thuộc các đợt tiếp theo.

#### Công việc đã thực hiện

- Kiểm trước gói `en-US` cho nhận dạng liên tục (`dictation`). Hiển thị trạng thái sẵn sàng, có thể tải, đang tải, chưa có gói hoặc không kiểm được. Trạng thái `downloadable` chỉ xác nhận khả năng tải vì trình duyệt có thể che việc gói đã được cài. Nút kiểm tra hoặc tải gói là thao tác chủ động của người thử. [MDN SpeechRecognition.available()](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/available_static).
- Ở chế độ chỉ trên thiết bị, lab chỉ khởi động Web Speech khi gói sẵn sàng. Khi không sẵn sàng, `MediaRecorder` vẫn thu audio. Bản ghi có thể làm đầu vào cho Groq khi người thử bấm nút gửi audio mẫu.
- Thêm WAV tổng hợp cho câu 1 và tùy chọn mở audio mẫu. Đường dự phòng dùng lại adapter `whisper-large-v3-turbo` của backend. Key ở phía server. Middleware chỉ nhận POST cùng origin HTTP loopback, audio hợp lệ đến 4 MB, có giới hạn một tác vụ đồng thời và thời hạn gọi provider. Kết quả dự phòng hiển thị riêng theo lần ghi.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Lần ghi 3 thực hiện bởi người dùng | Edge desktop, tab lab cổng 4316 | Chế độ mặc định có `start(audioTrack)` trả kết quả final. Transcript không trùng câu mẫu đang hiển thị. Chưa có bản chép tay của lần ghi để đo độ chính xác. Bản ghi ở bộ nhớ đã mất khi Vite tải lại tab để cập nhật. |
| Kiểm tra gói tiếng Anh trước khi thu | Edge desktop, lab mới | Edge trả trạng thái không có gói `en-US` dùng trên thiết bị. Cảnh báo đã hiển thị ngay trên trang trước khi mở micro. |
| Phiên âm dự phòng thật từ đầu đến cuối | Edge desktop và Groq, lab cổng 4317 | Nạp WAV tổng hợp của câu 1, gửi đúng tệp qua nút dự phòng và nhận đủ hai câu đúng với lời đáp mẫu. Bản ghi của người dùng ở tab ban đầu không được gửi tới Groq. |
| Ranh giới yêu cầu phiên âm | Vite local | Từ chối origin không khớp (`403`), MIME ngoài danh sách (`415`) và tệp rỗng (`413`). |
| Kiểm thử tự động | Local | 50 kiểm thử frontend và 10 kiểm thử backend đạt. Bao phủ trạng thái gói, thời hạn chờ, ghi âm và hợp đồng phản hồi. Build frontend/backend đạt. Lab và WAV không đi vào build production. |

#### Phần còn mở

- Chưa xác minh trường hợp cài gói thành công trên Edge desktop, Safari hoặc độ chính xác của Web Speech với nhiều mẫu giọng. Một mẫu Groq đúng đủ hai câu chưa là số đo chất lượng.
- Worker đọc bản ghi đã xác nhận, ranh giới dữ liệu học viên và chính sách mở pilot thật chưa nằm trong đợt này.

#### Bước tiếp theo

1. Khi tiếp tục AI-S-02, đối chiếu cả hai nguồn transcript với bản chép tay trên nhiều audio mẫu được phép dùng trước khi nối vào worker.

#### Tài liệu và cách tái hiện

- Build backend để có adapter, rồi chạy `npm run dev -- --host 127.0.0.1 --port 4317` từ frontend trên môi trường có thể kết nối Groq. Mở [lab trên Edge](http://127.0.0.1:4317/speaking-transcript-lab.html), chọn **Dùng audio tổng hợp câu 1**, rồi chọn **Phiên âm dự phòng bằng Groq**.
- [Backlog](../intent/backlog-cham-diem-speaking-writing-ai.md) · [Đợt thử trước](#2026-12-06-ai-ws-01-ai-s-01).

</details>

### 2026-12-06-ai-s-02-speaking-ban-ghi-da-luu

<details>
<summary>Tiến độ phiên âm dự phòng bản ghi Speaking đã lưu ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

AI-S-02 đã nối đường phiên âm dự phòng từ bản ghi Speaking đã lưu vào Groq Whisper cho một lượt Luyện tập mẫu. Endpoint tắt mặc định và không đăng ký ở production. Đã xác minh với PostgreSQL cô lập, kho ghi âm thử và Groq thật cho một WAV tổng hợp.

#### Công việc đã thực hiện

- Backend kiểm chủ lượt, kỹ năng, trạng thái hoàn thành, hạn nội dung, Part/câu, bản đề đã làm và revision. Chỉ bản ghi `UPLOADED` khớp phiên bản được đọc từ kho riêng tư. Bản ghi đang tải nốt báo `409` để client đợi xác nhận.
- Giữ văn bản Web Speech `FINAL` của cùng lần ghi. Khi bản chép lời thiếu hoặc chưa hoàn chỉnh, tải audio bằng URL ký do server tạo, kiểm MIME và kích thước rồi gọi Groq. Kiểm lại định danh và hạn nội dung trước khi gửi audio và trước khi trả kết quả. Hai yêu cầu đồng thời cho cùng bản ghi dùng chung lượt phiên âm trong tiến trình.
- Kết quả trả về có nguồn, Part/câu, revision, prompt và phiên bản đề. Endpoint chỉ trả kết quả qua HTTP. Bài nộp, trạng thái chấm, hạn lưu và lượt hỗ trợ giữ nguyên.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Build và kiểm hồi quy W/S, transcript, hợp đồng phản hồi | Backend local, PostgreSQL cô lập qua PGlite | Build đạt, 44 kiểm thử đạt. |
| Chọn audio đã lưu và nguồn phản hồi | PostgreSQL cô lập, adapter kho audio thử, provider mô phỏng | Lưu hai lần ghi cùng kích thước. Sau khi hoàn thành và đổi phiên bản đề công khai, lấy đúng lần 2 và câu hỏi từ phiên bản đề cũ gắn với bài. Web Speech `FINAL` không mở kho. Hai lời gọi dự phòng đồng thời chỉ có một lần tải và một lần gọi provider. |
| Kiểm biên truy cập và lỗi | PostgreSQL cô lập, adapter kho audio thử | Chặn người khác, lượt ngoài cấu hình, revision cũ, bản ghi `PENDING`, MIME sai, audio sai dung lượng và ca hết hạn giữa xử lý. Lỗi provider được chuyển thành lỗi chung. Provider trả rỗng được biểu diễn riêng. |
| Groq thật từ bản ghi mẫu đã lưu | PostgreSQL cô lập, adapter kho audio thử, Groq Whisper | Một lần gửi WAV phi cá nhân của revision 2. Âm thanh 8,74 giây, Groq xử lý khoảng 1,40 giây và trả đúng hai câu chuẩn. Ca này xác minh một bản ghi mẫu, chưa đại diện cho độ chính xác trên giọng người học. |

#### Phần còn mở

- Chưa thử luồng này với Supabase Storage dùng chung. Test kiểm việc ký URL và đọc theo đúng đường dẫn qua adapter kho thử. Chưa tích hợp thu Web Speech vào màn làm bài hoặc nối UI học viên.
- Hàng đợi bền, lưu kết quả và hiệu chuẩn nhiều bản ghi với bản chép tay thuộc các task tiếp theo.

#### Bước tiếp theo

1. Khi nối vào worker, dùng cùng kiểm tra nguồn dữ liệu và revision. Nghiệm thu với nhiều mẫu phi cá nhân, gồm WebM/Opus và MP4/AAC, trước khi cân nhắc mở cho học viên.

#### Tài liệu và cách tái hiện

- [API thử nội bộ](../API.md#phiên-âm-speaking-từ-bản-ghi-đã-lưu-thử-nội-bộ) · [Backlog AI-S-02](../intent/backlog-cham-diem-speaking-writing-ai.md#task-speaking) · [Kiểm thử lượt mẫu](../../backend/tests/ws-attempts.integration.mjs).
- Build backend. Đặt `SAMPLE_TEST_PGLITE_MODULE` tới entrypoint PGlite và chạy `node --test tests/ws-attempts.integration.mjs` ở `backend`. Đặt thêm `SPEAKING_TRANSCRIPT_TEST_REAL_GROQ=true` khi muốn chạy đúng một lần gửi WAV tổng hợp với cấu hình Groq đã có.

</details>

### 2026-12-06-ai-s-03-phan-hoi-tu-transcript

<details>
<summary>Tiến độ AI-S-03 nhận xét Speaking từ transcript ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

Đã triển khai backend thử nội bộ và chạy hai mẫu Part 1 với Gemini 3.5 Flash-Lite. Một mẫu đi từ tệp giọng tổng hợp đã lưu qua Groq Whisper. Mẫu còn lại dùng văn bản tiếng Anh giả lập kết quả Web Speech của đúng câu và revision. Tuyến thử chỉ nhận lượt Luyện tập mẫu được chỉ định ngoài production. Chưa bật cho học viên.

#### Công việc đã thực hiện

- API nhận xét theo Part, lấy câu hỏi từ phiên bản đề gắn với lượt. Backend dùng Web Speech khi transcript `FINAL` khớp bản ghi, hoặc dùng lại đường phiên âm Groq khi cần. Lượt và bản ghi được đối chiếu lại trước và sau khi xin nhận xét.
- Gemini trả nhận xét tiếng Việt về độ rộng và độ chính xác từ vựng, độ đa dạng và độ chính xác ngữ pháp, cách nối và phát triển ý. Backend kiểm từng trích dẫn trên transcript tương ứng. Căn cứ rubric từ mô tả IELTS Speaking chính thức. [IELTS Speaking Band Descriptors](https://ielts.org/cdn/ielts-guides/ielts-speaking-band-descriptors.pdf).
- Mẫu đủ dữ liệu có thể nhận hai điểm tiêu chí tham khảo. Khi thiếu câu hoặc có dưới 30 từ, API giữ góp ý có dẫn chứng và để trống điểm. Ngưỡng 30 từ là quy ước thử nội bộ. Fluency and Coherence chỉ có góp ý mạch ý, phát âm và cả hai trường band để trống.
- Phản hồi không ghi vào lịch sử, không tạo yêu cầu chấm và không trừ lượt. Gemini nhận văn bản của mẫu; bản ghi âm chỉ dùng ở bước dự phòng Groq. Khóa API nằm ở backend.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| `npm run build` và 5 tệp kiểm thử backend liên quan | Local, bộ dữ liệu PostgreSQL cô lập bằng PGlite | Build đạt, 47 kiểm thử đạt. Có ca ngoài phạm vi, sai bản ghi, trích dẫn sai câu, hết hạn giữa chừng, mất một câu và lỗi quota. |
| WAV mẫu 8,74 giây, Groq rồi Gemini | API thật, dữ liệu giả lập | Groq trả transcript 16 từ. Gemini trả ba nhận xét có dẫn chứng, trạng thái `INSUFFICIENT_EVIDENCE` và các điểm trống. Khoảng 2,6 giây cho lượt chạy qua hai dịch vụ. |
| Văn bản mẫu 46 từ, gửi như transcript Web Speech `FINAL` | Gemini thật, đầu vào trình duyệt giả lập | Trạng thái `COMPLETED`. Từ vựng 7, ngữ pháp 7 trong lần chạy này. Dẫn chứng hợp lệ và band để trống. |

#### Phần còn mở

- Chưa đối chiếu độ ổn định của nhận xét và điểm với giám khảo hoặc dữ liệu giọng nói đa dạng. Mẫu thử chỉ dùng một câu Part 1.
- UI, lưu kết quả và kiểm tra với học viên thuộc các mốc sau. Bản nội bộ dùng một khóa Gemini qua `GEMINI_API_KEY`. Luân chuyển khóa thuộc AI-WS-04.

#### Bước tiếp theo

1. Khi thực hiện AI-S-04, đối chiếu góp ý với giáo viên trên bộ mẫu đã duyệt, sau đó nghiệm thu hiển thị theo Part và trạng thái thiếu bằng chứng.

#### Tài liệu và cách tái hiện

- [Hợp đồng API nội bộ](../API.md#nhận-xét-speaking-theo-part-từ-transcript-thử-nội-bộ) và [backlog](../intent/backlog-cham-diem-speaking-writing-ai.md).
- Trong `backend`, chạy `npm run build`, đặt `SAMPLE_TEST_PGLITE_MODULE` đến thư viện PGlite cục bộ và chạy `node --test tests/ws-attempts.integration.mjs tests/speaking-attempts.test.mjs tests/ai-feedback-contract.test.mjs tests/transcription.test.mjs tests/speaking-feedback.test.mjs`. Để chạy riêng ca mẫu với hai dịch vụ thật, đặt `SPEAKING_TRANSCRIPT_TEST_REAL_GROQ=true` và `SPEAKING_FEEDBACK_TEST_REAL_GEMINI=true` rồi chạy `node --test tests/ws-attempts.integration.mjs` với khóa đã có trong cấu hình backend.

</details>

### 2026-12-06-ai-s-04-giao-dien-nhan-xet-speaking

<details>
<summary>Tiến độ AI-S-04 giao diện nhận xét Speaking ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

Đã nối API nhận xét từ transcript ở màn Hoàn thành của lượt Speaking mẫu. Đã thử trên Microsoft Edge bằng tài khoản và dữ liệu giả lập ở máy phát triển, có gọi Groq và Gemini thật. Giao diện thử chỉ xuất hiện ở frontend dev chạy trên loopback với ID lượt mẫu được cấu hình. Chưa bật cho học viên và chưa tính band Part hoặc band Speaking tổng.

#### Công việc đã thực hiện

- Hộp thoại dùng lại `Dialog`, `Button`, `Chip`, `Icon`, `SegmentedTabs` và token giao diện sáng/tối. Tab Part bám phạm vi lượt làm. Người thử chọn **Lấy nhận xét Part…** để gọi API của Part đang xem.
- Kết quả hiển thị độ phủ transcript, nguồn của từng câu, nhận xét và trích dẫn gắn nhãn câu. Điểm tham khảo chỉ hiện ở tiêu chí có số điểm trả về. Các tiêu chí còn lại có lý do, như thiếu câu, mẫu ngắn hoặc cần nghe bản ghi.
- Giữ Part đã chọn và phản hồi đã nhận trong phiên của tab, dựa trên chủ lượt, phiên bản đề, phạm vi, hạn lưu và revision bản ghi. Khi tải lại, trang đọc thông tin lượt trước khi mở phản hồi đã giữ. Giao diện xử lý trạng thái đang chờ, thiếu transcript, lỗi nhà cung cấp và nội dung hết hạn.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Part 1 có audio ngắn, Part 2 có audio đủ dài, Part 3 không có bản ghi | Edge desktop 158, ứng dụng và backend local, tệp giọng tổng hợp, Groq và Gemini thật | Part 1 có dẫn chứng nhưng điểm trống. Part 2 có hai điểm tiêu chí tham khảo. Part 3 báo thiếu transcript và không gọi nhà cung cấp. |
| Nguồn Web Speech, quota, thử lại, hết hạn | Edge desktop 158, phản hồi Web Speech và lỗi quota giả lập trong ca thử | UI hiển thị đúng nguồn, chỉ gọi lại theo Part được chọn và ẩn kết quả khi API trả hết hạn. |
| Phạm vi một, hai và ba Part, đổi Part, F5, lượt ngoài ID mẫu | Edge headless, dữ liệu lượt giả lập | Khôi phục đúng Part và kết quả sau F5 trong cùng tab, không gọi lại AI. Đổi phạm vi bỏ kết quả cũ. Lượt ngoài ID mẫu không có nút thử. |
| Bàn phím và chế độ sáng/tối | Edge headless 1366 × 768 và 1100 × 430 | Enter mở, Esc đóng và trả focus về nút mở. Hộp thoại cuộn bên trong và giữ nút đóng trong viewport. |
| Build production có đặt ID mẫu và kiểm thử frontend liên quan | Local | Build đạt, không có nút thử hoặc endpoint `sample-feedback` trong mã JavaScript build. 15 kiểm thử frontend đạt. |
| Xem trước Writing và Speaking trên bản build | Edge headless, bốn kích thước cửa sổ, API mô phỏng | Các bản xem trước mở, chuyển mục và đóng bằng bàn phím như trước. Không phát sinh yêu cầu ghi API. |

#### Phần còn mở

- Chưa đo sai lệch điểm so với giáo viên hoặc độ phủ với bộ audio có giọng Việt, tiếng nền và câu trả lời ngắt đoạn. Ca Web Speech chỉ kiểm cách hiển thị nguồn bằng dữ liệu giả lập, không thu lại qua micro ở đợt này.
- Chưa có kết quả lưu phía máy chủ. Tính năng thử không được bật sẵn ở cấu hình local hoặc môi trường chung.

#### Bước tiếp theo

1. Khi nghiệm thu chất lượng, đối chiếu nhận xét với giáo viên trên bộ mẫu đã duyệt và ghi độ lệch ở hai tiêu chí có thể ước tính từ transcript.

#### Tài liệu và cách tái hiện

- [API nhận xét Speaking theo Part](../API.md#nhận-xét-speaking-theo-part-từ-transcript-thử-nội-bộ) và [backlog](../intent/backlog-cham-diem-speaking-writing-ai.md).
- Trên máy phát triển, đặt `SPEAKING_TRANSCRIPT_SAMPLE_ATTEMPT_ID` ở backend và `VITE_SPEAKING_TRANSCRIPT_SAMPLE_ATTEMPT_ID` ở frontend bằng cùng ID của một lượt Speaking mẫu đã lưu. Mở `/#StudentAttemptDone?attempt=<id-lượt-mẫu>` trên Edge bằng đúng tài khoản thử, rồi bấm **Thử nhận xét Speaking**.

</details>

### 2026-12-06-ai-s-05-nhan-xet-giong-noi-speaking

<details>
<summary>Tiến độ AI-S-05 nhận xét giọng nói Speaking ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

Đã thử nhận xét phát âm và độ trôi chảy từ bản ghi Speaking mẫu đã lưu bằng Groq Whisper Large V3 Turbo và Gemini 3.5 Flash-Lite. Đã thêm trang thử riêng. UI của các trang cũ giữ nguyên. Tuyến API chỉ hoạt động ngoài production với ID lượt mẫu. Chưa tính band và chưa bật cho học viên.

#### Công việc đã thực hiện

- Backend kiểm chủ lượt, phiên bản đề, câu hỏi, revision, trạng thái upload và hạn lưu. Groq trả bản chép lời có mốc từ. Gemini nhận audio gốc cùng transcript và chọn đoạn dẫn chứng đã có ID. Cả nhận xét và nghe lại dùng đúng bản ghi đã xác nhận.
- Hai tiêu chí ở mức nhận xét. Khoảng ngắt được ước tính giữa các từ trong cùng một clip. Trình duyệt phát đúng đoạn được chọn và có nút dừng. Phát âm ưu tiên mức dễ hiểu, trọng âm, nhịp và ngữ điệu. [IELTS Speaking Band Descriptors](https://ielts.org/cdn/ielts-guides/ielts-speaking-band-descriptors.pdf).
- Dùng model có hạn mức miễn phí được công bố, giữ một yêu cầu Groq và tối đa một yêu cầu Gemini cho mỗi lần phân tích. Nếu không đủ lời nói hoặc mốc nghe thì dừng trước Gemini. Không đăng ký gói trả phí. [Hạn mức Groq](https://console.groq.com/docs/rate-limits) · [Gemini 3.5 Flash-Lite](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite#pricing).

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| WebM/Opus dài 7,74 giây | Edge 158, `MediaRecorder`, kho thử cô lập, Groq và Gemini thật | Có nhận xét và dẫn chứng cho cả hai tiêu chí. Nghe lại đúng đoạn. Groq 711 ms, Gemini 2.349 ms, tổng 3.067 ms. Gemini dùng 593 token đầu vào và 170 token đầu ra. |
| MP4/AAC dài 7,72 giây | Edge 158, `MediaRecorder`, kho thử cô lập, Groq và Gemini thật | Có nhận xét và dẫn chứng cho cả hai tiêu chí. Nghe lại đúng đoạn. Groq 422 ms, Gemini 1.992 ms, tổng 2.419 ms. Gemini dùng 593 token đầu vào và 168 token đầu ra. |
| Một clip im lặng, cùng thời lượng gần 7,7 giây | Edge 158 và Groq thật | Báo thiếu bằng chứng và bỏ qua Gemini. Hai trong ba clip trả đủ hai nhận xét. |
| Đối chiếu khoảng ngắt | Hai clip có khoảng ngắt 1,50 giây chèn giữa hai đoạn giọng tổng hợp | Đoạn nghe bao trùm khoảng ngắt chèn ở cả hai định dạng. Groq ước tính 1,90 giây, cao hơn 0,40 giây. |
| Quyền, revision, cấu trúc phản hồi và giới hạn production | Backend, PostgreSQL cô lập bằng PGlite | 53 kiểm thử đạt trong nhóm W/S và AI. Kiểm chủ bài, hết hạn, sai revision, mốc ngoài clip và trường band ngoài schema. |
| Phạm vi build frontend | Local | Build đạt. Trang thử và đoạn gọi `sample-audio-feedback` vắng mặt trong mã JavaScript production. |

Tổng lượt đo có 3 yêu cầu Groq và 2 yêu cầu Gemini, tương đương khoảng 0,39 phút audio qua Groq và 0,26 phút audio qua Gemini. Trong gói miễn phí còn hạn mức, các yêu cầu này thuộc hạn mức miễn phí. Theo giá công bố của gói tiêu chuẩn trả phí, cùng khối lượng tương đương khoảng 0,0015 USD cho hai dịch vụ. Đây là ước tính từ token đo được và 10 giây tối thiểu mỗi request Groq, chưa đối chiếu hóa đơn tài khoản. [Giá Gemini](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite#pricing) · [Giá và thời lượng tính phí Groq](https://console.groq.com/docs/speech-to-text).

#### Phần còn mở

- Bài thử dùng giọng tổng hợp, chưa đo chất lượng với người nói thực tế, giọng Việt hoặc tiếng nền. Mốc theo từ dùng để tìm đoạn nghe lại và chưa đủ căn cứ để xác định lỗi theo âm vị hoặc tính band.
- Chưa đối chiếu với Azure Pronunciation Assessment vì môi trường thử chưa có cấu hình dịch vụ này. Chưa lưu kết quả ở máy chủ hoặc triển khai cho học viên.

#### Bước tiếp theo

1. Khi nghiệm thu chất lượng, cho giáo viên đối chiếu nhận xét và đoạn nghe lại trên bộ giọng mẫu đã duyệt. Thử Azure nếu có tài khoản phù hợp.

#### Tài liệu và cách tái hiện

- [API thử nhận xét audio](../API.md#nhận-xét-phát-âm-và-độ-trôi-chảy-theo-bản-ghi-thử-nội-bộ).
- Chạy frontend ở chế độ dev, đặt `VITE_SPEAKING_TRANSCRIPT_SAMPLE_ATTEMPT_ID` và `SPEAKING_TRANSCRIPT_SAMPLE_ATTEMPT_ID` cùng ID lượt luyện Speaking mẫu đã lưu. Đăng nhập tài khoản sở hữu bài mẫu rồi mở `/speaking-audio-lab.html` trên localhost. Chọn câu, phân tích và bấm mốc để nghe lại.

</details>

### 2026-12-06-ai-s-06-rubric-speaking

<details>
<summary>Tiến độ AI-S-06 chấm Speaking theo rubric ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

Đã làm bản thử chấm Speaking từ bản ghi mẫu đã lưu, gồm bốn tiêu chí và band Speaking tham khảo khi đủ bằng chứng cả ba Part. Phần UI nằm trên trang thử audio đã tạo ở AI-S-05. UI các trang cũ giữ nguyên. Chưa bật cho học viên.

#### Công việc đã thực hiện

- Backend ghép audio và transcript đúng đề, Part, câu hỏi và revision. Với toàn bài, Gemini nhận các clip có nhãn trong một lượt và đánh giá một bộ điểm cho độ trôi chảy và mạch ý, từ vựng, độ đa dạng và chính xác ngữ pháp, phát âm. Dẫn chứng nghe lại được xác thực theo clip. Từ vựng và ngữ pháp hiển thị trích đoạn nhận dạng thuộc chính mốc nghe. [Mô tả tiêu chí Speaking IELTS](https://ielts.org/cdn/ielts-guides/ielts-speaking-band-descriptors.pdf).
- Band toàn bài cần đủ bản ghi theo đề và ít nhất 30, 50 và 30 từ có mốc ở các Part tương ứng. Đây là ngưỡng thử nội bộ. Mỗi tiêu chí cần có dẫn chứng từ cả ba Part trước khi nhận điểm. Backend tính trung bình bốn điểm với trọng số ngang nhau rồi làm tròn theo bước 0,5 của IELTSpace. [Trọng số Speaking chính thức](https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail) · [Quy ước làm tròn của dự án](../intent/ke-hoach-cham-diem-speaking-writing-ai.md#4-tính-band-trên-backend).
- Chấm một Part có band riêng nếu đủ bằng chứng cho Part đó. Các ca thiếu dữ liệu giữ nhận xét có dẫn chứng cùng lý do chưa có điểm. Nút nghe kiểm lại quyền và revision trước khi phát đoạn. Kết quả thử không đưa vào lịch sử hay thống kê học viên.
- Khi Gemini mất nhiều thời gian xử lý nhiều clip, lượt rubric chờ tối đa 50 giây ở bước Gemini và hiển thị lỗi để người thử chủ động thử lại.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Chấm một mẫu đủ ba Part và nghe lại dẫn chứng | Edge desktop 158, giọng tổng hợp, kho thử và tài khoản cô lập, Groq và Gemini thật | Ba Part đủ 52, 95 và 68 từ có mốc. Lần chạy bản cuối trả `7, 7, 7, 7` và band 7,0, có dẫn chứng cả ba Part ở từng tiêu chí. Dùng ba yêu cầu Groq và một yêu cầu Gemini, bước Gemini mất khoảng 6,5 giây. |
| Làm tròn và phân biệt band Part | Backend và Edge với điểm kiểm `6, 7, 6, 6` | Trung bình 6,25 làm tròn thành 6,5. Chấm riêng Part 2 trả 6,5 cho Part 2 và band toàn bài trống. |
| Thiếu Part, thiếu câu, clip im lặng, đoạn nói ngắn, thiếu dẫn chứng ở một tiêu chí | Kiểm thử backend và ca giao diện có dữ liệu mô phỏng trên Edge | Band toàn bài trống. UI giữ phần nhận xét có căn cứ và hiển thị lý do. |
| Kiểm thử hồi quy và giới hạn production | Local, PostgreSQL cô lập bằng PGlite | 59 kiểm thử backend liên quan đạt. Build frontend đạt. Bản production không chứa trang thử hoặc mã gọi API rubric. |
| Giao diện xem trước W/S trên các trang cũ | Edge với bản production và API mô phỏng | Đạt ở bốn kích thước cửa sổ, gồm chế độ sáng/tối, bàn phím và trạng thái hết hạn. |

#### Phần còn mở

- Điểm từ mẫu tổng hợp chưa được hiệu chuẩn với giáo viên, giọng Việt, tiếng nền hoặc bài thi thực tế. Cùng bộ mẫu ở phiên bản prompt đầu trả `7, 7, 7, 8` và band 7,5. Ngưỡng bằng chứng và mức điểm cần kiểm lại trên bộ đối chứng ở AI-S-07.
- API thử chỉ chạy với ID lượt mẫu được cấu hình. Chưa lưu kết quả dài hạn hoặc mở band AI cho học viên.

#### Bước tiếp theo

1. Dùng bộ đối chứng đã duyệt ở AI-S-07 để đo sai lệch theo tiêu chí, theo band và theo chất lượng audio trước khi đề xuất mở tính năng.

#### Tài liệu và cách tái hiện

- [API rubric Speaking](../API.md#chấm-speaking-theo-rubric-từ-audio-và-transcript-thử-nội-bộ).
- Đặt `VITE_SPEAKING_TRANSCRIPT_SAMPLE_ATTEMPT_ID` ở frontend và `SPEAKING_TRANSCRIPT_SAMPLE_ATTEMPT_ID` ở backend bằng cùng ID lượt luyện mẫu đã lưu. Mở `/speaking-audio-lab.html` ở chế độ dev trên localhost bằng tài khoản chủ bài. Chọn **Rubric IELTS**, chọn **Toàn bài** hoặc một Part, rồi bấm chấm mẫu.

</details>

### 2026-12-06-ai-s-07-hieu-chuan-speaking

<details>
<summary>Tiến độ AI-S-07 Hiệu chuẩn Speaking ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

Đã có công cụ tính số liệu đối chiếu và kiểm kỹ thuật trên Edge với mẫu tổng hợp có và không có tiếng nền. Chưa đạt phần đối chiếu mù với giáo viên. Người dùng xác nhận hiện chưa có bộ bài kèm phiếu chấm. Điểm và band của đợt kiểm tiếp tục chỉ dùng nội bộ.

#### Công việc đã thực hiện

- Tham khảo tài liệu IELTS, gồm mẫu Part 2 của Tina, Việt Nam, band công bố 5 và nhận xét giám khảo. Nhận xét đề cập việc duy trì lời nói cùng do dự/lặp từ, vốn từ đủ cho chủ đề quen thuộc, lỗi thì và bỏ từ. Bài tham khảo chỉ có Part 2, không dùng làm cặp band toàn bài hoặc gán điểm số cho từng tiêu chí. [Bài mẫu và nhận xét chính thức](https://ielts.org/organisations/ielts-for-organisations/understanding-ielts-scoring/resources-for-setting-your-ielts-scores).
- Tạo công cụ tính MAE, sai lệch có dấu, tỷ lệ trong ±0,5 và ±1 band, tỷ lệ có band, thiếu dẫn chứng, lỗi, WER, độ trễ và usage. Báo riêng theo nhóm giọng, micro và điều kiện tiếng nền. Kết quả tổng hợp không chép lời hoặc xuất điểm từng người.
- Tạo bản nền nhiễu từ WAV tổng hợp ở 12 dB và 4 dB SNR. Thu lại bằng Edge qua micro ảo, sau đó xác nhận audio WebM/Opus giải mã được. Không gửi các tệp thử ra provider.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Công thức đối chiếu và phạm vi | Fixture số có cặp điểm | 2 test đạt, gồm WER, ca thiếu band, tách điểm audio-only, số liệu theo nhóm và loại phiên bản nhiễu khỏi số bài độc lập xét ngưỡng. Các số của fixture chỉ kiểm công thức. |
| Thu mẫu yên, nhiễu 12 dB và 4 dB | Microsoft Edge 158, micro ảo | Cả ba mẫu thu và giải mã được. Kiểm tra này xác nhận đường thu lại và nghe, chưa đo độ chính xác phiên âm hoặc điểm khi có nhiễu. |
| Micro thật | Edge 158, không dùng cờ thiết bị giả | Edge thấy 4 mục đầu vào âm thanh, yêu cầu mở micro trả `NotAllowedError` trong môi trường chạy. Không thu hoặc lưu audio cá nhân. |
| Giọng Việt và giám khảo | Tài liệu IELTS công khai | Có bài tham chiếu giọng Việt và nhận xét giám khảo. Chưa có cặp AI–giáo viên trên cùng lượt đủ ba Part. |

#### Phần còn mở

- Chưa thể báo MAE, WER, sai lệch theo nhóm giọng hoặc độ ổn định của AI trên bài thật. Chưa có âm thanh thu từ micro thật có phiếu giáo viên. Bài tham chiếu công khai không được đưa lên nhà cung cấp.
- Chưa có căn cứ mở band Speaking cho học viên.

#### Bước tiếp theo

1. Tập hợp ít nhất 30 bài độc lập có đủ ba Part, bản chép lời và phiếu bốn tiêu chí. Hai giáo viên chấm độc lập trước khi xem nhận xét AI và thống nhất điểm dùng làm tham chiếu. Cùng bài có thể thêm bản thu nhiễu hoặc micro khác để đo độ bền, gắn `variant: true`.
2. Chạy chế độ transcript và audio trên cùng lượt được phép xử lý. Ghi cặp điểm, WER, audio đủ điều kiện, thiết bị, tiếng nền, request/token/chi phí. Giữ các bài bị từ chối trong mẫu số khi báo độ phủ.

#### Tài liệu và cách tái hiện

- [Bộ tiêu chí Speaking IELTS](https://ielts.org/cdn/ielts-guides/ielts-speaking-band-descriptors.pdf) · [Ngưỡng mở thử](../intent/dieu-kien-mo-thu-cham-ai.md#điều-kiện-xét-mở-cho-học-viên).
- Chạy `node --test backend/tests/speaking-calibration.test.mjs` để kiểm công thức. Chạy `node backend/scripts/speaking-calibration.mjs <file-json-cục-bộ>` để xuất số liệu. Tệp có `kind` là `MEASURED` cho kết quả thật hoặc `FIXTURE` cho ca thử và mảng `samples`. Mỗi mẫu có `id`, `accent`, `microphone`, `noise`, phiếu `teacher`, kết quả `audio` và `transcript` theo mã bốn tiêu chí trong bài kiểm thử. Trường `transcription` nhận cặp `reference` và `hypothesis` theo clip. Dữ liệu thật lưu cục bộ ngoài Git.
- Dùng `node .tmp/qa-ai-s07-edge.mjs` trên máy đã có backend build, Edge và Playwright để tái tạo các ca micro ảo, tiếng nền và kiểm tra micro thật.

</details>

### 2026-12-06-ai-w-01-dau-vao-writing

<details>
<summary>Tiến độ AI-W-01 Đầu vào chấm Writing ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

Đã chuẩn bị đầu vào backend cho lượt Writing mẫu Academic và General. Chỉ đọc lượt Luyện tập đã hoàn thành của đúng chủ bài trong danh sách pilot còn hạn. Không sửa giao diện và chưa bật cho học viên.

#### Công việc đã thực hiện

- Service `prepareWritingInput` đọc đúng `exam_skill_id`, form, số phiên bản, đề của từng Task, nguyên văn bài đã lưu và số từ. Bài nộp theo đề cũ vẫn dùng được bản đã lưu khi đề đó chuyển sang ARCHIVED.
- Lượt mới dùng phạm vi Task lưu khi bắt đầu. Lượt cũ dùng section của chính đề hoặc các Task có văn bản hợp lệ để suy ra phạm vi. Hàng thuộc đề khác hoặc đã xóa bị loại.
- Task 1 Academic đọc bytes ảnh JPG, PNG hoặc WebP từ bucket đề thi, tối đa 5 MB. Chấp nhận mã object hoặc URL công khai cũ của chính bucket đó. Kiểm tra loại ảnh trước khi tạo đầu vào. General và Task 2 không tải ảnh.
- Đánh dấu riêng khi thiếu đề, bài hoặc ảnh. Lỗi kho tạm thời được trả riêng để có thể thử lại. Kiểm hạn và quyền trước khi đọc ảnh, rồi xác minh lại sau khi đọc.
- Chuẩn bị đầu vào không lưu thêm bản sao bài/ảnh, không đổi trạng thái job và không gọi provider.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Typecheck, build và hồi quy backend | Local và PostgreSQL cô lập bằng PGlite | Typecheck và build đạt, 168 test đạt, 5 bỏ qua, 0 lỗi. Ba file cần máy chủ PostgreSQL ngoài PGlite nằm ngoài lệnh chạy local. |
| Academic Task 1 biểu đồ, bản đồ và quy trình | PostgreSQL cô lập, ảnh PNG fixture | Đúng Task, đúng ảnh. Đề v1 đã lưu vẫn lấy nội dung và ảnh v1 sau khi v2 công bố. |
| General Task 1 dạng thư và Task 2 essay | Bài mẫu lưu qua luồng luyện Writing | Đúng form, nguyên văn và số từ. Luyện một Task chỉ tạo đầu vào cho Task đó. |
| Lượt cũ, thiếu Task và ảnh, nhầm quyền hoặc đề | PostgreSQL cô lập | Xác định lại phạm vi từ dữ liệu hợp lệ, giữ lý do thiếu. Chặn sai chủ, ngoài danh sách, chưa hoàn thành, pilot tắt và hết hạn trong lúc đọc ảnh. |
| Adapter ảnh của bucket đề | Supabase SDK với phản hồi HTTP giả lập | Đọc đúng object. Phân biệt ảnh mất với lỗi kho, từ chối ảnh sai định dạng, ảnh quá lớn và URL ngoài bucket. |

#### Phần còn mở

- Chưa nối bộ chấm Writing và chưa gọi Gemini. Job Writing tiếp tục ở trạng thái `QUEUED`.
- Kiểm thử dùng bài, ảnh và kho giả lập trên môi trường cô lập. Chưa gọi bucket Supabase thật.

#### Bước tiếp theo

1. AI-W-02 dùng đầu vào đã chuẩn bị để nhận xét từng Task và giữ tiêu chí Task Achievement trống khi thiếu ảnh.

#### Tài liệu và cách tái hiện

- [Backlog Writing AI](../intent/backlog-cham-diem-speaking-writing-ai.md#task-writing) · [Hợp đồng và API thử](../API.md#lưu-yêu-cầu-và-kết-quả-chấm-ai-ws-thử-nội-bộ).
- Từ thư mục `backend`, chạy `npm.cmd run build`, đặt `SAMPLE_TEST_PGLITE_MODULE` đến module PGlite cục bộ rồi chạy `node --test tests/ws-attempts.integration.mjs`.

</details>

### 2026-12-06-ai-w-02-05-writing

<details>
<summary>Tiến độ AI-W-02 đến AI-W-05 Chấm Writing ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

Đã nối Writing từ bài mẫu đã lưu tới worker, kết quả PostgreSQL và trang thử hiện có. Cờ Writing mặc định tắt. UI cũ giữ nguyên và chưa bật cho học viên. AI-W-05 đã có công cụ đo, phần đối chiếu giáo viên còn mở vì chưa có bộ bài với hai phiếu chấm độc lập.

#### Công việc đã thực hiện

- **AI-W-02** Chấm riêng từng Task qua adapter Gemini đã có quản lý quota và ngân sách. Gửi ảnh nếu là Task 1 Academic và ảnh hợp lệ. Rubric phân biệt mô tả số liệu Academic, thư General và bài luận Task 2. Backend kiểm JSON, điểm và trích dẫn thuộc đúng bài của Task. Thiếu ảnh giữ Task Achievement trống. Task thiếu bài hoặc thiếu đề bỏ qua yêu cầu Gemini. Với bài dưới 150/250 từ, bản thử giữ nhận xét và để trống điểm. Ca lạc đề hoặc chưa xác định được mức đáp ứng đề giữ tiêu chí nội dung trống. [Tiêu chí chính thức](https://cdn.ielts.org/Guides/ielts-writing-band-descriptors.pdf).
- **AI-W-03** Dùng phiên bản rubric đã gắn cho job, tính band từng Task và áp trọng số Task 1/Task 2 là 1:2 trên điểm thô. Làm tròn tổng một lần về bước 0,5. Khi chỉ luyện một Task hoặc toàn bài thiếu căn cứ, band toàn bài để trống. Điểm giáo viên và thống kê học tập giữ riêng. [IELTS Academic Writing](https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-writing) · [IELTS General Training Writing](https://ielts.org/take-a-test/test-types/ielts-general-training-test/ielts-general-training-format-writing).
- **AI-W-04** Trang thử hiển thị form, phiên bản đề, band, tiêu chí, lý do, dẫn chứng và ưu tiên cải thiện. Hai Task chuyển bằng nút chọn và giữ Task khi F5. Điểm giáo viên đã công bố đọc qua luồng hiện có và dẫn đến trang kết quả gốc. Hết hạn bỏ kết quả AI theo API.
- **AI-W-05** Chuẩn bị công cụ đối chiếu hai phiếu độc lập và kết quả AI theo Academic/General và Task 1/2. Báo MAE, sai lệch, độ phủ band, thiếu dẫn chứng, lỗi, độ trễ và token nếu có. Số đo token/độ trễ trên job là cho lần xử lý lưu kết quả, còn ngân sách PostgreSQL tính cả các lần gửi lại.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Hợp đồng, build và hồi quy | Local, backend với PostgreSQL cô lập | Typecheck và build đạt. Backend 178 test đạt, 5 bỏ qua, 0 lỗi. Frontend 203 test đạt và bản build không chứa trang lab. |
| Luồng Writing từ bài đã lưu đến kết quả | PostgreSQL cô lập, Gemini và ảnh đề giả lập | Đọc đúng ảnh/nguyên văn cho Academic, chấm thư General, chặn trích dẫn chéo Task và trường band do model tự thêm. Đạt ca thiếu Task, thiếu ảnh, bài ngắn, lạc đề và hết hạn trước Task tiếp theo. |
| Tính band | Kiểm với điểm fixture | Task 1 thô 6,25 hiển thị 6,5. Task 2 thô 6,75 hiển thị 7,0. Tổng theo trọng số làm tròn thành 6,5. |
| Giao diện và điểm giáo viên | Edge 158, API và PostgreSQL cô lập, phiếu giáo viên fixture | Academic đổi Task bằng bàn phím, giữ Task sau F5 và thấy hai nguồn điểm. General luyện một Task chỉ hiện Task đó. Bài hết hạn ẩn kết quả. |
| Công thức hiệu chuẩn | Dữ liệu fixture hai người chấm | Đạt ca tách form/Task, xử lý bài thiếu band, loại trường hợp trùng và giữ cổng chất lượng đóng với fixture. |

#### Phần còn mở

- Chưa gọi Gemini thật trong đợt này. Bộ chấm Writing đã nối vào luồng nội bộ, độ chính xác band và chất lượng lời nhận xét chưa được đo với giáo viên.
- Chưa có hai phiếu chấm Writing độc lập cho mỗi bài. Bộ đề và nhận xét giám khảo công khai chỉ dùng để tham khảo rubric. Ngưỡng mở band cần ít nhất 30 bài độc lập có cặp điểm, MAE ≤ 0,5 và ít nhất 80% trong ±0,5, kèm báo cáo độ phủ. [Điều kiện mở thử](../intent/dieu-kien-mo-thu-cham-ai.md).

#### Bước tiếp theo

1. Dùng hai giáo viên chấm độc lập, không xem điểm AI, trên bộ Writing Academic và General đủ hai Task đã được phép xử lý. Chạy báo cáo đo, xem riêng độ lệch và độ phủ theo form rồi mới xét mở thử cho học viên.

#### Tài liệu và cách tái hiện

- [API và cờ mở nội bộ](../API.md#lưu-yêu-cầu-và-kết-quả-chấm-ai-ws-thử-nội-bộ). Trang dùng `/ai-feedback-lab.html` trong Vite dev. Dùng `AI_FEEDBACK_WRITING_WORKER_ENABLED=true` cùng hai cờ pilot và worker đã có, trên database mẫu đã cấu hình.
- Chạy `npm.cmd run build` trong backend, đặt `SAMPLE_TEST_PGLITE_MODULE`, rồi chạy các test `tests/ws-attempts.integration.mjs` và `tests/writing-calibration.test.mjs`. Kiểm tra Edge qua `node .tmp/qa-ai-ws05-edge.mjs` từ gốc workspace.
- Báo cáo đối chiếu chạy qua `node backend/scripts/writing-calibration.mjs <file-json-cục-bộ>`. File có `kind` là `MEASURED` hoặc `FIXTURE`, mảng `samples` gồm mã mẫu, form, `teachers` với hai bí danh và điểm tiêu chí theo `task1`/`task2`, cùng `response` là phản hồi API job Writing đã kết thúc. Mẫu cấu trúc nằm ở [kiểm thử hiệu chuẩn](../../backend/tests/writing-calibration.test.mjs). Kết quả tổng hợp không xuất văn bản bài hoặc danh tính giáo viên.

</details>

### 2026-12-06-ai-ws-01-ai-s-01

<details>
<summary>Tiến độ hợp đồng phản hồi AI và thử transcript Speaking ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

AI-WS-01 đã có hợp đồng v1, schema Zod và bộ phản hồi mẫu. AI-S-01 đã dựng lab nội bộ với đề Speaking mẫu và đã thử nhận dạng qua Web Speech API. Luồng với sự kiện nhận dạng mô phỏng đạt. Dịch vụ nhận dạng thật trong phiên chạy headless chưa trả transcript. Lab chỉ chạy ở Vite dev trên loopback và dùng dữ liệu mẫu.

#### Công việc đã thực hiện

- Chốt trạng thái job, phạm vi và mã tiêu chí, dẫn chứng, phiên bản chấm, cách biểu diễn điểm thiếu và dữ liệu hết hạn. Bao phủ Writing hai Task, Speaking transcript và Speaking audio trong bộ phản hồi mẫu.
- Lab dùng `AnswerRecorder` hiện có và mở một phiên nhận dạng riêng theo `questionId`/`revision`. Chỉ ghép kết quả `final`, giới hạn chờ khi dừng, phân biệt bản chép lời có thể thiếu với bản không có nội dung. Thu audio và nhận dạng kết thúc độc lập.
- Lab có lựa chọn nhận dạng từ micro mặc định hoặc track đang thu và chế độ chỉ trên thiết bị. Các lần thu mới thay thế kết quả của đúng câu. Dữ liệu ghi thử ở trong bộ nhớ trình duyệt.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Schema phản hồi và các trạng thái job | Backend local | 6/6 kiểm thử đạt. Kiểm thiếu ảnh Writing, sai phạm vi dẫn chứng, transcript gán điểm audio, lỗi retry và hết hạn. |
| Transcript và hồi quy thu Speaking | Frontend local | 48/48 kiểm thử đạt gồm xử lý đoạn final, record lại, lỗi quyền, lỗi mạng, nhận dạng tự kết thúc và timeout khi dừng. |
| Thu audio thật qua `MediaRecorder` với Web Speech mô phỏng | Edge headless, micro phát WAV lời đáp tổng hợp | Nghe lại được audio. Kết quả final gắn đúng câu/lần ghi. Lỗi mạng hoặc quyền phía nhận dạng vẫn giữ được audio. Đổi câu và tải lại đúng trạng thái. Không có yêu cầu tới API ứng dụng. |
| Bố cục lab | Edge headless | Kiểm không tràn ngang tại 375 × 812, 768 × 900, 1366 × 768 và 812 × 375. |
| Web Speech thật, chế độ micro mặc định | Chrome 158.0.8127.108 và Edge 158.0.4370.45, headless và micro WAV | Cả hai tạo được audio nhưng Web Speech trả `audio-capture`. |
| Web Speech thật, truyền audio track | Chrome và Edge headless | Track micro ảo chờ quá hạn lúc dừng. Thử riêng trên Chrome bằng track giải mã trực tiếp từ WAV có `start` và `audiostart`, sau đó trả `network`. Chưa nhận được text. |
| Nhận dạng trên thiết bị | Chrome và Edge headless | Chrome báo gói `en-US` có thể tải nhưng `SpeechRecognition.install()` trả `false`. Khi thử trước cài đặt, Chrome báo `language-not-supported`. Edge báo `unavailable`. |
| Kiểm lại lần ghi do người dùng thực hiện | Trình duyệt tích hợp trong Codex, tab lab đang mở | Câu `p1q0` lần ghi 2 có audio 2,7 giây trong bộ nhớ, trình phát đã nạp đủ dữ liệu và không báo lỗi giải mã. Web Speech trả `language-not-supported` khi bật đồng thời `start(audioTrack)` và nhận dạng chỉ trên thiết bị. Chưa xác định trạng thái gói `en-US` từ tab này. Giữ nguyên tab và bản ghi. |
| Ranh giới triển khai | Build local | Backend và frontend build đạt. Kiểm `frontend/dist` không có trang hoặc mã lab. UIs và route dành cho học viên hiện tại dùng bản xem trước đã có. |

#### Phần còn mở

- AI-S-01 còn xác minh Web Speech trả transcript thật với micro vật lý trong một phiên có dịch vụ mạng hoặc gói on-device hoạt động và thử Safari trên thiết bị phù hợp. Chưa có số đo độ chính xác cho nhận dạng thật.
- Xác định phương án chép lời dự phòng trên audio đã lưu thuộc AI-S-02. API, worker và ghi kết quả cho lượt làm nằm ở các task tiếp theo.

#### Bước tiếp theo

1. Dùng cùng hai câu và WAV mẫu để so lại trên trình duyệt có engine hoạt động. Ghi tỷ lệ transcript đủ dùng và các trường hợp bỏ đoạn trước khi chọn cách tích hợp Speaking.

#### Tài liệu và cách tái hiện

- [Hợp đồng phản hồi v1](../intent/hop-dong-phan-hoi-ai-ws-v1.md) · [Backlog task](../intent/backlog-cham-diem-speaking-writing-ai.md).
- Từ `frontend`, chạy `npm run dev -- --host 127.0.0.1 --port 4316`. Mở [lab nội bộ](http://127.0.0.1:4316/speaking-transcript-lab.html), bật tùy chọn transcript rồi đọc đoạn mẫu tiếng Anh hoặc dùng micro ảo phát đoạn ấy. Chọn **Dừng và xem kết quả** để xem audio theo câu và trạng thái nhận dạng.
- Theo [Web Speech API](https://webaudio.github.io/web-speech-api/), chế độ nhận dạng trên thiết bị phụ thuộc vào ngôn ngữ và engine sẵn có của trình duyệt. Lab chỉ dùng dữ liệu phi cá nhân và không gọi Gemini hay Supabase.

</details>

### 2026-12-06-ai-ws-02-luu-job-cham-ai

<details>
<summary>Tiến độ AI-WS-02 lưu job chấm AI ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

API `GET` và `POST` lưu yêu cầu, trạng thái và kết quả AI Writing/Speaking trên PostgreSQL. Đã chạy migration và kiểm bằng bài mẫu trên PostgreSQL cô lập. UI hiện có giữ nguyên. API thử chỉ phục vụ các UUID mẫu được cấu hình ngoài production.

#### Công việc đã thực hiện

- Migration 30 tạo `ai_feedback_jobs` riêng. Khóa duy nhất theo lượt kỹ năng chặn job trùng. Backend lấy đề, phạm vi và quy tắc chấm từ bài đã lưu. Mỗi lượt mẫu có một chế độ chấm đã chọn. Lượt cũ chỉ dùng phạm vi khi có thể xác định từ dữ liệu đã lưu.
- Chủ bài dùng `POST` để nhận mã job và `GET` để đọc lại. Gửi lặp trả job hiện có. Kết quả dùng schema v1. Đường ghi phía server kiểm chuyển trạng thái, revision và hạn của bài trước khi cập nhật. Nội dung hết hạn trả trạng thái `EXPIRED` và ẩn kết quả khi đọc.
- Bảng bật RLS và thu hồi quyền đọc trực tiếp của `anon` và `authenticated`. Các API không ghi sang điểm công bố, yêu cầu chấm giáo viên hoặc lượt hỗ trợ.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Gửi mẫu Writing và Speaking, quyền sở hữu và cờ mở API | PostgreSQL cô lập qua PGlite, API backend | Người khác và lượt ngoài cấu hình nhận 404. Tuyến vắng mặt ở production. Kiểm bài chưa hoàn thành và chế độ chấm không khớp. |
| Tám lần gửi đồng thời từ hai bộ xử lý API | PostgreSQL cô lập | Một lần trả 201, bảy lần trả 200 cùng mã job. PostgreSQL từ chối chèn bản ghi thứ hai với cùng lượt. |
| Ghi trạng thái và kết quả mẫu rồi đọc qua bộ xử lý mới | PostgreSQL cô lập | Đọc lại `QUEUED`, `PROCESSING`, `RETRY_SCHEDULED`, `COMPLETED` và `INSUFFICIENT_EVIDENCE`. Hai lần ghi cùng revision chỉ một lần thành công. Payload sai phạm vi hoặc quy tắc chấm bị từ chối. |
| Hết hạn và hồi quy W/S | PostgreSQL cô lập và test backend | Typecheck, build và 68 kiểm thử đạt. Bài hết hạn ẩn kết quả, gửi lại trả 410. Lịch sử, Dashboard, điểm và lượt chấm giáo viên giữ nguyên. |

#### Phần còn mở

- Chưa áp migration lên cơ sở dữ liệu dùng chung. Kết quả thử là fixture; đợt này chưa có worker gọi nhà cung cấp và chưa bật cho học viên.

#### Bước tiếp theo

1. Tại AI-WS-03, nối worker với API ghi trạng thái nội bộ, xử lý retry, phục hồi và dọn dữ liệu dẫn xuất đã hết hạn.

#### Tài liệu và cách tái hiện

- [Migration PostgreSQL](../csdl/30_ai_feedback_jobs.sql) · [API nội bộ](../API.md#lưu-yêu-cầu-và-kết-quả-chấm-ai-ws-thử-nội-bộ).
- Build backend, đặt `SAMPLE_TEST_PGLITE_MODULE` và chạy `node --test tests/ws-attempts.integration.mjs` trong thư mục `backend`. Bộ kiểm tự tạo dữ liệu mẫu cô lập, áp migration và không gọi nhà cung cấp AI theo mặc định.

</details>

### 2026-12-06-ai-ws-03-worker-cham-ai

<details>
<summary>Tiến độ AI-WS-03 Worker chấm AI ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

Đã nối worker xử lý hàng đợi PostgreSQL với hai chế độ chấm Speaking mẫu. Đã kiểm thử cục bộ bằng lượt luyện và audio tổng hợp. Worker mặc định tắt, chỉ nhận UUID mẫu đã cấu hình và bị chặn ở production. Đợt này chỉ sửa backend và tài liệu, chưa bật cho học viên.

#### Công việc đã thực hiện

- Migration 31 thêm `lease_until` và `run_count`. Worker nhận job bằng một câu lệnh khóa hàng và cập nhật revision. Lease hết sau 150 giây. Worker thay thế có thể tiếp quản và revision ngăn lần chạy cũ ghi đè.
- Một lần xử lý có tối đa hai phút. Cho phép nhận tối đa ba lần. Lỗi tạm thời được thử lại sau 15 và 30 giây, lỗi hạn mức sau 60 và 120 giây. Lỗi dữ liệu đầu vào hoặc phản hồi AI không hợp lệ kết thúc job.
- Dùng đúng bản ghi đã xác nhận theo chủ bài, phiên bản đề, câu hỏi và Part. Giữ kết quả và dẫn chứng theo hợp đồng v1. Kiểm tra chủ bài, hạn lưu và lease trước khi đọc bài, gửi dữ liệu ra ngoài và lưu kết quả.
- Quét mỗi lượt tối đa 100 job hết hạn, bị hủy hoặc có chủ tài khoản đã xóa. Job chuyển `EXPIRED` và xóa `details` chứa kết quả, nhận xét và dẫn chứng. Transcript đầy đủ và audio không có bản sao riêng trong hàng đợi.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| `npm.cmd run typecheck` và `npm.cmd run build` | Backend local | Đạt |
| Hợp đồng v1, Speaking, lưu job và hồi quy nghiệp vụ W/S | PostgreSQL cô lập bằng PGlite với migration 30 và 31 | 77 test đạt. Bao gồm hai worker tranh một job, tiếp quản lease, timeout, lịch thử lại 429 và 503, giới hạn ba lần, tài khoản bị xóa và dọn dẫn chứng đã lưu. |
| Bài Speaking mẫu Part 1 | Bản WAV tổng hợp đã lưu, giả lập phản hồi Groq và Gemini | Lưu trích dẫn transcript và lưu mốc audio 200–1.050 ms trên đúng câu. Mẫu ngắn trả `INSUFFICIENT_EVIDENCE` và band tổng để trống. |
| Hồi quy backend mở rộng | Local với PGlite | 150 đạt, 5 bỏ qua. Các ca cần máy chủ PostgreSQL ngoài PGlite vướng kết nối ở nhóm lịch sử đề, dịch vụ quản lý đề và Exam Editor. |

#### Phần còn mở

- Job Writing ở `QUEUED` vì bộ chấm viết thuộc AI-W-01/02. Đã kiểm tra worker không nhận job Writing.
- Kiểm thử worker dùng provider giả lập. Chưa chạy worker với Groq và Gemini thật hoặc áp dụng migration trên cơ sở dữ liệu dùng chung.
- Lease và revision bảo đảm chỉ một lần chạy có thể ghi kết quả. Yêu cầu đã gửi tới provider có thể được gửi lại sau khi worker mất lease.

#### Bước tiếp theo

1. AI-WS-04 kiểm tra xoay key, hạn mức theo project và ngân sách trước khi mở rộng thử nghiệm.

#### Tài liệu và cách tái hiện

- [Backlog chấm AI](../intent/backlog-cham-diem-speaking-writing-ai.md)
- [API và điều kiện bật worker](../API.md#lưu-yêu-cầu-và-kết-quả-chấm-ai-ws-thử-nội-bộ)
- [Kiểm thử job W/S đã lưu](../../backend/tests/ws-attempts.integration.mjs). Từ thư mục `backend`, chạy `npm.cmd run build`, đặt `SAMPLE_TEST_PGLITE_MODULE` đến module PGlite cục bộ rồi chạy `node --test tests/ws-attempts.integration.mjs`.

</details>

### 2026-12-06-ai-ws-04-gemini

<details>
<summary>Tiến độ AI-WS-04 Xoay khóa và giới hạn Gemini ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

Đã nối cấu hình Gemini vào worker và API nhận xét Speaking mẫu. Đã kiểm bằng bài Speaking nội bộ, bản WAV tổng hợp và Gemini giả lập trên PostgreSQL cô lập. Đợt này chỉ thay đổi backend và tài liệu. Chưa áp dụng migration lên cơ sở dữ liệu dùng chung hoặc bật cho học viên.

#### Công việc đã thực hiện

- Cấu hình theo thứ tự ưu tiên với mã project và tên biến secret. Lỗi khóa chuyển sang khóa kế tiếp. Lỗi quyền cấp project bỏ qua cả nhóm. Lỗi model có mã riêng, còn timeout và lỗi máy chủ dùng lịch thử lại có giới hạn của worker.
- Lưu thời gian chờ của lỗi `429` theo project và model trong PostgreSQL. Job chọn mốc muộn hơn giữa thời gian chờ đã lưu và lịch thử lại của worker. Khi nhận diện hạn mức ngày, chờ ít nhất đến nửa đêm giờ Pacific. [Hạn mức Gemini](https://aistudio.google.com/docs/rate-limits).
- Dùng chung bộ đếm tích lũy cho số lượt gửi, token và giây audio của Gemini. Tính cả phần giữ chỗ cho `countTokens` và `generateContent`. Token đầu vào lấy từ `countTokens` và cộng phần dự trù cho đầu ra, schema. Lưu riêng số token Gemini báo lại. Các bảng giới hạn chỉ lưu số đo và mốc thời gian, không lưu khóa hay nội dung bài. [Đếm token Gemini](https://aistudio.google.com/docs/tokens).
- Khi hết ngân sách, API trả `FEEDBACK_BUDGET_EXHAUSTED` và job kết thúc với `BUDGET_EXHAUSTED`. Mặc định các trần bằng 0. Chỉ cấp quyền gửi mẫu khi backend được cấu hình rõ các project Free Tier đã xác nhận.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| `npm.cmd run typecheck` và `npm.cmd run build` | Backend local | Đạt |
| Kiểm thử backend | Local và PostgreSQL cô lập bằng PGlite | 156 đạt, 5 bỏ qua, 0 lỗi. Bỏ ba file cần máy chủ PostgreSQL riêng khỏi lệnh chạy local. |
| Bài Speaking mẫu đã lưu | Worker, adapter thật và phản hồi Groq/Gemini giả lập | Khóa lỗi chuyển sang khóa hợp lệ và lưu trích dẫn. Ca audio dùng đúng WAV, lưu mốc nghe và ghi nhận 18 giây giữ chỗ cho hai lượt gửi của clip 8,74 giây. |
| Hạn mức và ngân sách | PostgreSQL cô lập, hai adapter dùng chung bộ đếm | `429` khóa cả nhóm cùng project/model qua khởi động lại, tôn trọng `Retry-After` và ngày Pacific. Trần request, token và audio chặn đúng lần gửi. Worker hết ngân sách dừng trước phiên âm. |

#### Phần còn mở

- Chưa gọi Gemini thật hoặc xác minh Free Tier/billing của các project. Cờ Free Tier là xác nhận cấu hình của người vận hành. Các ngưỡng trong PostgreSQL giới hạn sử dụng của đợt thử và không phải số tiền trên hóa đơn nhà cung cấp.
- Ngân sách mới áp dụng cho Gemini. Groq và bộ chấm Writing thuộc luồng riêng.

#### Bước tiếp theo

1. AI-WS-05 nối các trạng thái của job đã lưu vào UI thử nội bộ.

#### Tài liệu và cách tái hiện

- [Cấu hình backend](../API.md#khóa-và-model-gemini) và [migration 32](../csdl/32_ai_feedback_gemini_budget.sql).
- Từ `backend`, chạy `npm.cmd run build`, đặt `SAMPLE_TEST_PGLITE_MODULE` đến module PGlite cục bộ, rồi chạy `node --test tests/gemini-feedback-pilot.integration.mjs tests/ws-attempts.integration.mjs`.

</details>

### 2026-12-06-ai-ws-05-ui-job

<details>
<summary>Tiến độ AI-WS-05 Giao diện job chấm AI ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

Đã nối trang thử nội bộ Writing và Speaking vào API chấm AI đã lưu. Trang chạy ở Vite dev trên loopback và giới hạn ở danh sách lượt mẫu. Đợt này chỉ thay đổi trang thử mới và cấu hình phục vụ trang. Ba điểm vào dự kiến trong UI cũ giữ nguyên. Chưa bật cho học viên.

#### Công việc đã thực hiện

- Dùng lại phiên đăng nhập, API client, Button, Chip, SegmentedTabs và token màu của IELTSpace. Có thể chuyển lượt mẫu hoặc mở trực tiếp bằng đường dẫn có UUID trong danh sách.
- Trang đọc job qua GET khi mở và sau F5. POST chạy khi người thử gửi. Hiển thị trạng thái chờ, đang chấm, lịch thử lại, lỗi, kết quả, thiếu dẫn chứng và hết hạn.
- Hiển thị điểm theo Task hoặc Part, lý do chưa có điểm, trích dẫn và mốc audio khi kết quả có dữ liệu tương ứng.
- Tạm ngừng polling khi tab ẩn, đọc lại khi quay lại và dừng polling sau khi job kết thúc. Nút **Kiểm tra lại** chỉ đọc trạng thái API. Worker xử lý lịch thử lại, còn một job đã kết thúc không có thao tác gửi lại trong đợt này.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| `npm.cmd run build` | Frontend local | Đạt. Trang thử không có trong thư mục `dist`. |
| Gửi và đọc job Speaking, thử lại, thiếu dẫn chứng và hết hạn | Edge 158.0.4370.45, API và worker thật, PostgreSQL cô lập bằng PGlite, bộ chấm giả lập | Hiện đúng các trạng thái và mốc thử lại. F5 đọc lại cùng job, giữ các trích dẫn đã lưu và không gửi thêm POST. Trang bỏ dẫn chứng khi API báo hết hạn. |
| Speaking audio và Writing | Edge, bài mẫu giả lập | Hiện band và mốc audio trên Speaking đủ ba Part. Writing lên hàng đợi, rồi đọc kết quả hai Task được cài bằng fixture kiểm thử UI. |
| Bố cục, bàn phím và polling | Edge, sáng/tối ở 375, 768, 1366 px và 1100 × 430 px | 8 lượt bố cục không tràn chiều ngang. Enter gửi, Space chọn nguồn. Tab ẩn không tiếp tục polling, lỗi API có thể kiểm tra lại. ID ngoài danh sách không gọi API và bài của tài khoản khác bị từ chối. |

#### Phần còn mở

- Kiểm thử dùng kết quả Speaking và Writing mẫu. Bộ chấm Writing thật chưa nối và đợt này không gọi nhà cung cấp AI thật.
- Việc nối ba điểm vào đã phác thảo cho các trang cũ nằm ngoài phạm vi đợt này. Trang thử hiển thị mốc audio từ kết quả đã lưu.

#### Bước tiếp theo

1. AI-WS-06 chốt điều kiện trước khi mở thử cho người học.

#### Tài liệu và cách tái hiện

- [Cấu hình trang thử](../API.md#khóa-và-model-gemini) và [backlog AI-WS-05](../intent/backlog-cham-diem-speaking-writing-ai.md).
- Chạy `node .tmp/qa-ai-ws05-edge.mjs` từ gốc workspace với backend đã build, Edge, Playwright và PGlite cục bộ. Harness chạy trên loopback và đóng server sau bài thử.

</details>

### 2026-12-06-ai-ws-06-mo-thu-noi-bo

<details>
<summary>Tiến độ AI-WS-06 Điều kiện mở thử ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

Đã chốt điều kiện và kiểm tra cờ vận hành cho đợt thử nội bộ bằng bài tổng hợp. Ngân sách tiền API của đợt này là 0. UI cũ giữ nguyên, production và học viên thật chưa bật.

#### Công việc đã thực hiện

- Chỉ cho người vận hành từ 18 tuổi dùng tài khoản thử, đúng chủ lượt Luyện tập và đúng danh sách UUID. Giữ tối đa 5 job đã lưu mỗi tài khoản. PostgreSQL khóa theo chủ bài để hai lần gửi đồng thời dùng cùng giới hạn.
- Kết quả AI độc lập với điểm giáo viên, hết hạn theo bài gốc, không gia hạn bài. Dữ liệu kết quả bị xóa khi hết hạn, chỉ giữ metadata và trạng thái. Chủ bài còn hạn đọc được kết quả khi tắt tiếp nhận.
- `AI_FEEDBACK_PILOT_ENABLED` mặc định tắt, chặn tạo job và gọi các API mẫu. Worker đang bật vẫn dọn job hết hạn. Gemini và Groq đều cần cờ xác nhận Free Tier riêng để gửi dữ liệu mẫu. Giữ quy định chỉ cho môi trường thử.
- Chốt cách theo dõi tỷ lệ lỗi, thiếu dẫn chứng và ngân sách bằng số liệu tổng hợp. Số đếm Gemini lấy từ PostgreSQL, mức sử dụng Groq đối chiếu console.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Cờ tắt và quyền đọc | PostgreSQL cô lập, route backend và Edge | POST trả `503`, không tạo job mới. Chủ bài còn hạn vẫn đọc được job. Lượt ngoài danh sách và người khác chủ bài bị chặn. |
| Hàng đợi khi cờ tắt | Worker và PostgreSQL cô lập | Giữ job đang chờ. Xóa nhận xét và dẫn chứng của job quá hạn. |
| Giới hạn tài khoản | Nhiều yêu cầu thử trên PGlite | Chỉ nhận đến 5 job, các yêu cầu vượt giới hạn trả `AI_FEEDBACK_OWNER_LIMIT`. Gửi lại job có sẵn trả cùng ID. |
| Giới hạn nhà cung cấp | Gemini giả lập và endpoint Groq của lab local | Cooldown theo project, giữ chỗ ngân sách qua worker, dừng khi hết ngân sách hoặc khi Groq chưa được xác nhận. |

#### Phần còn mở

- Chưa duyệt điều khoản, quyền xử lý dữ liệu và hạ tầng cho học viên thật. Không thay đổi cấu hình các project Gemini hoặc Groq thật.
- App giới hạn job theo tài khoản và giới hạn sử dụng Gemini. Groq có cờ xác nhận Free Tier, việc theo dõi mức sử dụng toàn đợt lấy từ console.

#### Bước tiếp theo

1. Nghiệm thu độ chính xác với bộ đối chứng Speaking hoặc Writing rồi mới xét mức phản hồi và nhóm học viên có thể mở.

#### Tài liệu và cách tái hiện

- [Điều kiện mở thử và cách vận hành](../intent/dieu-kien-mo-thu-cham-ai.md).
- [Kiểm thử API và worker](../../backend/tests/ws-attempts.integration.mjs).

</details>

### 2026-12-06-backlog-cham-speaking-writing-ai

<details>
<summary>Tiến độ lập backlog chấm Speaking và Writing bằng AI ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

Lập danh sách công việc triển khai sau MVP cho Speaking và Writing dựa trên kế hoạch kỹ thuật và giao diện mẫu hiện có. Các task tích hợp API, worker, provider và hiệu chuẩn ở trạng thái đề xuất.

#### Công việc đã thực hiện

- Ghi nhận bản xem trước đã có ở màn Hoàn thành, Lịch sử W/S và Kết quả. Lấy ba điểm vào làm cơ sở cho task nối UI.
- Tách task nền dùng chung, Speaking transcript, Writing và Speaking audio. Ghi phụ thuộc, đầu ra và chỉ dấu nghiệm thu theo từng mã.
- Gắn backlog sau MVP từ `TASKS.md` và ghi điều kiện cần chốt trước khi xử lý bài học viên thật.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| So khớp backlog với UI, API, quy tắc và nguồn dữ liệu hiện có | Workspace `C:\IELTS` | Đối chiếu ba điểm vào UI, nguồn audio/văn bản và phiên bản đề, rubric backend và điểm giáo viên. Các endpoint AI trong backlog là đề xuất. |
| Kiểm tài liệu | Local | Kiểm đường dẫn nội bộ và mã task tham chiếu. Đợt này chỉ thay đổi tài liệu. |

#### Phần còn mở

- Chưa chốt nhà cung cấp cho dữ liệu người học thật, phạm vi người dùng, ngân sách và ngưỡng mở band. Kết quả đo trên tài khoản và tập bài đối chứng thuộc đợt triển khai thử.

#### Bước tiếp theo

1. Khi bắt đầu triển khai, làm `AI-WS-01` để chốt hợp đồng dữ liệu và `AI-S-01` để kiểm transcript Speaking bằng bộ mẫu phi cá nhân.

#### Tài liệu và cách tái hiện

- [Backlog chấm AI Speaking và Writing](../intent/backlog-cham-diem-speaking-writing-ai.md).
- [Kế hoạch kỹ thuật](../intent/ke-hoach-cham-diem-speaking-writing-ai.md) · [Nghiệm thu UI minh họa](#2026-12-06-giao-dien-cham-speaking-writing-ai).

</details>

### 2026-12-06-cham-ai-tren-trang-ket-qua

<details>
<summary>Tiến độ tích hợp chấm AI vào trang kết quả IELTSpace ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

Speaking và Writing dùng bảng trạng thái và kết quả chấm AI ngay trên màn hình kết quả của lượt đã lưu. Luồng này chỉ hiện với lượt mẫu đã cấu hình trong Vite dev chạy local. Bài ngoài danh sách mẫu tiếp tục dùng giao diện xem trước hiện có. Chưa mở cho học viên thật.

#### Công việc đã thực hiện

- Nối hành động **Chấm bằng AI** từ lịch sử và trang hoàn thành bài mẫu vào màn hình kết quả. Màn hình đọc job từ máy chủ sau F5 và giữ Task Writing đang xem trong URL.
- Gỡ ba trang HTML thử và middleware Vite từng gửi bản ghi mẫu. Chuyển audio tổng hợp sang fixtures của backend. Speaking dùng worker để gửi đúng bản ghi đã lưu sang Groq khi chấm từ bản chép lời.
- Thêm biến tùy chọn `GROQ_API_KEY_PILOT` dành cho Speaking nội bộ. Luồng phiên âm đề thi dùng `GROQ_API_KEY` hiện có. Giữ các cờ nhà cung cấp và giới hạn bật thử mặc định tắt.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Gửi chấm, đọc lại sau F5 | Edge 158.0.4370.45, API và worker local, PGlite riêng | Speaking từ transcript và audio, Writing Academic và General đều tải lại cùng job. F5 không gửi POST mới. Kiểm tra thêm retry, giới hạn ngân sách, bài hết hạn, tài khoản khác và tab ẩn. Gemini và Groq mô phỏng trong các ca này. |
| Điểm vào chấm AI | Edge, tài khoản và lượt mẫu | Mở được màn hình kết quả từ mục chấm AI trong lịch sử và nút chấm AI ở màn hình hoàn thành. Hai thao tác chỉ đọc job đã có. |
| Kịch bản gửi tối thiểu | Edge, phản hồi provider mô phỏng | Một câu audio tổng hợp dài 4 giây và một Task Writing ngắn. Hai job lưu nhận xét kèm trạng thái thiếu dẫn chứng và đọc lại sau F5. Kịch bản thực hiện đúng một lần phiên âm và hai cặp đếm token, tạo nhận xét. |
| Giao diện xem trước hiện có | Edge, bản build production | Bốn kích thước màn hình đạt. Xem trước vẫn hoạt động với bàn phím và không gửi yêu cầu chấm. Bản build chỉ có `index.html`. |
| Khóa Groq riêng và chốt gói miễn phí | Local, fetch mô phỏng | Phiên âm thử dùng khóa pilot, phiên âm đề thi dùng khóa chính. Tắt xác nhận gói Free chặn gửi từ pilot. |
| Hồi quy | Local | Build frontend và backend đạt. Frontend 203 đạt. Backend 178 đạt, 5 skip, không lỗi trong bộ local dùng PGlite. Ba file cần PostgreSQL chạy riêng không nằm trong lệnh local. |

#### Phần còn mở

- Chờ xác nhận Groq Free và quota Gemini Free Tier cho các khóa sẽ dùng. Chưa gửi audio hoặc bài mẫu tới dịch vụ thật trong đợt này.

#### Bước tiếp theo

1. Khi đã có xác nhận Free Tier, chạy một job Speaking từ một câu audio tổng hợp và một job Writing từ bài General mẫu ngắn. Giới hạn một lần phiên âm Groq và bốn request Gemini cho hai lần đếm token và hai lần tạo nhận xét. Kiểm tra mã job và dữ liệu sau F5 trên Edge.

#### Tài liệu và cách tái hiện

- Chạy `node .tmp/qa-ai-edge-app.mjs` để kiểm lại luồng mô phỏng từ Edge. Script dùng cơ sở dữ liệu và tài khoản fixture riêng.
- Xem [cấu hình môi trường](../../backend/.env.example), [API chấm AI](../API.md#lưu-yêu-cầu-và-kết-quả-chấm-ai-ws-thử-nội-bộ) và [điều kiện mở thử](../intent/dieu-kien-mo-thu-cham-ai.md).

</details>

### 2026-12-06-chay-lai-ai-speaking-writing

<details>
<summary>Tiến độ kiểm thử lại AI Speaking và Writing ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

Rà từ hợp đồng AI-WS-01 và giao diện xem trước tới các luồng Speaking nội bộ AI-S-01 đến AI-S-06. Sửa tại lab transcript local. UI các trang cũ giữ nguyên và chưa bật AI cho học viên. Writing hiện có bản xem trước và hợp đồng phản hồi; luồng chấm thật nằm trong backlog.

#### Công việc đã thực hiện

- Lab báo khi Web Speech đã mở nguồn âm thanh hoặc dừng, trong khi bản ghi vẫn tiếp tục. Lỗi trình duyệt được giải thích tại lần ghi tương ứng. Bản chép lời cuối vẫn cần nghe đối chiếu khi nhận dạng nhầm.
- Có lựa chọn tự phiên âm bằng Groq nếu người thử đã bật trước và Web Speech không có transcript cuối. Dự phòng dùng đúng audio của lần ghi vừa chốt. Với chế độ chỉ trên thiết bị, thao tác tự gửi bị tắt. Nút dùng Groq thủ công phục vụ cả bản thu, file mẫu và trường hợp Web Speech nghe nhầm.
- Dùng Groq Whisper Large V3 Turbo sẵn có trong hạn mức miễn phí công bố. Khóa ở backend. Edge mặc định có thể dùng dịch vụ nhận dạng của Microsoft. Nhận dạng trên thiết bị còn phụ thuộc phiên bản trình duyệt và gói ngôn ngữ. [Tài liệu Edge](https://learn.microsoft.com/en-us/microsoft-edge/web-ai/speech-recognition-api) · [Hạn mức Groq](https://console.groq.com/docs/rate-limits).

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Build và kiểm thử frontend | Local | Build đạt, 203 kiểm thử đạt. Hai lab không là trang của bản build production. |
| Hợp đồng AI, Speaking, lịch sử W/S và luồng chấm giáo viên | Local, PostgreSQL cô lập bằng PGlite | 67 kiểm thử đạt. |
| AI-S-02 và AI-S-03, bản ghi đã lưu qua nhà cung cấp thật | Groq, Gemini và mẫu tổng hợp trên dữ liệu cô lập | Groq trả 16 từ cho mẫu WAV 8,74 giây. Gemini trả ba nhận xét kèm dẫn chứng cho mẫu ngắn và điểm từ vựng/ngữ pháp `7, 7` cho mẫu dài. |
| Web Speech nguyên bản trên Edge | Edge desktop, micro giả lập phát mẫu tổng hợp | Micro và `start(audioTrack)` báo `no-speech` khi chạy có cửa sổ. Gói `en-US` trên thiết bị trả `unavailable`. Bản ghi vẫn phát được. |
| Luồng dự phòng trong lab transcript | Edge 158, Web Speech mô phỏng và Groq thật | Khi Web Speech có kết quả cuối hoặc dùng chế độ chỉ trên thiết bị, lab không tự gửi sang Groq. Khi Web Speech lỗi và đã chọn tự dự phòng, yêu cầu dùng đúng Blob của trình nghe lại. Nút dự phòng trên WAV mẫu trả đủ 16/16 từ sau khi chuẩn hóa chữ hoa và dấu câu. |
| Xem trước Speaking/Writing và AI-S-04 | Edge, bốn kích thước cửa sổ cho bản xem trước, API mô phỏng | Giao diện xem trước và bàn phím đạt. AI-S-04 hiển thị đúng nguồn, Part, thiếu bằng chứng và giữ phần đang xem sau F5. |
| AI-S-05, nhận xét audio từng câu | Edge 158, WebM/Opus và MP4/AAC do trình duyệt thu, Groq và Gemini thật | Cả hai clip có dẫn chứng phát âm và độ trôi chảy, nghe đúng đoạn. Clip im lặng trả thiếu bằng chứng và không gọi Gemini. |
| AI-S-06, rubric bốn tiêu chí và band | Edge 158, ba bản ghi WAV mẫu, Groq và Gemini thật cho ca đủ dữ liệu | Ca đủ ba Part trả `7, 7, 7, 7` và band tham khảo `7,0`. Ca mô phỏng thiếu Part, im lặng hoặc thiếu dẫn chứng của một tiêu chí đều giữ band toàn bài trống. Chấm riêng Part 2 chỉ có band Part. |

#### Phần còn mở

| Mã | Việc còn lại |
|---|---|
| AI-WS-02 | API và PostgreSQL để lưu yêu cầu, trạng thái và kết quả AI, chống tạo job trùng. |
| AI-WS-03 | Worker, giới hạn thử lại, phục hồi sau khởi động lại và dọn dữ liệu hết hạn. |
| AI-WS-04 | Khóa Gemini chính/dự phòng, phân biệt lỗi khóa và quota dự án, giới hạn ngân sách. |
| AI-WS-05 | Nối UI thật với kết quả lưu và trạng thái job. Cần xác nhận trước khi sửa các màn cũ. |
| AI-WS-06 | Quyết định phạm vi pilot, cờ bật, điều kiện dữ liệu và hạn mức. |
| AI-S-07 | Đối chiếu Speaking với giáo viên, đo sai số và thử thêm giọng Việt, tiếng nền, chất lượng micro. |
| AI-W-01 | Chuẩn bị bài đã lưu, đề đúng phiên bản và ảnh Academic Task 1. |
| AI-W-02 | Chấm từng Task theo rubric Academic/General, kiểm dẫn chứng. |
| AI-W-03 | Tính band Writing với trọng số Task 2, xử lý thiếu Task. |
| AI-W-04 | Hiển thị kết quả Writing thật theo Task và tình trạng bài. |
| AI-W-05 | Hiệu chuẩn Writing với giáo viên trên bộ kiểm riêng. |

AI-S-01 còn nghiệm thu Safari và tính ổn định với micro thực. AI-S-02 đến AI-S-06 có luồng thử nhưng còn đối chiếu transcript với bản chép tay, tích hợp pipeline lưu và hiệu chuẩn. Đối chiếu Azure Pronunciation Assessment còn mở nếu có tài khoản và cấu hình phù hợp.

#### Bước tiếp theo

1. Dùng bộ mẫu được phép xử lý để đo chép lời và đối chiếu chấm. Các mốc dùng chung và Writing theo [backlog](../intent/backlog-cham-diem-speaking-writing-ai.md).

#### Tài liệu và cách tái hiện

- Mở `speaking-transcript-lab.html` trên loopback khi chạy frontend dev. Muốn dùng Groq cần backend đã build và cấu hình khóa Groq. Ghi câu mẫu hoặc chọn tệp WAV mẫu, sau đó dùng **Phiên âm dự phòng bằng Groq** hoặc bật tùy chọn tự dự phòng trước khi ghi.
- [Hợp đồng API](../API.md) · [Kiểm thử rubric](#2026-12-06-ai-s-06-rubric-speaking).

</details>

### 2026-12-06-danh-sach-khoa-gemini

<details>
<summary>Tiến độ cấu hình danh sách khóa Gemini ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

Cập nhật AI-WS-04 ở backend cho các lượt mẫu Speaking và Writing. Đã build và kiểm thử local bằng phản hồi Gemini mô phỏng. Pilot còn giới hạn cho kiểm thử nội bộ.

#### Công việc đã thực hiện

- Đọc một hoặc nhiều khóa từ `GEMINI_API_KEY`, theo thứ tự và ngăn bằng dấu phẩy. Bỏ giá trị trống, khoảng trắng quanh khóa và khóa trùng. Tiếp tục hỗ trợ tham chiếu project kiểu cũ khi đang dùng cấu hình đó với giá trị một khóa.
- Dùng chung thời gian chờ theo model cho danh sách chưa có thông tin project. Duy trì thời gian chờ đã lưu khi đổi kiểu cấu hình. Khóa bị Gemini từ chối chuyển sang khóa kế tiếp. Lỗi mạng, timeout, 408 và 5xx đi qua retry có giới hạn của worker.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Typecheck và build backend | Local | Đạt. |
| Danh sách khóa trong biến môi trường | PGlite và HTTP mô phỏng | Qua hai khóa lỗi 401 và 400 có mã lỗi khóa để dùng khóa hợp lệ. Bỏ khóa trùng, không thử lại khóa đã bị từ chối trong tiến trình. |
| Hạn mức và lỗi khác | PGlite và HTTP mô phỏng | 429 không chuyển sang khóa khác. Giữ thời gian chờ đã lưu giữa hai kiểu cấu hình. Kiểm lỗi request, 408, 503, timeout và lỗi kết nối. |
| Hồi quy backend | Local | 180 đạt, 5 skip, không lỗi. Ba file cần PostgreSQL riêng nằm ngoài lệnh local. |

#### Phần còn mở

- Chưa gọi Gemini thật bằng danh sách mới. Cần xác nhận khóa và quota Free Tier trước lượt kiểm trên Edge.

#### Bước tiếp theo

1. Khi có xác nhận Free Tier, dùng bài mẫu trên môi trường nội bộ để kiểm Gemini qua worker và đọc lại kết quả sau F5.

#### Tài liệu và cách tái hiện

- Xem [biến môi trường](../../backend/.env.example) và [quy tắc khóa và ngân sách](../API.md#khóa-và-model-gemini).
- Build backend, đặt `SAMPLE_TEST_PGLITE_MODULE` trỏ tới mô-đun PGlite cục bộ rồi chạy `node --test tests/gemini-feedback-pilot.integration.mjs` từ thư mục backend.

</details>

### 2026-12-06-edge-gemini-groq-that

<details>
<summary>Tiến độ kiểm thử Gemini và Groq thật trên Edge ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

Chạy luồng chấm Speaking và Writing trong Microsoft Edge 158.0.4370.45 bằng khóa đã được xác nhận còn quota Free. Dùng một câu Speaking tổng hợp từ bản ghi đã lưu và một Task 1 General Training ngắn. Tài khoản, bài nộp và job dùng PGlite riêng của lượt kiểm. Pilot chỉ bật trong tiến trình kiểm thử local.

#### Công việc đã thực hiện

- Dùng màn hình kết quả IELTSpace để gửi từng bài vào hàng đợi. Worker Speaking dùng Groq phiên âm đúng bản ghi lưu và gửi transcript tới Gemini. Worker Writing gửi văn bản của Task đã lưu tới Gemini.
- Tải lại màn hình kết quả của từng kỹ năng, kiểm tra API đọc lại job đã lưu, kết quả trong cơ sở dữ liệu và nội dung hiển thị.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Speaking từ bản ghi đã lưu | Edge, Groq Whisper và Gemini thật | Groq HTTP 200, audio tổng hợp 4 giây, khớp đủ 7 từ sau chuẩn hóa. Hai request Gemini trả HTTP 200. Kết quả đã lưu, sau F5 tải lại đúng job và thấy khối tóm tắt. Bước dò từng dòng nhận xét bằng bộ chọn văn bản chính xác bị timeout. |
| Writing General Task 1 | Edge, Gemini thật | Cả hai request HTTP 200. `gemini-3.5-flash-lite` trả nhận xét theo bốn tiêu chí với 12 trích dẫn. Trạng thái `INSUFFICIENT_EVIDENCE`, band toàn bài trống. Sau F5 vẫn đúng job và hiển thị các nhận xét đã lưu. Gemini báo 897 token. |
| Chống gửi lại và giới hạn lượt gọi | Edge, API và worker local | Hai bài tạo hai job, mỗi bài một POST. F5 đọc lại qua GET, không phát sinh POST. Tổng đợt kiểm dùng đúng một request Groq và bốn request Gemini, gồm hai lần đếm token và hai lần tạo nhận xét. |
| Build backend | Local | Đạt. |

#### Phần còn mở

- Lượt Speaking đã xác nhận phần tóm tắt hiển thị lại sau F5. Bước tự động đối chiếu từng nhận xét trên giao diện Speaking chưa đạt vì bộ chọn văn bản. Không chạy lại Groq hoặc Gemini Speaking sau bước này.
- Hai bài ngắn chỉ kiểm đường đi của dữ liệu, chưa đo độ chính xác của band IELTS hoặc đối chiếu với phiếu chấm giáo viên.

#### Bước tiếp theo

1. Dùng bộ mẫu đủ phạm vi và phiếu chấm độc lập khi có dữ liệu để nghiệm thu độ chính xác trước khi mở cho học viên.

#### Tài liệu và cách tái hiện

- Mở trang kết quả của chủ lượt mẫu trên loopback, bấm **Gửi chấm AI** và tải lại sau khi worker hoàn tất. Đối chiếu mã job, phản hồi GET và số lần POST trong phiên kiểm.
- Xem [điều kiện thử nội bộ](../intent/dieu-kien-mo-thu-cham-ai.md) và [hợp đồng API](../API.md#lưu-yêu-cầu-và-kết-quả-chấm-ai-ws-thử-nội-bộ).

</details>

### 2026-12-06-giao-dien-cham-speaking-writing-ai

<details>
<summary>Tiến độ giao diện chấm Speaking và Writing bằng AI ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

Đợt giao diện cho Người học theo kế hoạch chấm AI sau MVP. Cung cấp bản xem trước kết quả mẫu Writing và Speaking từ ba màn hình của lượt làm đã lưu. Dữ liệu minh họa nằm trong frontend. Tích hợp chấm AI và triển khai lên môi trường chung thuộc đợt sau.

#### Công việc đã thực hiện

- Rà luồng **Hoàn thành**, **Lịch sử Writing & Speaking** và **Kết quả**. Thêm nút xem trước ở màn Hoàn thành, mục trong menu ba chấm ở Lịch sử và thẻ Chấm bằng AI ở Kết quả. Các điểm vào dùng cùng một hộp thoại và nằm trên lượt có nội dung còn lưu.
- Dùng React TSX, Tailwind và bộ `Button`, `Dialog`, `Chip`, `Icon`, `SegmentedTabs`, `MenuButton` hiện có. Dùng lại token màu sáng/tối. Trên màn hình thấp, cuộn phần nhận xét bên trong và giữ nút đóng trong tầm nhìn.
- Writing minh họa Task 1 và Task 2, bốn tiêu chí từng Task và band gộp có trọng số. Speaking minh họa hai mức bằng chứng, từ bản chép lời và từ bản ghi âm. Bản chép lời để trống band tổng và các tiêu chí cần nghe. Mỗi mẫu có gợi ý cải thiện.
- Màn Kết quả dùng lưới hai cột trên màn hẹp và bốn cột trên desktop. Nhãn điểm giáo viên chỉ rõ nguồn, tách khỏi bản xem trước AI.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| `npm run build` ở `frontend` | Local | TypeScript và Vite build đạt. |
| `node --import ./backend/node_modules/tsx/dist/loader.mjs --test frontend/tests/ws-history.test.mjs` | Local | 8/8 kiểm thử đạt, gồm ánh xạ lịch sử W/S, bàn phím menu và các thao tác xuất bài. |
| Mở bản xem trước từ ba điểm vào, chọn mẫu, đóng và quay lại phần tử mở | Edge headless, frontend build, API mô phỏng | Thử 375 × 812 tối, 768 × 900 sáng, 1366 × 768 sáng và 812 × 375 sáng. Màn Hoàn thành được kiểm ở 1366 × 768 theo điều kiện desktop hiện có. Kiểm cả menu bài hết hạn, hộp xác nhận chấm giáo viên và trường hợp bản chép lời thiếu bằng chứng âm thanh. Bản xem trước không gửi yêu cầu ghi API. |

#### Phần còn mở

- Kết nối hàng đợi, API kết quả, nhà cung cấp AI và các trạng thái phát sinh từ API thuộc đợt tích hợp. Chưa có band AI trên lượt làm của tài khoản thật.

#### Bước tiếp theo

1. Khi triển khai API, dùng dữ liệu trả về từ backend để thay phần minh họa bằng trạng thái xử lý và kết quả thật. Nghiệm thu quyền sở hữu, hạn lưu và việc sử dụng lượt chấm giáo viên theo kế hoạch.

#### Tài liệu và cách tái hiện

- [Kế hoạch chấm Speaking và Writing bằng AI](../intent/ke-hoach-cham-diem-speaking-writing-ai.md).
- Đăng nhập Người học, mở bài Writing/Speaking đã lưu còn hạn hoặc Lịch sử Writing & Speaking, rồi chọn **Xem trước chấm AI**. Trên trang Kết quả, nút nằm trong thẻ **Chấm bằng AI**.

</details>

### 2026-12-06-kiem-thu-edge-cham-ai-sw

<details>
<summary>Tiến độ kiểm thử chấm AI trên Edge ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

Chạy lại Speaking và Writing bằng lượt nộp mẫu trên Edge 158.0.4370.45, từ gửi chấm đến đọc kết quả đã lưu sau F5. Các bài mẫu và job nằm trong cơ sở dữ liệu PGlite riêng của bài kiểm thử. Giao diện ứng dụng hiện có và cấu hình triển khai được giữ nguyên. Đợt thử chưa mở cho học viên.

#### Công việc đã thực hiện

- Chạy API, hàng đợi và worker với bộ xử lý Speaking và Writing. Phản hồi Gemini và Groq trong luồng chấm được mô phỏng để chạy lại cùng dữ liệu và kiểm cả tình huống lỗi.
- Chạy bộ kiểm tra riêng cho phiên âm dự phòng, nhận xét theo Part, mốc nghe dẫn chứng và rubric Speaking.
- Build frontend và kiểm tra giao diện xem trước từ bản build bằng dữ liệu mẫu.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Speaking từ transcript | Edge, API và worker local | Job gặp 429 được đưa về hàng đợi và chạy lại. Kết quả có trích dẫn theo Part. F5 tải lại cùng mã job và không gửi yêu cầu chấm mới. |
| Speaking từ bản ghi đã lưu | Edge, audio mẫu, API và worker local | Đọc đúng nội dung bản ghi mẫu. Đủ ba Part và đủ dẫn chứng cho bốn tiêu chí cho band mẫu 6,5. Thiếu Part hoặc thiếu dẫn chứng thì không có band toàn bài. Mốc nghe lại vẫn có sau F5. Đã thử phát WebM/Opus và MP4/AAC. |
| Writing Academic và General | Edge, API và worker local | Academic có ảnh Task 1, đề và bài làm theo từng Task. Band AI mẫu 6,5 hiển thị riêng với band giáo viên mẫu 7,5. General chỉ có Task 1 thì chỉ hiện kết quả Task 1. F5 giữ Task đã chọn và không tạo job mới. |
| Web Speech và phiên âm dự phòng | Edge, audio WAV mẫu đưa vào micro ảo | Edge báo gói `en-US` trên thiết bị là `unavailable`. Nhận dạng gốc trả `audio-capture` với nguồn âm thanh mẫu dù bản ghi vẫn phát được. Trong bài mô phỏng, transcript cuối từ Web Speech được giữ nguyên, lỗi chuyển đúng Blob đã thu sang dự phòng và chế độ chỉ trên thiết bị chặn bước tự gửi. Yêu cầu dự phòng bị chặn khi pilot tắt hoặc chưa xác nhận hạn mức Groq miễn phí. |
| Quyền, ngân sách và đọc lại kết quả | Edge, API local | Từ chối xem bài mẫu của tài khoản khác và lượt ngoài danh sách. Hiển thị trường hợp hết ngân sách, lỗi mạng và hết hạn. Tab ẩn dừng hỏi trạng thái, chuyển lại tab tiếp tục đọc được. |
| Bản build và giao diện hiện có | Edge, bản build production và dữ liệu mẫu | Giao diện xem trước của Speaking và Writing đạt bốn kích thước màn hình, kể cả thao tác bàn phím, và không gửi yêu cầu ghi API khi xem trước. Thư mục `frontend/dist` chỉ có một tệp HTML là `index.html`. |
| Build và kiểm thử hồi quy | Local | Hai build đạt. Frontend 203 đạt, không lỗi. Backend 178 đạt, 5 skip, không lỗi. Ba file kiểm thử cần PostgreSQL chạy riêng không nằm trong lệnh local. |

#### Phần còn mở

- Đợt này xác nhận đường đi qua UI, API, worker và cơ sở dữ liệu. Cấu hình local chưa xác nhận hạn mức miễn phí cho Gemini và Groq, nên dùng phản hồi mô phỏng. Kết quả chưa đo chất lượng nhận dạng và chấm điểm với nhà cung cấp thật hoặc với bài có phiếu chấm độc lập.
- Kết quả Web Speech của Edge được quan sát với micro ảo nạp audio mẫu. Lượt này chưa thử micro vật lý.

#### Bước tiếp theo

1. Đối chiếu kết quả chấm trên bộ bài mẫu có phiếu chấm độc lập khi có dữ liệu. Dùng một lượt provider thật trong ngân sách thử để đo chất lượng transcript và phản hồi.

#### Tài liệu và cách tái hiện

- Từ thư mục dự án, chạy `node .tmp/qa-ai-edge-full-rerun.mjs` sau khi build backend và cài các phụ thuộc local. Script dựng API, Vite và PGlite riêng, mở Microsoft Edge qua Playwright và tự đóng phiên kiểm thử.
- Hai tệp `speaking-transcript-lab.html` và `speaking-audio-lab.html` là điểm vào Vite cho bộ thử phiên âm và bộ thử nhận xét từ audio. `ai-feedback-lab.html` là điểm vào cho luồng job đã lưu của cả hai kỹ năng. Các trang này chỉ chạy trên máy local ở chế độ phát triển.

</details>

### 2026-12-06-kiem-thu-lai-ai-ws-06

<details>
<summary>Tiến độ kiểm thử lại chấm AI ngày 06/12/2026</summary>

#### Phạm vi và trạng thái

Đã chạy lại các chức năng có mã từ AI-WS-01 đến AI-WS-06 và AI-S-01 đến AI-S-07. Speaking được kiểm trên mẫu tổng hợp và các phản hồi giả lập. Writing được kiểm với hàng đợi, hợp đồng và kết quả mẫu. Không thay đổi các trang cũ và chưa bật cho học viên.

#### Công việc đã thực hiện

- Chạy build, bộ kiểm thử local và bộ tích hợp PostgreSQL cô lập. Chạy lại Edge cho trang transcript, nhận xét theo Part, audio từng câu, rubric bốn tiêu chí, job đã lưu và giao diện xem trước cũ.
- Kiểm lại dữ liệu cùng chủ bài, cờ tắt, xác nhận Free Tier, hạn mức tài khoản, khóa dự phòng Gemini, thời gian chờ 429, ngân sách, lease, retry, hết hạn và tải lại trang.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Backend và frontend | Local, PGlite cho tích hợp | Typecheck và build đạt. Backend 160 đạt, 5 skip, 0 lỗi. Ba file phụ thuộc máy chủ PostgreSQL ngoài PGlite nằm ngoài lệnh local. Frontend 203 đạt, 0 lỗi. |
| AI-S-01/02 | Edge, âm thanh mẫu và phản hồi Web Speech/Groq giả lập | FINAL giữ bản chép lời trình duyệt. Ca Web Speech lỗi dùng đúng Blob của trình phát. Chế độ chỉ trên thiết bị chặn tự gửi Groq. |
| Web Speech nguyên bản | Edge với micro ảo phát WAV | Gói `en-US` trên máy `unavailable`. Trình duyệt thu được audio nhưng Web Speech trả `audio-capture`. |
| AI-S-03/04 | Edge, nhận xét theo Part | Đạt với Part ngắn, Part đủ từ, Part rỗng, nguồn transcript, F5, hết hạn và giới hạn mẫu. |
| AI-S-05/06 | Edge, MediaRecorder và rubric trên bản ghi mẫu | Đạt WebM/Opus và MP4/AAC, mốc nghe revision mới, clip im lặng, band toàn bài giả lập 6,5, band riêng Part, thiếu Part và thiếu dẫn chứng. |
| AI-WS-05/06 | Edge, API thật, PGlite, bộ chấm giả lập | Job Speaking và Writing mẫu đọc lại đúng sau F5. Đạt bàn phím, sáng/tối, tab ẩn và ID ngoài phạm vi. Lab chặn gửi Groq khi pilot tắt hoặc gói miễn phí chưa được xác nhận. |
| AI-WS-01 và xem trước | Edge trên bản build, API mô phỏng | Writing/Speaking mở và đóng bằng bàn phím, không gửi yêu cầu ghi. Bản build không đóng gói các trang lab. |
| AI-S-07 | Mẫu tổng hợp và máy tính số liệu | Thu, đọc lại audio có tiếng nền. Hai test tính số liệu đối chiếu đạt. Chưa có phiếu giáo viên cho cùng bài và Edge chưa mở được micro thật. |

#### Phần còn mở

- Đợt này không gọi Groq hoặc Gemini thật. Độ chính xác của Web Speech nguyên bản phụ thuộc thiết bị/gói ngôn ngữ, và ca Edge hiện tại chưa có transcript.
- Chấm AI Writing và hiệu chuẩn với giáo viên chưa có kết quả để nghiệm thu. Speaking với giọng Việt, micro thật và nhiễu vẫn thiếu cặp điểm đối chứng.

#### Bước tiếp theo

1. Giữ phạm vi nội bộ cho đến khi có bộ đối chứng và nghiệm thu chất lượng trước khi xét mở cho người học.

#### Tài liệu và cách tái hiện

- [Điều kiện mở thử](../intent/dieu-kien-mo-thu-cham-ai.md) · [AI-WS-06](#2026-12-06-ai-ws-06-mo-thu-noi-bo) · [AI-S-07](#2026-12-06-ai-s-07-hieu-chuan-speaking).
- Các script Edge nằm trong `.tmp` với tên `qa-ai-*.mjs`. Dùng `AI_FEEDBACK_PILOT_ENABLED=true` chỉ trong tiến trình kiểm thử dùng fixture, trong khi kiểm tra chặn mạng chạy mặc định tắt.

</details>

### Đối chiếu rubric IELTS và bài mẫu công khai

> Căn cứ nghiên cứu được ghi ngày 06/12/2026. Đề xuất về prompt, ngưỡng chất lượng và điều kiện xử lý dữ liệu phản ánh đợt rà soát đó.

#### IELTS công bố điểm ở phạm vi nào?

| Nguồn | Bằng chứng và cách dùng |
|---|---|
| Writing Academic và General Training | Bộ PDF công bố đề, bài làm, **band của từng câu trả lời** và nhận xét giám khảo. Ví dụ, hai bài Academic Task 2 cùng đề ở bản thi máy có band 5.5 và 7.5. General Training Task 1A Script A có band 5.5, với nhận xét về mức độ triển khai từng ý trong thư. Dùng band để so ở cấp Task và nhận xét để đối chiếu định tính từng tiêu chí. Các bài được xem chỉ có một band mỗi câu trả lời. Muốn so điểm từng tiêu chí hoặc band Writing cần nhãn tương ứng, trong đó band Writing cần đủ hai Task của cùng lượt. [Academic bản thi máy](https://ielts.org/cdn/computer-delivered-sample-tests-academic-writing/ielts-academic-writing-example-responses-to-parts-1-and-2-with-band-scores-and-examiner-comments.pdf#page=4) · [Academic, mục nhận xét](https://ielts.org/cdn/Sample-tests/ielts-academic-writing-sample-tasks-2023.pdf#page=8) · [General Training, tr. 7–8](https://cdn.ielts.org/Sample-tests/ielts-general-training-writing-sample-tasks-2023.pdf#page=7). |
| Speaking | IELTS có video, transcript, nhận xét và band của người nói. Ví dụ, mục Monika band 8 hiển thị Part 3, nhận xét có chỗ nói về cả bài thi. Dùng đoạn trích để đối chiếu dấu hiệu nghe được hoặc ngôn ngữ quan sát được. Điểm tiêu chí và band toàn kỹ năng cần nhãn đúng phạm vi mà nguồn xác nhận. Chuỗi video mô phỏng của IDP Việt Nam dùng để hiểu cấu trúc và IDP xác nhận không chấm band cho người nói trong chuỗi. Báo cáo nghiên cứu VEO có điểm từng tiêu chí từ bốn giám khảo cho hai ca nghiên cứu, thích hợp để học cách đối chiếu và quan sát chênh lệch giữa người chấm. [Mẫu và nhận xét của IELTS](https://ielts.org/organisations/ielts-for-organisations/understanding-ielts-scoring/resources-for-setting-your-ielts-scores) · [Chuỗi mô phỏng IDP](https://ielts.idp.com/vietnam/page/ielts-speaking-test-video-series) · [Báo cáo IELTS VEO, tr. 19–20](https://ielts.org/cdn/Research/veo-ielts-project-report-seedhouse-et-al-2021.pdf#page=19). |

IELTS chấm bốn tiêu chí ngang trọng số ở mỗi Task Writing. Task 2 có trọng số gấp đôi Task 1. IELTS Speaking có bốn tiêu chí ngang trọng số, dựa trên biểu hiện xuyên suốt ba Part. Band luyện một Part là ước lượng theo phạm vi của IELTSpace. Quy tắc `.25` và `.75` trên trang IELTS được công bố cho **Overall** của bốn kỹ năng. Backend IELTSpace áp dụng quy tắc làm tròn đã cấu hình cho band tham khảo. [IELTS Scoring in Detail](https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail) · [IELTS Academic Writing](https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-writing) · [IELTS Speaking](https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-speaking) · [British Council](https://takeielts.britishcouncil.org/results/how-is-ielts-assessed) · [Hàm tính điểm IELTSpace](../../backend/src/modules/grading/review-rubric.ts).

Chỉ lưu liên kết, vị trí và loại nhãn của tài liệu công khai để nhóm tham chiếu. IELTS.org cấp quyền sử dụng cá nhân, phi thương mại có điều kiện. Việc tái sử dụng ngoài phạm vi đó, chỉnh sửa hoặc đăng lại cần kiểm tra quyền và xin phép theo nguồn. Dùng bài và audio tự tạo có quyền xử lý để chạy benchmark. [Điều khoản bản quyền IELTS](https://ielts.org/legal/ielts-copyright-and-trade-mark-statement).

#### Cải tiến prompt

- **Writing:** thay mô tả band chung trong `writing-task-v1` bằng diễn giải theo từng tiêu chí và mốc band liền kề. Yêu cầu giải thích dấu hiệu nào được duy trì trong bài và dấu hiệu nào giới hạn điểm. Task 1 Academic đối chiếu toàn cảnh, đặc điểm chính, so sánh và số liệu với hình gốc. Task 1 General đối chiếu mục đích thư, từng ý đề và giọng điệu. Task 2 đối chiếu từng vế hỏi, lập trường và mức hỗ trợ luận điểm. Phân biệt tiến triển ý với số từ nối, và độ chính xác/phù hợp với độ hiếm của từ. Đối chiếu trường hợp ≤20 từ, lạc đề và band 0 với các hàng riêng trong descriptor. Với chính sách pilot hiện trả `null` cho Task Achievement hoặc Task Response khi lạc đề, ghi rõ đây là quy ước sản phẩm và chốt trước khi thay. [IELTS Writing Band Descriptors](https://ielts.org/cdn/ielts-downloadable-assets/ielts-guidance-and-support/ielts-guides/ielts-writing-band-descriptors.pdf) · [Prompt và xử lý hiện tại](../../backend/src/modules/grading/writing-feedback-processor.ts).
- **Speaking:** dùng mô tả riêng cho từng mức thay cho các khoảng gộp 8–9. Với phát âm, mô tả mức 5 và 7 theo các mức liền kề, ưu tiên độ dễ hiểu và mức duy trì nhịp, trọng âm, ngữ điệu. Khi xét độ trôi chảy, phân biệt ngập ngừng để tìm từ với khoảng dừng tự nhiên để nghĩ nội dung. Bám từng câu và cửa sổ âm thanh, bỏ khoảng trống giữa clip. Transcript chỉ cho phép cân nhắc điểm từ vựng và ngữ pháp khi đủ tin cậy, kèm nhận xét mạch ý. Đánh giá âm thanh đủ ba Part bằng một điểm mỗi tiêu chí, tổng hợp bằng chứng xuyên suốt. [IELTS Speaking Band Descriptors](https://ielts.org/cdn/ielts-downloadable-assets/ielts-guidance-and-support/ielts-guides/ielts-speaking-band-descriptors.pdf) · [Prompt transcript](../../backend/src/integrations/ai/speaking-feedback.ts) · [Prompt audio](../../backend/src/integrations/ai/speaking-rubric.ts).
- **Cả hai kỹ năng:** mỗi điểm cần dẫn chứng xác minh được trong nguyên văn hoặc đúng cửa sổ âm thanh. Tiêu chí thiếu căn cứ trả `null` kèm lý do. Tách giải thích mức điểm khỏi gợi ý sửa. Backend kiểm phạm vi, tính band và ghi phiên bản model, prompt, rubric để chạy lại khi thay đổi.

#### Cổng chất lượng trước khi mở band

1. Hai giáo viên chấm mù độc lập theo từng tiêu chí và thống nhất nhãn qua đối chiếu. Ghi mức đồng thuận ban đầu. Tách bộ chỉnh prompt và bộ nghiệm thu theo người nói hoặc người viết và đề. Có ít nhất 30 bài độc lập đủ căn cứ mỗi kỹ năng để quyết định pilot, với cả Academic/General và Task 1/2 cho Writing, đủ ba Part và nhiều giọng, mic, chất lượng chép lời cho Speaking. Giữ riêng ca thiếu ảnh, thiếu Task/Part, im lặng, tiếng nền, transcript sai, bài trắng và lạc đề.
2. Trên bộ nghiệm thu, dùng ngưỡng đề xuất của backlog cho Writing và Speaking audio. Sai số tuyệt đối trung bình ≤0.5 band, ít nhất 80% kết quả có band lệch ≤0.5, đồng thời công bố tỷ lệ sinh band trên các bài đủ điều kiện. Đề xuất tỷ lệ sinh band ≥90% cho các bài đủ căn cứ, để việc bỏ trống nhiều bài khó không làm đẹp số sai số. Báo riêng cỡ mẫu, sai số từng tiêu chí, chiều lệch và các ca lệch hơn 1 band theo nhóm. Với Speaking transcript, kiểm tỷ lệ bản chép đủ dùng và so điểm từ vựng/ngữ pháp với bản chép tay và giáo viên. [Backlog nghiệm thu AI](../intent/backlog-cham-diem-speaking-writing-ai.md).
3. Với ca bắt buộc bỏ điểm, yêu cầu 100% trả đúng `null` và đúng phạm vi. Mọi dẫn chứng xuất ra phải có câu hoặc mốc hợp lệ. Giáo viên kiểm thêm dẫn chứng có thực sự hỗ trợ nhận xét. Ghi độ trễ, chi phí và kết quả chạy lặp trên một nhóm mẫu cố định. Khi đạt, mở theo từng kỹ năng hoặc chế độ với nhãn **Band AI tham khảo**.

#### Dữ liệu người học và giới hạn độ tuổi

| Nhà cung cấp | Điều khoản đã đối chiếu |
|---|---|
| Gemini API / AI Studio | Điều khoản hiệu lực 23/03/2026 yêu cầu người sử dụng API từ 18 tuổi, đồng thời cấm tích hợp vào ứng dụng hướng tới hoặc có khả năng được người dưới 18 truy cập. Điều khoản tuổi áp dụng cả trả phí. Ở chế độ miễn phí, Google có thể dùng nội dung và kết quả để cải tiến sản phẩm, có thể có người xem, và yêu cầu không gửi thông tin cá nhân, bảo mật hoặc nhạy cảm. Ở chế độ trả phí, Google không dùng prompt và phản hồi để cải tiến sản phẩm, xử lý theo DPA và có thể ghi log trong thời gian giới hạn cho an toàn và nghĩa vụ pháp lý. [Điều khoản Gemini API](https://aistudio.google.com/docs/terms). |
| GroqCloud | §2 yêu cầu đủ 18 tuổi để truy cập hoặc sử dụng Cloud Services. Hợp đồng định nghĩa End Users là người được phép truy cập hoặc sử dụng qua ứng dụng khách hàng. Trước khi xử lý audio người dưới 18, cần Groq xác nhận bằng văn bản cho cách tích hợp cụ thể hoặc dùng STT nội bộ. Groq xử lý dữ liệu cá nhân theo DPA. Endpoint STT đủ điều kiện Zero Data Retention. Khi chưa bật ZDR, inference mặc định không lưu theo thường lệ nhưng có thể lưu log đầu vào/đầu ra tới 30 ngày để điều tra sự cố hoặc lạm dụng, lâu hơn nếu pháp luật yêu cầu. [Groq Services Agreement](https://console.groq.com/docs/legal/services-agreement) · [Groq DPA](https://console.groq.com/docs/legal/customer-data-processing-addendum) · [GroqCloud Data Controls](https://console.groq.com/docs/your-data). |

Đợt nội bộ chỉ dùng dữ liệu tự tạo, phi cá nhân. Chỉ xét gửi bài viết, bản ghi hoặc transcript người học sau khi xác minh độ tuổi và tính phù hợp của ứng dụng, quyền xử lý dữ liệu cùng các điều kiện lưu giữ. Việc cấp quyền thí điểm phải được kiểm tra trên máy chủ trước khi gọi provider. Với người học dưới 18 hoặc tuổi chưa xác minh, giữ xử lý nội bộ cho tới khi có phương án phù hợp với điều khoản.
