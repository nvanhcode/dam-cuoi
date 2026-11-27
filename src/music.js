// Thư viện nhạc nền: các link nhạc có sẵn (lấy từ các thiệp demo tham khảo)
// + nhạc admin tải lên / thêm link (bảng `music`), dùng chung cho mọi dự án.
// Lưu ý: link ngoài phụ thuộc vào website gốc – nếu họ đổi/xoá file, nhạc sẽ không phát.
const { db } = require('./db');

const BUILTIN = [
  { id: 'b-le-duong', title: 'Lễ Đường', artist: 'Kai Đinh', url: 'https://assets.cinelove.me/mp3/0e470330-e4d4-4fdc-8d99-830aab66916c.mp3' },
  { id: 'b-zephyr', title: 'Nhạc nền thiệp Zephyr', artist: '', url: 'https://zephyr-crest-32qp.here.now/assets/music/nhac-nen.mp3' },
].map((t) => ({ ...t, builtin: true }));

const DEFAULT_MUSIC_URL = BUILTIN[0].url;

function listMusic() {
  const rows = db.prepare('SELECT id, title, artist, url FROM music ORDER BY sort, id').all()
    .map((r) => ({ ...r, id: `m-${r.id}`, builtin: false }));
  return [...rows, ...BUILTIN];
}

module.exports = { BUILTIN, DEFAULT_MUSIC_URL, listMusic };
