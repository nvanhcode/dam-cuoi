// Danh sách mẫu thiệp. Mỗi mẫu = bảng màu + font + kiểu bìa + kiểu hero + bố cục + CSS riêng.
// layout: 'card'  → di động: full màn; máy tính: cột giữa kiểu "điện thoại" trên nền ảnh mờ
//         'wide'  → di động: 1 cột; máy tính: bố cục rộng nhiều cột
// hero:   arch | full | split | frame | traditional | letter
// cover:  envelope | curtain | seal | fade
// falling: petals | hearts | leaves | sparkle | snow | none

const T = [
  {
    id: 'hong-pastel',
    name: 'Hồng Pastel',
    description: 'Lãng mạn, nhẹ nhàng với tông hồng phấn, ảnh khung vòm và cánh hoa rơi.',
    layout: 'card', hero: 'arch', cover: 'envelope', falling: 'petals',
    swatch: ['#fbeff0', '#d98a94', '#8c5b5f'],
    fonts: ['Great Vibes', 'Cormorant Garamond:ital,wght@0,400;0,600;1,400', 'Be Vietnam Pro:wght@300;400;500'],
    vars: {
      '--page-bg': '#f3e1e3', '--bg': '#fffafa', '--bg2': '#fbeff0', '--card': '#ffffff',
      '--text': '#5e4447', '--muted': '#9a7f82', '--primary': '#c9727f', '--accent': '#e8b4ba', '--line': '#f0d6d9',
      '--font-script': "'Great Vibes', cursive", '--font-serif': "'Cormorant Garamond', serif", '--font-sans': "'Be Vietnam Pro', sans-serif",
      '--radius': '18px',
    },
    css: `
      .tpl-hong-pastel .s-hero{background:radial-gradient(120% 70% at 50% 0%,#fde7ea 0%,var(--bg) 60%)}
      .tpl-hong-pastel .sec-title{color:var(--primary)}
      .tpl-hong-pastel .s-countdown,.tpl-hong-pastel .s-rsvp{background:var(--bg2)}
      .tpl-hong-pastel .event-card{border:1px solid var(--line);box-shadow:0 10px 30px -18px #c9727f66}
      .tpl-hong-pastel .orn{color:var(--accent)}
    `,
  },
  {
    id: 'do-song-hy',
    name: 'Đỏ Song Hỷ',
    description: 'Truyền thống Việt Nam: đỏ son, vàng kim, chữ Hỷ và hoạ tiết mây.',
    layout: 'card', hero: 'traditional', cover: 'seal', falling: 'sparkle',
    swatch: ['#8e1b1b', '#e6c27a', '#fff6e5'],
    fonts: ['Dancing Script:wght@500;700', 'Noto Serif:ital,wght@0,400;0,700;1,400', 'Be Vietnam Pro:wght@300;400;600'],
    vars: {
      '--page-bg': '#5a0f12', '--bg': '#fff8ec', '--bg2': '#a51f22', '--card': '#fffdf7',
      '--text': '#4a1d14', '--muted': '#8a5a45', '--primary': '#a51f22', '--accent': '#d4a64a', '--line': '#ecd3a0',
      '--font-script': "'Dancing Script', cursive", '--font-serif': "'Noto Serif', serif", '--font-sans': "'Be Vietnam Pro', sans-serif",
      '--radius': '6px',
    },
    css: `
      .tpl-do-song-hy .s-hero{background:var(--bg2) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 80 80'%3E%3Cpath d='M20 40c0-8 8-12 14-8 2-6 12-6 14 0 6-4 14 0 12 8' fill='none' stroke='%23d4a64a' stroke-opacity='.16' stroke-width='2'/%3E%3C/svg%3E");color:#fbe7c0}
      .tpl-do-song-hy .s-hero .names,.tpl-do-song-hy .s-hero .hero-date{color:#fbe7c0}
      .tpl-do-song-hy .s-hero .kicker{color:var(--accent)}
      .tpl-do-song-hy .s-hero .hero-sub,.tpl-do-song-hy .s-hero .hero-lunar{color:#f6dcb0}
      .tpl-do-song-hy .sec-title{color:var(--primary)}
      .tpl-do-song-hy .s-countdown,.tpl-do-song-hy .s-thanks{background:var(--bg2);color:#fbe7c0}
      .tpl-do-song-hy .s-countdown .sec-title,.tpl-do-song-hy .s-thanks .sec-title{color:#f3d58f}
      .tpl-do-song-hy .s-countdown .cd-box{background:#ffffff14;border:1px solid #f3d58f55;color:#fff3d6}
      .tpl-do-song-hy .event-card{border:1px solid var(--accent);outline:4px double #d4a64a55;outline-offset:-10px}
      .tpl-do-song-hy .btn{background:var(--primary);color:#fff3d6}
      .tpl-do-song-hy .orn{color:var(--accent)}
      .tpl-do-song-hy .s-thanks .muted{color:#f6dcb0}
    `,
  },
  {
    id: 'toi-gian',
    name: 'Tối Giản',
    description: 'Trắng – đen tinh tế kiểu tạp chí, bố cục rộng tận dụng màn hình máy tính.',
    layout: 'wide', hero: 'split', cover: 'fade', falling: 'none',
    swatch: ['#ffffff', '#1c1c1c', '#b9a58b'],
    fonts: ['Playfair Display:ital,wght@0,400;0,600;1,400', 'Montserrat:wght@300;400;500;600'],
    vars: {
      '--page-bg': '#ffffff', '--bg': '#ffffff', '--bg2': '#f5f3ef', '--card': '#ffffff',
      '--text': '#1f1f1f', '--muted': '#7d7a75', '--primary': '#1f1f1f', '--accent': '#b9a58b', '--line': '#e7e3dc',
      '--font-script': "'Playfair Display', serif", '--font-serif': "'Playfair Display', serif", '--font-sans': "'Montserrat', sans-serif",
      '--radius': '0px',
    },
    css: `
      .tpl-toi-gian .sec-title{font-style:italic;font-weight:400;letter-spacing:-.01em}
      .tpl-toi-gian .kicker{letter-spacing:.35em}
      .tpl-toi-gian .names{font-style:italic;font-weight:400}
      .tpl-toi-gian .s-countdown,.tpl-toi-gian .s-story{background:var(--bg2)}
      .tpl-toi-gian .event-card{border:1px solid var(--line)}
      .tpl-toi-gian .btn{border-radius:0;letter-spacing:.2em;text-transform:uppercase;font-size:12px}
      .tpl-toi-gian .orn{display:none}
      .tpl-toi-gian .sec-head:after{content:"";display:block;width:48px;height:1px;background:var(--text);margin:18px auto 0}
    `,
  },
  {
    id: 'vuon-xanh',
    name: 'Vườn Xanh',
    description: 'Phong cách botanical: xanh lá xô thơm, lá rơi, cảm giác tiệc cưới ngoài trời.',
    layout: 'card', hero: 'frame', cover: 'envelope', falling: 'leaves',
    swatch: ['#eef1e8', '#7d9471', '#3f4f3a'],
    fonts: ['Dancing Script:wght@500;700', 'Lora:ital,wght@0,400;0,600;1,400', 'Be Vietnam Pro:wght@300;400;500'],
    vars: {
      '--page-bg': '#d9e0d0', '--bg': '#fbfcf8', '--bg2': '#eef1e8', '--card': '#ffffff',
      '--text': '#34402f', '--muted': '#7a8673', '--primary': '#5f7a55', '--accent': '#b9c9a7', '--line': '#dfe6d6',
      '--font-script': "'Dancing Script', cursive", '--font-serif': "'Lora', serif", '--font-sans': "'Be Vietnam Pro', sans-serif",
      '--radius': '14px',
    },
    css: `
      .tpl-vuon-xanh .s-hero{background:linear-gradient(180deg,var(--bg2),var(--bg))}
      .tpl-vuon-xanh .sec-title{color:var(--primary)}
      .tpl-vuon-xanh .s-couple,.tpl-vuon-xanh .s-rsvp{background:var(--bg2)}
      .tpl-vuon-xanh .orn{color:var(--primary)}
      .tpl-vuon-xanh .event-card{background:var(--card);box-shadow:0 12px 30px -20px #3f4f3a66}
    `,
  },
  {
    id: 'dien-anh',
    name: 'Điện Ảnh',
    description: 'Tông tối sang trọng như poster phim, ảnh tràn màn hình, chữ vàng ánh kim.',
    layout: 'wide', hero: 'full', cover: 'curtain', falling: 'sparkle',
    swatch: ['#111111', '#c9a96e', '#f2ede4'],
    fonts: ['Playfair Display:ital,wght@0,400;0,700;1,400', 'Great Vibes', 'Montserrat:wght@300;400;500'],
    vars: {
      '--page-bg': '#0b0b0b', '--bg': '#121212', '--bg2': '#1b1a18', '--card': '#1e1d1b',
      '--text': '#efe9df', '--muted': '#a39b8e', '--primary': '#c9a96e', '--accent': '#8a7146', '--line': '#3a352d',
      '--font-script': "'Great Vibes', cursive", '--font-serif': "'Playfair Display', serif", '--font-sans': "'Montserrat', sans-serif",
      '--radius': '4px',
    },
    css: `
      .tpl-dien-anh .sec-title{color:var(--primary)}
      .tpl-dien-anh .s-countdown,.tpl-dien-anh .s-story,.tpl-dien-anh .s-rsvp{background:var(--bg2)}
      .tpl-dien-anh .btn{background:linear-gradient(135deg,#e2c68e,#a8854a);color:#151209}
      .tpl-dien-anh input,.tpl-dien-anh textarea,.tpl-dien-anh select{background:#0f0f0f;color:var(--text);border-color:var(--line)}
      .tpl-dien-anh .album-grid img{filter:grayscale(.15) contrast(1.05)}
      .tpl-dien-anh .s-album{background:#0d0d0d}
      .tpl-dien-anh .s-album:before,.tpl-dien-anh .s-album:after{content:"";display:block;height:14px;margin:0 -24px 28px;background:repeating-linear-gradient(90deg,transparent 0 10px,#2a2a2a 10px 22px)}
      .tpl-dien-anh .s-album:after{margin:28px -24px 0}
      .tpl-dien-anh .cal-day.is-wed:before{color:var(--primary)}
      .tpl-dien-anh .orn{color:var(--primary)}
    `,
  },
  {
    id: 'navy-hoang-gia',
    name: 'Navy Hoàng Gia',
    description: 'Xanh navy & vàng đồng, khung ảnh viền kép cổ điển, bố cục rộng thanh lịch.',
    layout: 'wide', hero: 'frame', cover: 'seal', falling: 'snow',
    swatch: ['#16233b', '#c8a45d', '#f6f1e7'],
    fonts: ['Cormorant Garamond:ital,wght@0,500;0,700;1,500', 'Great Vibes', 'Be Vietnam Pro:wght@300;400;500'],
    vars: {
      '--page-bg': '#f6f1e7', '--bg': '#fbf8f2', '--bg2': '#16233b', '--card': '#ffffff',
      '--text': '#1d2a42', '--muted': '#6d7689', '--primary': '#1d2f52', '--accent': '#c8a45d', '--line': '#e4dccb',
      '--font-script': "'Great Vibes', cursive", '--font-serif': "'Cormorant Garamond', serif", '--font-sans': "'Be Vietnam Pro', sans-serif",
      '--radius': '2px',
    },
    css: `
      .tpl-navy-hoang-gia .s-hero{background:var(--bg2);color:#f2e7cf}
      .tpl-navy-hoang-gia .s-hero .names,.tpl-navy-hoang-gia .s-hero .hero-date{color:#f6ecd6}
      .tpl-navy-hoang-gia .s-hero .kicker{color:var(--accent)}
      .tpl-navy-hoang-gia .s-hero .hero-sub,.tpl-navy-hoang-gia .s-hero .hero-lunar{color:#cfd5e2}
      .tpl-navy-hoang-gia .hero-photo{outline:1px solid var(--accent);outline-offset:10px}
      .tpl-navy-hoang-gia .sec-title{color:var(--primary)}
      .tpl-navy-hoang-gia .s-countdown,.tpl-navy-hoang-gia .s-thanks{background:var(--bg2);color:#f2e7cf}
      .tpl-navy-hoang-gia .s-countdown .sec-title,.tpl-navy-hoang-gia .s-thanks .sec-title{color:var(--accent)}
      .tpl-navy-hoang-gia .s-countdown .cd-box{background:transparent;border:1px solid #c8a45d77;color:#f6ecd6}
      .tpl-navy-hoang-gia .s-thanks .muted{color:#cfd5e2}
      .tpl-navy-hoang-gia .event-card{border-top:3px solid var(--accent)}
      .tpl-navy-hoang-gia .orn{color:var(--accent)}
    `,
  },
  {
    id: 'thu-vintage',
    name: 'Thư Tay Vintage',
    description: 'Giấy kraft, tem thư và ảnh polaroid – như một lá thư tay gửi riêng bạn.',
    layout: 'card', hero: 'letter', cover: 'envelope', falling: 'hearts',
    swatch: ['#efe4d2', '#a0522d', '#4b3a2a'],
    fonts: ['Playball', 'Noto Serif:ital,wght@0,400;0,700;1,400', 'Be Vietnam Pro:wght@300;400;500'],
    vars: {
      '--page-bg': '#d8c8ad', '--bg': '#f4ecdf', '--bg2': '#ebdfcb', '--card': '#fbf6ee',
      '--text': '#4b3a2a', '--muted': '#8c7660', '--primary': '#a0522d', '--accent': '#c99a6b', '--line': '#ddcbb0',
      '--font-script': "'Playball', cursive", '--font-serif': "'Noto Serif', serif", '--font-sans': "'Be Vietnam Pro', sans-serif",
      '--radius': '4px',
    },
    css: `
      .tpl-thu-vintage .inv{background-image:radial-gradient(#00000008 1px,transparent 1px);background-size:6px 6px}
      .tpl-thu-vintage .sec-title{color:var(--primary)}
      .tpl-thu-vintage .s-countdown,.tpl-thu-vintage .s-gift{background:var(--bg2)}
      .tpl-thu-vintage .event-card{background:var(--card);border:1px dashed var(--accent)}
      .tpl-thu-vintage .album-grid img{border:6px solid #fff;box-shadow:0 6px 16px -8px #4b3a2a88}
      .tpl-thu-vintage .album-grid a:nth-child(odd) img{transform:rotate(-1.5deg)}
      .tpl-thu-vintage .album-grid a:nth-child(even) img{transform:rotate(1.5deg)}
      .tpl-thu-vintage .orn{color:var(--primary)}
    `,
  },
  {
    id: 'thu-dat-nung',
    name: 'Mùa Thu Đất Nung',
    description: 'Boho ấm áp: đất nung, kem sữa, lá vàng rơi; bố cục rộng trên máy tính.',
    layout: 'wide', hero: 'arch', cover: 'curtain', falling: 'leaves',
    swatch: ['#f7efe6', '#c0653f', '#5a3726'],
    fonts: ['Great Vibes', 'Cormorant Garamond:ital,wght@0,500;0,700;1,500', 'Be Vietnam Pro:wght@300;400;500'],
    vars: {
      '--page-bg': '#f7efe6', '--bg': '#fbf6f0', '--bg2': '#f1e2d3', '--card': '#ffffff',
      '--text': '#5a3726', '--muted': '#9a7461', '--primary': '#c0653f', '--accent': '#e3b38f', '--line': '#ecd8c6',
      '--font-script': "'Great Vibes', cursive", '--font-serif': "'Cormorant Garamond', serif", '--font-sans': "'Be Vietnam Pro', sans-serif",
      '--radius': '24px',
    },
    css: `
      .tpl-thu-dat-nung .s-hero{background:linear-gradient(180deg,var(--bg2) 0%,var(--bg) 70%)}
      .tpl-thu-dat-nung .sec-title{color:var(--primary)}
      .tpl-thu-dat-nung .s-countdown,.tpl-thu-dat-nung .s-wishes{background:var(--bg2)}
      .tpl-thu-dat-nung .hero-photo{border-radius:999px 999px 24px 24px}
      .tpl-thu-dat-nung .event-card{box-shadow:0 18px 40px -26px #c0653f88}
      .tpl-thu-dat-nung .orn{color:var(--primary)}
    `,
  },
  {
    id: 'do-do-sap',
    name: 'Đỏ Đô Sáp Ấn',
    description: 'Đỏ rượu vang, giấy da & vàng kim, mở thiệp bằng con dấu sáp; bố cục rộng 2 cột trên máy tính.',
    layout: 'wide', hero: 'full', cover: 'seal', falling: 'petals',
    swatch: ['#5c1424', '#c9a45c', '#f3eadb'],
    fonts: ['Playfair Display:ital,wght@0,400;0,600;1,400', 'Dancing Script:wght@500;700', 'Be Vietnam Pro:wght@300;400;500'],
    vars: {
      '--page-bg': '#2a0a10', '--bg': '#fff7ec', '--bg2': '#5c1424', '--card': '#fffdf8',
      '--text': '#3d1a1f', '--muted': '#8a6e5a', '--primary': '#7a1c2e', '--accent': '#c9a45c', '--line': '#e8d8bd',
      '--font-script': "'Dancing Script', cursive", '--font-serif': "'Playfair Display', serif", '--font-sans': "'Be Vietnam Pro', sans-serif",
      '--radius': '6px',
    },
    css: `
      .tpl-do-do-sap .sec-title{color:var(--primary);font-family:var(--font-serif);font-style:italic}
      .tpl-do-do-sap .s-countdown,.tpl-do-do-sap .s-events,.tpl-do-do-sap .s-thanks{background:var(--bg2);color:#f3eadb}
      .tpl-do-do-sap .s-countdown .sec-title,.tpl-do-do-sap .s-events .sec-title,.tpl-do-do-sap .s-thanks .sec-title{color:#e6cf97}
      .tpl-do-do-sap .s-events .kicker,.tpl-do-do-sap .s-thanks .muted{color:#e6cf97cc}
      .tpl-do-do-sap .s-countdown .cd-box{background:#ffffff10;border:1px solid #c9a45c66;color:#fff7ec}
      .tpl-do-do-sap .event-card{color:var(--text);border:1px solid var(--accent)}
      .tpl-do-do-sap .btn{background:var(--primary);color:#fff3e0}
      .tpl-do-do-sap .orn{color:var(--accent)}
    `,
  },
];

function getTemplate(id) { return T.find((t) => t.id === id) || null; }

module.exports = { TEMPLATES: T, getTemplate };
