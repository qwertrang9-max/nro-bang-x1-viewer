# NRO Băng — Full Zoom x1 Resource Viewer

Kho lưu trữ và trình xem trực tuyến toàn bộ **29.437** tài nguyên **Zoom x1** của **NRO Băng** (gộp đầy đủ dữ liệu kéo từ server `wss://nrobang.xyz/game-ws` và tài nguyên tĩnh giải mã chuẩn PNG từ client `NRO_Bang_267.jar`), giao diện tham khảo theo [pokemon-spine-viewer](https://qwertrang9-max.github.io/pokemon-spine-viewer/).

## Thư mục tài nguyên

### Tài nguyên Server (`28.945` tệp)
- `x1/icon/` — Toàn bộ icon vật phẩm, trang bị, kỹ năng (`23.836` tệp, `0..32766`)
- `x1/ImgSources/` — Tài nguyên ảnh hệ thống / giao diện / hiệu ứng nguồn (`3.346` tệp)
- `x1/bgItem/` — Ảnh nền bản đồ và vật thể môi trường (`1.134` tệp, `0..1720`)
- `x1/ImgByName/` — Sprite theo tên đã lọc sạch placeholder 68B (`370` tệp: `aura`, `mount`, `set_eff`, `Skills`)
- `Monster/x1/Image/` — Spritesheet quái vật & boss Zoom x1 (`127` tệp)
- `Monster/x1/Data/` — Dữ liệu nhị phân `DataMonster_<id>_<type>` (`127` tệp)
- `Monster/frameHT_NEWBOSS_*` — Dữ liệu frame mở rộng của boss (`5` tệp)

### Tài nguyên Client JAR (`492` tệp — đã giải mã chuẩn PNG)
- `x1/mainImage/`, `x1/*.png`, `icon.png` — Giao diện chính, nút bấm, HUD (`150` tệp)
- `x1/bg/` — Lớp cảnh nền bản đồ (`93` tệp)
- `x1/mapBackGround/` — Ảnh nền khu vực (`64` tệp)
- `x1/effectdata/` — Spritesheet & dữ liệu frame hiệu ứng (`33` ảnh + `19` tệp data)
- `x1/e/` — Sprite hiệu ứng chiến đấu / môi trường (`45` tệp)
- `x1/myfont/` — Font bitmap màu (`26` tệp)
- `x1/radar/` — Ảnh khung & biểu tượng radar (`24` tệp)
- `x1/t/` — Tileset địa hình bản đồ (`17` tệp)
- `x1/img/`, `x1/SmallImage/` — Ảnh lớn & icon nhỏ tĩnh (`9` tệp)
- `mymap/`, `myfont/`, `info`, `info.txt` — Dữ liệu bản đồ & cấu hình font (`12` tệp)

## Chỉ mục tải xuống

- `x1_catalog.json` — Chỉ mục gọn dùng cho trình duyệt
- `x1_list.csv` — Bảng CSV danh sách toàn bộ `29.437` tệp
- `x1_list.json` — Danh sách JSON chi tiết
