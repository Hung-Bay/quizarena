# SECURITY — QuizArena

Tài liệu tổng hợp các cơ chế bảo mật đang áp dụng trên QuizArena (`https://requiz.io.vn`).

## 1. Xác Thực & Quản Lý Phiên (Authentication & Session)
- **JWT Access/Refresh Token Rotation**: Refresh token xoay vòng mỗi lần làm mới, có cơ chế reuse detection và thu hồi tức thì qua Redis denylist (`deny:jti:{jti}`).
- **Email OTP (tùy chọn)**: Điều khiển qua biến môi trường `EMAIL_OTP_ENABLED` (`true`/`false`), mã 6 chữ số có thời hạn 5 phút.
- **Google OAuth**: Đăng nhập một chạm qua Google Identity Services (`VITE_GOOGLE_CLIENT_ID`), tự động gắn vai trò `PLAYER` cho tài khoản mới.
- **Guest Token**: Người chơi không cần tài khoản vẫn tham gia trận đấu bằng mã PIN qua Guest Token giới hạn phạm vi trong 1 `game_id`.
- **WebSocket Ticket**: Kết nối `/ws/` dùng ticket ngắn hạn cấp bởi `POST /api/v1/games/{id}/ws-ticket`, không truyền JWT dài hạn trên URL.

## 2. Phân Quyền & Chống IDOR (Authorization)
- **RBAC**: Vai trò `PLAYER`, `HOST`, `ADMIN` kiểm soát qua dependency `require_permissions(...)` ở backend và route guard ở frontend (`/admin` tự động chuyển hướng user không phải `ADMIN`).
- **Chống IDOR trận đấu & báo cáo**:
  - `GET /api/v1/games/{id}`: Chỉ Host, Admin hoặc người chơi đã tham gia trận đó mới được xem (`403 FORBIDDEN` cho user khác).
  - `GET /api/v1/games/{id}/report`: Chỉ Host, Admin hoặc người chơi (User/Guest) trong trận mới được xem (`403 FORBIDDEN` cho user khác).
- **Like quiz**: Chặn `POST /quizzes/{id}/like` đối với quiz `private` của người khác (`404 NOT_FOUND`).
- **Grafana**: Bảo vệ bằng Nginx `auth_request /internal/auth/verify` (yêu cầu quyền `ADMIN`).

## 3. Mật Khẩu Phòng Private
- Mật khẩu phòng `private` tạm thời được băm bằng **SHA-256 + random salt** (`sha256$<salt>$<digest>`) và so sánh bằng `hmac.compare_digest` (nhẹ, không gây OOM như Argon2 trên container giới hạn RAM).

## 4. Security Headers, TLS & Rate Limiting
- **TLS 1.3** (Let's Encrypt) tự động chuyển hướng HTTP → HTTPS `301`.
- **6 Security Headers** trên cả API (kể cả `/api/v1/quizzes/public`) và web:
  - `Content-Security-Policy` (cho phép `fonts.googleapis.com` & `fonts.gstatic.com`)
  - `Strict-Transport-Security`
  - `X-Frame-Options: DENY`
  - `Permissions-Policy`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy`
- **Rate Limiting**: Nginx `limit_req_zone` (`api_general`, `api_sensitive`), khóa IP nhập sai PIN (`pin_fail:{ip}`), và `server_tokens off;` chống lộ phiên bản Nginx.

## 5. An Toàn Dữ Liệu AI & Input Validation
- Báo cáo AI **không** gửi tên người chơi, email hay `user_id` lên Gemini.
- API sinh quiz AI giới hạn `5 <= num_questions <= 15` (`422` nếu vượt ngưỡng).
- Nội dung Markdown trong báo cáo AI được render qua `SafeMarkdown` chống XSS.
