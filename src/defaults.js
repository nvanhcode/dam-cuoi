// Cấu trúc dữ liệu mặc định của 1 dự án thiệp cưới.
// Mọi chữ hiển thị trên thiệp đều nằm trong `texts` để cô dâu chú rể sửa được.

const DEFAULT_TEXTS = {
  coverTitle: 'Thiệp mời cưới',
  coverHint: 'Chạm để mở thiệp',
  coverGuestPrefix: 'Kính gửi',
  heroKicker: 'Save the date',
  heroSubtitle: 'Chúng mình về chung một nhà',
  quote: 'Hôn nhân là chuyện cả đời, yêu người vừa ý, cưới người mình thương.',
  inviteKicker: 'Trân trọng kính mời',
  inviteGeneralName: 'Quý khách',
  inviteBody: 'tới dự buổi tiệc chung vui cùng gia đình chúng tôi. Sự hiện diện của quý khách là niềm vinh hạnh cho gia đình chúng tôi.',
  groomLabel: 'Chú rể',
  brideLabel: 'Cô dâu',
  groomFamilyLabel: 'Nhà trai',
  brideFamilyLabel: 'Nhà gái',
  fatherPrefix: 'Ông',
  motherPrefix: 'Bà',
  coupleTitle: 'Cô dâu & Chú rể',
  countdownTitle: 'Đếm ngược tới ngày vui',
  countdownDays: 'Ngày',
  countdownHours: 'Giờ',
  countdownMinutes: 'Phút',
  countdownSeconds: 'Giây',
  countdownDone: 'Hôm nay là ngày vui của chúng mình!',
  calendarTitle: 'Lịch ngày cưới',
  eventsTitle: 'Sự kiện cưới',
  eventsSubtitle: 'Thời gian & địa điểm',
  eventTimeLabel: 'Thời gian',
  eventPlaceLabel: 'Địa điểm',
  mapButton: 'Xem bản đồ',
  calendarButton: 'Thêm vào lịch',
  storyTitle: 'Chuyện tình yêu',
  albumTitle: 'Album ảnh cưới',
  videoTitle: 'Video',
  rsvpTitle: 'Xác nhận tham dự',
  rsvpSubtitle: 'Hãy cho chúng mình biết bạn sẽ đến nhé!',
  rsvpName: 'Tên của bạn',
  rsvpPhone: 'Số điện thoại (không bắt buộc)',
  rsvpAttending: 'Bạn sẽ tham dự chứ?',
  rsvpYes: 'Chắc chắn rồi, mình sẽ đến',
  rsvpNo: 'Rất tiếc, mình không thể đến',
  rsvpMaybe: 'Mình chưa chắc chắn',
  rsvpPeople: 'Số người tham dự',
  rsvpSide: 'Bạn là khách của',
  rsvpMessage: 'Gửi lời chúc tới cô dâu chú rể',
  rsvpSubmit: 'Gửi xác nhận',
  rsvpThanks: 'Cảm ơn bạn! Chúng mình đã nhận được phản hồi.',
  rsvpUpdate: 'Cập nhật phản hồi',
  rsvpDeadline: 'Vui lòng phản hồi trước',
  wishesTitle: 'Sổ lưu bút',
  wishesEmpty: 'Hãy là người đầu tiên gửi lời chúc!',
  giftTitle: 'Hộp mừng cưới',
  giftSubtitle: 'Cảm ơn tình cảm của bạn dành cho chúng mình',
  giftButton: 'Gửi mừng cưới',
  giftCopy: 'Sao chép',
  giftCopied: 'Đã sao chép',
  thanksTitle: 'Thank you',
  thanksBody: 'Cảm ơn bạn đã dành thời gian cho ngày trọng đại của chúng mình. Rất mong được đón tiếp bạn!',
  footer: 'Hẹn gặp bạn tại lễ cưới',
};

function defaultData(names = {}) {
  return {
    groom: {
      name: names.groom || 'Minh Anh',
      fullName: '',
      photo: '',
      bio: '',
      father: '',
      mother: '',
      address: '',
    },
    bride: {
      name: names.bride || 'Thu Trang',
      fullName: '',
      photo: '',
      bio: '',
      father: '',
      mother: '',
      address: '',
    },
    weddingDate: '',          // ISO "2026-12-20T11:00"
    lunarDate: '',            // "Tức ngày 01 tháng 11 năm Bính Ngọ"
    heroImage: '',
    coverImage: '',
    events: [],
    story: [],
    album: [],
    video: '',
    music: { url: 'https://assets.cinelove.me/mp3/0e470330-e4d4-4fdc-8d99-830aab66916c.mp3', enabled: true },
    gift: { enabled: true, accounts: [] },
    rsvp: { enabled: true, deadline: '', maxPeople: 5, askPhone: false, askSide: true },
    wishes: { enabled: true },
    sections: {
      cover: true,
      quote: true,
      invite: true,
      couple: true,
      countdown: true,
      calendar: true,
      events: true,
      story: true,
      album: true,
      video: true,
      rsvp: true,
      wishes: true,
      gift: true,
      thanks: true,
    },
    effects: { falling: 'auto', reveal: true, wishBubbles: true },
    theme: { generalTemplate: 'hong-pastel', primary: '', accent: '', fontScript: '', fontSerif: '' },
    texts: { ...DEFAULT_TEXTS },
    meta: { title: '', description: '', image: '' },
  };
}

function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }

// Gộp dữ liệu đã lưu lên dữ liệu mặc định – đảm bảo các khoá mới luôn có.
function mergeDefaults(def, saved) {
  if (!isObj(saved)) return def;
  const out = { ...def };
  for (const k of Object.keys(saved)) {
    if (isObj(def[k]) && isObj(saved[k])) out[k] = mergeDefaults(def[k], saved[k]);
    else if (saved[k] !== undefined) out[k] = saved[k];
  }
  return out;
}

const BANKS = [
  ['970436', 'Vietcombank'], ['970407', 'Techcombank'], ['970418', 'BIDV'], ['970415', 'VietinBank'],
  ['970422', 'MB Bank'], ['970416', 'ACB'], ['970432', 'VPBank'], ['970423', 'TPBank'],
  ['970403', 'Sacombank'], ['970405', 'Agribank'], ['970441', 'VIB'], ['970443', 'SHB'],
  ['970437', 'HDBank'], ['970448', 'OCB'], ['970426', 'MSB'], ['970440', 'SeABank'],
  ['970431', 'Eximbank'], ['970449', 'LPBank'], ['970428', 'Nam A Bank'], ['970409', 'Bac A Bank'],
  ['970454', 'Viet Capital Bank'], ['970429', 'SCB'], ['970452', 'KienlongBank'], ['970427', 'VietABank'],
  ['546034', 'CAKE by VPBank'], ['963388', 'Timo'], ['971005', 'Viettel Money'], ['971011', 'VNPT Money'],
];

module.exports = { DEFAULT_TEXTS, defaultData, mergeDefaults, BANKS };
