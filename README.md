# TabTab – Tự học Blender từ số 0

Ứng dụng web song ngữ Việt/Anh giúp người mới tự học Blender 5.3, chuyển thể từ Blender Manual.
Bản MVP gồm lộ trình 13 module (M0–M12), 37 bài cho M0–M3 (3 bài đã viết đầy đủ), onboarding cá nhân hóa,
tiến độ lưu trên trình duyệt, tìm kiếm Ctrl/Cmd+K, Bản đồ Mode & Editor và trang Gỡ rối.

## Chạy thử

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # xuất web tĩnh vào out/
npx serve out      # xem bản build
```

Cần Node 20.9 trở lên.

## Cấu trúc

| Thư mục | Nội dung |
| --- | --- |
| `app/[lang]/` | Các trang: trang chính, `path`, `lessons/[id]`, `modes`, `help` (lang = `vi` hoặc `en`) |
| `components/` | Header, tìm kiếm, onboarding, dashboard, thẻ bài học; `mdx/` là các thành phần dùng trong bài |
| `content/lessons.json` | 37 bài M0–M3: tiêu đề VI/EN, thời lượng, các trang manual nguồn |
| `content/lessons/{id}.{vi,en}.mdx` | Nội dung bài viết đầy đủ |
| `content/modules.json`, `tracks.json` | 13 module và 6 lộ trình |
| `content/modes.json`, `troubleshooting.json` | Bản đồ Mode & Editor, lỗi thường gặp |
| `lib/` | Kiểu dữ liệu, từ điển giao diện (`i18n.ts`), store tiến độ (Zustand), logic gợi ý bài |
| `public/images/manual/` | Hình lấy từ Blender Manual |

## Khung Hub (dùng chung với các app học phần mềm khác)

Thanh bên trái có 6 mục cố định: **Tổng quan · Lộ trình · Kiến thức · Danh mục · Phím tắt · Tài liệu gốc**,
cộng nhóm **Hỗ trợ** (Mới trong 5.3, Thuật ngữ, Gỡ rối). Cấu hình ở `lib/hub.ts`; mục chưa làm hiện nhãn “Sắp có”.
Nút **Thu gọn** ở cuối thanh bên chỉ giữ icon (lưu trong trình duyệt).

Tra cứu chia 9 nhóm theo các chương của Blender Manual (`content/reference-groups.json`).
Mục lục manual (`public/data/manual-pages.json`, 2.419 trang, giữ thứ tự gốc) sinh từ bản HTML offline:

```bash
python3 -I scripts/build-manual-index.py <thư mục blender_manual_v530_en.html> public/data/manual-pages.json
```

Khóa nối học ↔ tra cứu là đường dẫn trang manual: `sources` của mỗi bài trong `content/lessons.json`
và `manualRefs` của mỗi chủ đề.

**Kiến thức** (`/topics/`): mỗi nhóm tra cứu có một tệp `content/topics/<nhóm>.json`, mỗi chủ đề song ngữ gồm
`intro`, `concepts`, `workflow`, `keys`, `pitfalls`, `lessons`, `manualRefs`, `related` (kiểu `Topic` trong `lib/types.ts`).
Bài học hiện “Kiến thức liên quan”; chủ đề hiện “Học qua bài”; mục lục manual gắn nhãn chủ đề lên trang được tóm tắt.
Bản đồ Mode & Editor nằm trong chủ đề `che-do-editor` (`/modes/` tự chuyển tới đó).

**Danh mục** (`/catalog/`): 985 mục thuộc 7 loại (Modifier, Công cụ Mesh, Constraint, Node shader,
Modifier Grease Pencil, Geometry Nodes, Node compositor; cấu hình ở `content/catalog-types.json`).
Mỗi loại là một tệp `content/catalog/<loại>.json` trích từ manual: tên, nhóm con, chế độ, menu, phím tắt,
đoạn mô tả đầu (nguyên văn tiếng Anh) và tên tùy chọn. Giải thích tiếng Việt một dòng nằm ở
`content/catalog/vi/<loại>.json` (khóa = id mục). Sau khi sửa, chạy lại chỉ mục Ctrl K:

```bash
python3 -I scripts/build-catalog.py <thư mục blender_manual_v530_en.html> public/data/manual-pages.json content/catalog
python3 -I scripts/build-catalog-index.py   # -> public/data/catalog-index.json
```

**Giải thích và Đào sâu**: mỗi mục trong Danh mục có một trong ba mức: Tóm tắt (một dòng), Giải thích, Đào sâu.
Hai mức sau nằm ở `content/catalog/guides/<loại>/<id>.json`, song ngữ, kiểu dữ liệu ở `lib/guide.ts`; có `groups` là
Đào sâu, có `keys` (thông số nên biết trước) là Giải thích. Mỗi thông số chỉ có một ảnh so sánh. Thiếu bản dịch, ảnh hoặc mục liên quan thì build dừng và báo tên tệp. Tên thông số giữ tiếng Anh, giá trị mặc
định lấy từ Blender thật; "Nên thử" là kinh nghiệm chung. Ảnh so sánh ở `public/images/deep/` được render bằng Blender.
Hai lệnh dưới cần Python 3.13 với `pip install bpy==5.3.1 pillow`:

```bash
python scripts/blender/check-guides.py            # so tên và giá trị mặc định với Blender
python scripts/blender/figs.py bevel-width        # render lại một hình (bỏ trống = render tất cả)
```

**Icon của Danh mục**: hình tự vẽ trong `scripts/icons/shapes_*.py`, không dùng icon của Blender (GPL). Màu theo theme
mặc định của Blender 5.3; màu từng node nằm ở `scripts/icons/node-tones.json`, đọc từ Blender bằng
`python scripts/blender/node-tones.py`. Node không có hình riêng dùng hình chung theo `RULES` trong `shapes_nodes.py`.
Sau khi sửa: `python3 scripts/build-icons.py`.

**Phím tắt** (`/shortcuts/`): `content/shortcuts.json`, mỗi phím có `src` là trang manual ghi phím đó (đã đối chiếu
từng tổ hợp với các thẻ `<kbd>` trong manual 5.3). Trang có bàn phím ảo theo 7 ngữ cảnh và quiz bấm phím thật.

**Thuật ngữ** (`/glossary/`): `content/glossary.json` trích từ trang Glossary của manual
(`python3 -I scripts/build-glossary.py <thư mục manual> content/glossary.json`), giải thích tiếng Việt ở
`content/glossary.vi.json`; bảng quy đổi Blender ↔ Houdini ↔ Cinema 4D ↔ Maya ở `content/software-terms.json`.

**Mới trong 5.3** (`/whats-new/`): `content/whats-new.json`, mỗi mục dẫn tới trang manual mô tả tính năng.

**Đọc manual trong app** (`/manual/read/?p=<đường dẫn trang>`): nội dung từng trang manual nằm ở
`public/manual-html/<đường dẫn>` (giữ nguyên văn, chỉ đổi markup: liên kết nội bộ thành `?p=…`, ảnh và tệp tải về trỏ tới
`docs.blender.org/manual/en/5.3/`, bỏ script và mốc ¶). Sinh lại bằng:

```bash
python3 -I scripts/build-manual-pages.py <thư mục blender_manual_v530_en.html> public/data/manual-pages.json public/manual-html
```

Mọi liên kết manual trong app (Ctrl K, Mục lục, Kiến thức, Danh mục, Phím tắt, Mới trong 5.3) mở trang đọc này;
bài học có nút **Tra manual** mở các trang nguồn trong ngăn bên phải, đọc ngay cạnh bài.

Chỉ mục tìm kiếm của app (`/data/search-<lang>.json`) và của danh mục được tải khi mở Ctrl K lần đầu,
nên không nằm trong HTML của từng trang.

## Viết một bài mới

Tạo `content/lessons/<id>.vi.mdx` và `<id>.en.mdx` theo mẫu L1.3, L2.3, L3.3:
frontmatter (`title`, `prerequisites`, `shortcuts`, `manualRefs`, `credits`) và các mục
Mục tiêu / Xem / Hiểu / Làm thử / Kiểm tra / Tra sâu. Thành phần có sẵn:
`<Kbd>`, `<Figure>`, `<BeforeAfter>`, `<Callout type="tip|note|warning">`,
`<Quiz><Question kind="keys|choice" answer="…"><Option id="a">…</Option></Question></Quiz>`,
`<NavDemo />`, `<GRSDemo />`, `<SubdivDemo />`, `<MaterialDemo />` (phần tương tác; thêm thẻ mới thì ghi cả vào `content/coverage.json`).
Bài chưa có file MDX vẫn hiện, kèm liên kết tới các trang manual nguồn.

## Độ phủ, nhãn kiểm chứng, góp ý

- `hub/`: bộ dùng chung cho mọi app Hub, xem `hub/README.md` trước khi sửa.
- `content/coverage.json`: mục tiêu, bài nên thử trước, chương không làm. Mọi con số khác tự đếm khi build.
- `content/verified.json`: bài đã làm lại trong Blender thật, ví dụ
  `"L1.3": { "checked": "2027-01-05", "soft": "Blender 5.3.1" }`. Bài không có tên ở đây hiện nhãn "chưa thử".
- Góp ý vào GitHub Issues với nhãn `gop-y`; gắn thêm `da-nhan` thì phiếu mới hiện cho mọi người ở trang Góp ý.

## Giao diện

Màu, chữ, khoảng cách lấy từ design system TabTab (`app/globals.css`). Mặc định giao diện tối,
nút chuyển sáng/tối lưu lựa chọn trong trình duyệt.

## Giấy phép

Xem [LICENSE.md](LICENSE.md). Nội dung chuyển thể từ Blender 5.3 Manual theo CC BY-SA 4.0.
