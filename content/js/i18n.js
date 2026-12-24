// Vietnamese is the source language; keys are the exact Vietnamese texts.
const EN = {
  // on the game screen
  'KỶ LỤC': 'RECORD', 'KỶ LỤC MỚI!': 'NEW RECORD!', 'chưa có': 'none yet', 'Hàng chờ': 'Queue', 'miễn phí': 'free', 'vào xem': 'join', 'Vào xem live là được một khối': 'Joining the live gives a cube', 'Vào lại sau bao nhiêu phút thì được tiếp': 'Minutes before a returning viewer gets another', 'Tối đa người mới vào chờ cùng lúc': 'Max new viewers waiting at once', '1 người vào xem': '1 viewer joins', '20 người vào xem': '20 viewers join', '🎉 ĐỦ {n} KHỐI — DỌN BÀN!': '🎉 {n} CUBES — TABLE CLEARED!', 'TẶNG QUÀ': 'SEND A GIFT', 'ĐỂ LÊN KHỐI': 'GET ON THE CUBE',
  // panel
  'Kết nối': 'Connect', 'Luật quà': 'Gifts', 'Giao diện': 'Look', 'Âm thanh': 'Sound', 'Thử': 'Test', 'Cập nhật': 'Update', '✕ Về game': '✕ Game', 'Chưa kết nối': 'Not connected',
  'Ngôn ngữ': 'Language', 'Bảng điều khiển': 'Control panel', 'Chữ trên game': 'Text in the game',
  'Kênh TikTok': 'TikTok channel', '@tên_kênh (đang phát live)': '@channel_name (currently live)', 'Ngắt': 'Disconnect', 'Sign API key (không bắt buộc)': 'Sign API key (optional)',
  'Đang chạy': 'Now running', 'Xóa hàng chờ': 'Clear queue', 'Dọn bàn (nổ chồng khối)': 'Clear table (blow up the pile)', 'Xóa TOP': 'Reset TOP', 'Xóa kỷ lục': 'Reset records', 'Sự kiện': 'Events',
  'Quà → cỡ khối': 'Gift → cube size', 'Bật': 'On', 'Cỡ': 'Size', 'Tên quà (đúng tên thì ưu tiên)': 'Gift name (an exact match wins)', 'Từ mấy xu': 'From coins', 'Giây giải': 'Solve seconds',
  'Quà không trùng tên sẽ tính theo giá xu của 1 món. Khối 2×2 là khối miễn phí. Tên quà phải đúng như TikTok hiển thị; xem ở mục Sự kiện.': 'Gifts with no matching name go by the coin price of one item. The 2×2 is the free cube. Names must match what TikTok shows; see Events.',
  'Tối đa khối mỗi combo': 'Max cubes per combo', 'Quà lớn được giải trước': 'Solve bigger gifts first', 'Tự tăng tốc khi hàng chờ dài': 'Speed up when the queue is long',
  'Khối miễn phí 2×2': 'Free 2×2 cube', 'Bình luận từ khóa thì được khối miễn phí': 'Commenting a keyword gives a free cube', 'Từ khóa (cách nhau dấu phẩy)': 'Keywords (comma separated)', 'Mỗi người chờ (giây)': 'Wait per person (seconds)', 'Đủ bao nhiêu tim (0 = tắt)': 'Likes needed (0 = off)', 'Lúc vắng tự giải khối mời gọi': 'Solve an invitation cube when idle',
  'Chữ và màu': 'Text and colour', 'Chữ trên thảm': 'Text on the mat', 'Khối mời gọi, dòng 1': 'Invitation cube, line 1', 'Khối mời gọi, dòng 2': 'Invitation cube, line 2', 'Phủ màu da (trắng = màu gốc)': 'Skin tint (white = original)',
  'Hiển thị': 'Display', 'Bảng quà': 'Gift list', 'Thông báo quà': 'Gift pop-ups', 'Đổ bóng (tắt nếu máy yếu)': 'Shadows (turn off on slow devices)', 'Độ phân giải': 'Resolution', '1080 (nét nhất)': '1080 (sharpest)', '720 (nhẹ máy)': '720 (lighter)', 'Cỡ cửa sổ game': 'Game window size', 'Kéo tự do': 'Free size', 'Đúng 1080×1920': 'Exactly 1080×1920', 'Cần bản .exe mới (vỏ app 1.1.0) để dùng mục này.': 'Needs the new .exe (app shell 1.1.0).', 'Độ nét khi vẽ (0.5–1.5)': 'Render sharpness (0.5–1.5)',
  'Âm lượng': 'Volume', 'Hiệu ứng': 'Effects', 'Nhạc nền': 'Music', 'Chọn file nhạc': 'Choose music file', 'Tắt nhạc': 'Music off', 'Chưa chọn nhạc': 'No music chosen',
  'Giả lập quà': 'Simulate gifts', '10 người gửi quà': '10 people send gifts', '28 người (xếp đầy bàn)': '28 people (fills the table)', 'Bình luận “me”': 'Comment “me”', '🌹 ×5 một người': '🌹 ×5 from one person', 'Nút thử dùng tên và ảnh giả, không cần đang live.': 'Test buttons use made-up names and pictures; you do not need to be live.', 'Quà thử': 'Test gift',
  'Phiên bản': 'Version', 'Cập nhật nóng từ GitHub': 'Hot updates from GitHub', 'Nhánh': 'Branch', 'Tự kiểm tra khi mở app': 'Check when the app opens', 'Kiểm tra': 'Check', 'Cập nhật và mở lại': 'Update and restart', 'Đang kiểm tra…': 'Checking…', 'Đang tải…': 'Downloading…', 'Đang dùng bản mới nhất.': 'You have the latest version.',
  'Model tay: “FREE GameReady [FPS Female Arms]” của BAMEN (sketchfab.com/bamenwo05), giấy phép CC BY 4.0.': 'Hand model: “FREE GameReady [FPS Female Arms]” by BAMEN (sketchfab.com/bamenwo05), licensed CC BY 4.0, modified.',
  '{e} ({u} xu/món)': '{e} (coin value {u})', 'chờ': 'waiting', 'Đang giải: {now} | Hàng chờ: {q} + {f} miễn phí | Trên bàn: {p}/28 | Đã giải: {d}': 'Solving: {now} | Queue: {q} + {f} free | On table: {p}/28 | Solved: {d}', 'Kỷ lục': 'Records',
  'Nội dung {c} · Vỏ app {s}': 'Content {c} · App shell {s}', 'Có bản {v}: {n}': 'Version {v} available: {n}', '(cần tải lại .exe)': '(needs a new .exe)', '(cần cài lại file APK mới)': '(needs a new APK)', 'Bản này cần cài lại file APK mới': 'This version needs a new APK', 'Không thay được bản cũ': 'Could not replace the old version', 'Không có mạng hoặc GitHub không phản hồi': 'No network, or GitHub is not responding',
  // messages sent by the app shell and the TikTok module
  'Chưa nhập tên kênh': 'Enter a channel name', 'Live đã kết thúc': 'The live has ended', 'Mất kết nối, đang thử lại…': 'Connection lost, retrying…', 'Đã ngắt kết nối': 'Disconnected', 'Chưa nhập repo (dạng tên/repo)': 'Enter a repo (owner/repo)', 'Bản này cần tải lại file .exe mới': 'This version needs a new .exe file', 'Repo này không phải của Cube Live': 'This is not a Cube Live repo'
};
const START = [['Đang kết nối ', 'Connecting to '], ['Đã kết nối ', 'Connected to '], ['Lỗi kết nối: ', 'Connection error: '], ['Lỗi TikTok: ', 'TikTok error: '], ['Không đọc được manifest.json', 'Could not read manifest.json'], ['Đường dẫn lạ: ', 'Unexpected path: '], ['Tải lỗi ', 'Download failed: '], ['Sai mã kiểm tra: ', 'Checksum mismatch: ']];
export function tr(lang, s, v) {
  let o = s; if (lang === 'en' && s) { o = EN[s]; if (o === undefined) { const p = START.find(([a]) => s.startsWith(a)), m = /^(@\S+) chưa phát live/.exec(s); o = m ? `${m[1]} is not live — retrying in 30 seconds` : p ? p[1] + s.slice(p[0].length) : s; } }
  return v ? o.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '') : o;
}
export function localize(root) { // remembers the source text of every node, so switching back and forth is safe
  const items = []; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) { const s = n.data.trim(); if (s && EN[s] !== undefined) items.push([n, s]); }
  const ph = [...root.querySelectorAll('[placeholder]')].map(e => [e, e.placeholder]);
  return (lang) => { document.documentElement.lang = lang; for (const [n, s] of items) n.data = tr(lang, s); for (const [e, s] of ph) e.placeholder = tr(lang, s); };
}
