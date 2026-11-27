// Tạo 1 dự án mẫu để thử: node src/seed.js
const { db, hashPassword, randomCode } = require('./db');
const { defaultData } = require('./defaults');

const slug = 'demo';
if (db.prepare('SELECT 1 FROM projects WHERE slug=?').get(slug)) {
  console.log('Dự án "demo" đã tồn tại. Xoá trong trang admin nếu muốn tạo lại.');
  process.exit(0);
}

const U = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=75`;
const d = defaultData({ groom: 'Minh Anh', bride: 'Thu Trang' });
Object.assign(d.groom, { fullName: 'Nguyễn Minh Anh', father: 'Nguyễn Văn Hùng', mother: 'Trần Thị Lan', address: 'Phường Láng Hạ, Đống Đa, Hà Nội', bio: 'Kỹ sư phần mềm, mê cà phê sáng và những chuyến đi xa.', photo: U('photo-1507003211169-0a1dd7228f2d') });
Object.assign(d.bride, { fullName: 'Lê Thu Trang', father: 'Lê Quang Minh', mother: 'Phạm Thị Hoa', address: 'Phường Hoà Hải, Ngũ Hành Sơn, Đà Nẵng', bio: 'Cô giáo mầm non, yêu hoa và thích nấu ăn cho người thương.', photo: U('photo-1494790108377-be9c29b29330') });
d.weddingDate = '2026-12-20T11:00';
d.lunarDate = '(Tức ngày 11 tháng 11 năm Bính Ngọ)';
d.heroImage = U('photo-1519741497674-611481863552');
d.events = [
  { id: 'vuquy', title: 'Lễ Vu Quy', side: 'Nhà gái', date: '2026-12-19', time: '09:00', lunar: 'Tức ngày 10/11 năm Bính Ngọ', venue: 'Tư gia nhà gái', address: '12 Trường Sa, Ngũ Hành Sơn, Đà Nẵng', mapUrl: '', note: '', schedule: '08:30 - Đón khách\n09:00 - Làm lễ\n11:00 - Khai tiệc', showMap: false, image: '' },
  { id: 'thanhhon', title: 'Lễ Thành Hôn', side: 'Nhà trai', date: '2026-12-20', time: '11:00', lunar: 'Tức ngày 11/11 năm Bính Ngọ', venue: 'Trung tâm tiệc cưới Riverside Palace', address: 'Sảnh Hoa Hồng – 360 Lạc Long Quân, Tây Hồ, Hà Nội', mapUrl: '', note: 'Rất hân hạnh được đón tiếp!', schedule: '10:30 - Đón khách\n11:00 - Làm lễ\n11:30 - Khai tiệc', showMap: true, image: '' },
];
d.story = [
  { date: 'Mùa thu 2021', title: 'Lần đầu gặp gỡ', text: 'Chúng mình gặp nhau ở một quán cà phê nhỏ trên phố cổ, khi cả hai cùng gọi một ly cà phê trứng.', image: U('photo-1522673607200-164d1b6ce486') },
  { date: '14.02.2022', title: 'Chính thức hẹn hò', text: 'Một lời tỏ tình vụng về nhưng chân thành bên Hồ Gươm.', image: '' },
  { date: '20.05.2026', title: 'Lời cầu hôn', text: 'Trên bãi biển Mỹ Khê lúc hoàng hôn – và cô ấy đã nói "Đồng ý".', image: U('photo-1515934751635-c81c6bc9a2d8') },
];
d.album = [
  'photo-1511285560929-80b456fea0bc', 'photo-1465495976277-4387d4b0b4c6', 'photo-1606216794074-735e91aa2c92',
  'photo-1583939003579-730e3918a45a', 'photo-1529636798458-92182e662485', 'photo-1460978812857-470ed1c77af0',
].map(U);
d.gift.accounts = [
  { label: 'Mừng cưới chú rể', bankBin: '970436', bankName: '', accountNumber: '0123456789', accountName: 'NGUYEN MINH ANH', qrImage: '', memo: 'Mung cuoi Minh Anh Thu Trang' },
  { label: 'Mừng cưới cô dâu', bankBin: '970407', bankName: '', accountNumber: '19031234567890', accountName: 'LE THU TRANG', qrImage: '', memo: 'Mung cuoi Minh Anh Thu Trang' },
];
d.theme.generalTemplate = 'hong-pastel';

const info = db.prepare('INSERT INTO projects(slug,name,password_hash,data,note) VALUES(?,?,?,?,?)')
  .run(slug, 'Đám cưới Minh Anh & Thu Trang', hashPassword('123456'), JSON.stringify(d), 'Dự án mẫu');
const pid = Number(info.lastInsertRowid);
const g = db.prepare('INSERT INTO guests(project_id,code,title,name,side,group_name,template,greeting) VALUES(?,?,?,?,?,?,?,?)');
const guests = [
  ['Anh', 'Hoàng Nam', 'Nhà trai', 'Đồng nghiệp', 'dien-anh', ''],
  ['Chị', 'Mai Hương', 'Nhà gái', 'Bạn thân', 'vuon-xanh', 'Chị Hương ơi, không có chị chắc tụi em chẳng thành đôi. Nhất định phải đến nha!'],
  ['Gia đình', 'chú Tư Bình', 'Nhà trai', 'Họ hàng', 'do-song-hy', ''],
  ['Bạn', 'Quốc Bảo', 'Nhà trai', 'Bạn đại học', '', ''],
];
for (const x of guests) g.run(pid, randomCode(7), ...x);
const r = db.prepare('INSERT INTO responses(project_id,name,attending,people,message,side) VALUES(?,?,?,?,?,?)');
r.run(pid, 'Thanh Hà', 'yes', 2, 'Chúc hai bạn trăm năm hạnh phúc, sớm có thiên thần nhỏ nhé! 💕', 'Nhà gái');
r.run(pid, 'Đức Long', 'yes', 1, 'Happy wedding! Chúc mừng ông bạn thân cuối cùng cũng chốt đơn 😆', 'Nhà trai');
r.run(pid, 'Cô Ngọc', 'no', 0, 'Cô bận công tác không về kịp, chúc hai con hạnh phúc viên mãn.', 'Nhà gái');

console.log('Đã tạo dự án mẫu: /manage/demo (mật khẩu 123456) – thiệp: /w/demo');
