import type { AppLanguage } from './preferences';

/**
 * Từ điển dịch giao diện Tiếng Việt -> Tiếng Anh.
 * Chỉ dịch các chuỗi UI cố định; không đụng vào nội dung câu hỏi/đáp án trong bộ quiz.
 */
const VI_TO_EN: Record<string, string> = {
  // Chung / Header / Navigation
  'Đang tải...': 'Loading...',
  'Về trang chủ': 'Back to Home',
  'Về Trang Chủ': 'Back to Home',
  'Quay lại': 'Back',
  'Quay lại Trang chủ': 'Back to Home',
  'Quay lại phòng đấu': 'Back to Lobby',
  'Về Dashboard': 'Back to Dashboard',
  'Trang chủ': 'Home',
  'Trang Chủ': 'Home',
  'Cài đặt': 'Settings',
  'Đăng xuất': 'Log out',
  'Đăng nhập': 'Log in',
  'Đăng nhập Host': 'Host Login',
  'Lịch Sử & Báo Cáo AI': 'History & AI Reports',
  'Xem nhận xét tự động theo chủ đề, phát hiện lỗ hổng kiến thức và câu hỏi bẫy.':
    'View automatic feedback by topic, detect knowledge gaps and tricky questions.',
  'Xem lịch sử trận đấu →': 'View match history →',
  'Bạn đang là vai trò': 'Your current role',
  'câu hỏi': 'questions',
  'Câu hỏi': 'Questions',
  'Nhận xét AI': 'AI Feedback',
  'Báo cáo': 'Report',
  'Mã PIN:': 'PIN:',
  'Người tham gia:': 'Participants:',
  'Dùng tên tài khoản:': 'Use account name:',
  'Trận Đã Tham Gia (': 'Played Games (',
  'Trận Đã Tổ Chức (Host) (': 'Hosted Games (',
  'Nội dung câu hỏi': 'Question Content',
  'NỘI DUNG CÂU HỎI': 'QUESTION CONTENT',
  '2000 điểm (Nhân đôi)': '2000 pts (Double)',
  '1000 điểm': '1000 pts',
  '500 điểm': '500 pts',
  'câu vào Quiz': 'questions to Quiz',
  'Thêm': 'Add',
  'CÂU HỎI': 'QUESTIONS',
  'Nhập tiêu đề Quiz...': 'Enter Quiz title...',
  'Mô tả chi tiết': 'Detailed Description',
  'MÔ TẢ CHI TIẾT': 'DETAILED DESCRIPTION',
  'Mô tả nội dung, mục tiêu của bộ quiz...': 'Describe the content and goals of this quiz...',
  'Chế độ hiển thị': 'Visibility',
  'CHẾ ĐỘ HIỂN THỊ': 'VISIBILITY',
  'Riêng tư (Private)': 'Private',
  'Chưa có câu hỏi nào. Bấm nút (+) để thêm câu hỏi mới.':
    'No questions yet. Click (+) to add a new question.',
  'Hãy thêm câu hỏi mới hoặc chọn một câu hỏi từ danh sách bên trái để chỉnh sửa.':
    'Add a new question or select one from the left list to edit.',
  'Loại câu hỏi': 'Question Type',
  'LOẠI CÂU HỎI': 'QUESTION TYPE',
  '1 Đáp án đúng (Single)': 'Single Choice',
  'Nhiều đáp án đúng (Multiple)': 'Multiple Choice',
  'Đúng / Sai (True/False)': 'True / False',
  'Thời gian (Giây)': 'Time Limit (s)',
  'THỜI GIAN (GIÂY)': 'TIME LIMIT (S)',
  'Chủ đề câu hỏi': 'Question Topic',
  'CHỦ ĐỀ CÂU HỎI': 'QUESTION TOPIC',
  'Chủ đề kiến thức': 'Knowledge Topic',
  'CHỦ ĐỀ KIẾN THỨC': 'KNOWLEDGE TOPIC',
  'Điểm thưởng': 'Points',
  'ĐIỂM THƯỞNG': 'POINTS',
  'Giải thích đáp án (Hiển thị sau khi kết thúc câu hỏi)':
    'Answer Explanation (Shown after question ends)',
  'GIẢI THÍCH ĐÁP ÁN (HIỂN THỊ SAU KHI KẾT THÚC CÂU HỎI)':
    'ANSWER EXPLANATION (SHOWN AFTER QUESTION ENDS)',
  'Đăng ký': 'Register',
  'Hủy': 'Cancel',
  'Xác nhận': 'Confirm',
  'Đóng': 'Close',
  'Lưu': 'Save',
  'Xóa': 'Delete',
  'Sửa': 'Edit',
  'Xem / Sửa': 'View / Edit',
  'Xem thêm': 'Load more',
  'Làm mới': 'Refresh',
  'Đang xử lý...': 'Processing...',
  'Đang kết nối...': 'Connecting...',
  'Vào': 'Join',
  'Vào phòng': 'Join Room',
  'Vào phòng đấu': 'Join Game',
  'Tiếp tục': 'Resume',
  'Tạm dừng': 'Pause',
  'Cần quyền Host': 'Host role required',

  // Landing Page
  'Đấu trường Trí tuệ Thời gian thực': 'Real-time Knowledge Arena',
  'Tham gia bằng Mã PIN': 'Join with PIN',
  'Dành cho người chơi. Nhập mã PIN 6 số để vào phòng thi đấu ngay.':
    'For players. Enter a 6-digit PIN to join a game room immediately.',
  'Vào Dashboard': 'Go to Dashboard',

  // Dashboard
  'Chào mừng trở lại,': 'Welcome back,',
  'Quản lý bộ đề trắc nghiệm, tạo phòng thi đấu và xem báo cáo thống kê AI.':
    'Manage quizzes, host live game rooms, and view AI analytics reports.',
  'Tham Gia Trận Đấu': 'Join a Match',
  'Xem danh sách phòng online, tìm trận ngẫu nhiên, tạo phòng hoặc nhập mã PIN.':
    'Browse online lobbies, find a random match, create a room, or enter a PIN.',
  'Vào sảnh phòng đấu →': 'Enter lobby →',
  'Soạn Quiz Mới': 'Create New Quiz',
  'Tạo câu hỏi thủ công hoặc sử dụng AI để sinh câu hỏi từ chủ đề hoặc tài liệu.':
    'Create questions manually or use AI to generate them from topics or documents.',
  'Bắt đầu soạn câu hỏi →': 'Start creating questions →',
  'Đã khóa (Chưa có quyền Host)': 'Locked (No Host permission)',
  'Quản Lý Quiz': 'Manage Quizzes',
  'Xem, tìm kiếm, chỉnh sửa và xóa các bộ đề trắc nghiệm của bạn.':
    'View, search, edit, and delete your quiz decks.',
  'Chọn Quiz để Host →': 'Select Quiz to Host →',
  'Lịch Sử Trận Đấu': 'Match History',
  'ADMIN PANEL': 'ADMIN PANEL',

  // Settings Page
  'Giao diện': 'Appearance',
  'Chế độ Sáng / Tối': 'Light / Dark Mode',
  'Chuyển sang Dark Mode': 'Switch to Dark Mode',
  'Chuyển sang Light Mode': 'Switch to Light Mode',
  'Phông chữ': 'Font Family',
  'Chọn phông chữ hiển thị cho toàn bộ trang web': 'Choose the display font for the entire website',
  'Quicksand (Mặc định)': 'Quicksand (Default)',
  'Ngôn ngữ (Language)': 'Language (Ngôn ngữ)',
  'Hiện tại: Tiếng Việt (Mặc định)': 'Current: Tiếng Việt (Default)',
  'Thông báo': 'Notifications',
  'Gửi báo cáo về email sau mỗi trận đấu': 'Email report after every match',
  'Nhận bản tóm tắt kết quả về': 'Receive a summary report at',
  'khi trận đấu kết thúc.': 'when the match ends.',
  'Tài khoản': 'Account',
  'Bạn có chắc chắn muốn đăng xuất khỏi tài khoản QuizArena?':
    'Are you sure you want to log out of QuizArena?',
  'Đã bật gửi báo cáo kết quả về email sau mỗi trận đấu.':
    'Email game reports enabled.',
  'Đã tắt gửi báo cáo kết quả về email.': 'Email game reports disabled.',
  'Không thể lưu cài đặt. Vui lòng thử lại.': 'Could not save settings. Please try again.',

  // Quizzes List
  'Thư Viện Quiz': 'Quiz Library',
  'Quản lý & Soạn thảo': 'Manage & Edit',
  'Sinh bằng AI': 'Generate with AI',
  'Soạn Mới': 'New Quiz',
  'Kho Quiz Public': 'Public Quizzes',
  'Mới nhất': 'Newest',
  'Cũ nhất': 'Oldest',
  'Nhiều tim nhất': 'Most liked',
  'Tìm kiếm bộ quiz của bạn...': 'Search your quizzes...',
  'Đã Xuất Bản': 'Published',
  'Bản Nháp': 'Draft',
  'Xóa bộ quiz': 'Delete Quiz',
  'Tạo thủ công': 'Create Manually',
  'Chưa có mô tả chi tiết cho bộ câu hỏi này.': 'No detailed description for this quiz yet.',

  // Create Room & Lobby
  'Phòng Đấu Trực Tuyến': 'Online Game Lobbies',
  'Nhập mã PIN': 'Enter PIN',
  'Tạo phòng': 'Create Room',
  'Tạo phòng ngay': 'Create Room Now',
  'Tìm kiếm tên phòng đấu...': 'Search room name...',
  'Tìm trận random': 'Random Match',
  'Đang tải danh sách phòng đấu...': 'Loading game lobbies...',
  'Chưa có phòng online nào đang chờ': 'No online rooms waiting right now',
  'Hãy tạo phòng mới hoặc nhập mã PIN để tham gia phòng riêng tư.':
    'Create a new room or enter a PIN to join a private room.',
  'Chọn Quiz Để Tạo Phòng': 'Select Quiz to Create Room',
  'Đang tải bộ quiz của bạn...': 'Loading your quizzes...',
  'Chưa có bộ quiz nào đã xuất bản': 'No published quizzes yet',
  'Bạn cần có ít nhất 1 bộ quiz đã xuất bản (và có câu hỏi) để mở phòng đấu.':
    'You need at least 1 published quiz with questions to open a room.',
  'Tìm kiếm bộ quiz để tạo phòng...': 'Search quizzes to create a room...',
  'Mở Online': 'Open Online',
  'Mở Private': 'Open Private',
  'Tạo phòng Online': 'Create Online Room',
  'Tạo phòng Private': 'Create Private Room',
  'Tên phòng': 'Room Name',
  'Nhập tên phòng đấu...': 'Enter room name...',
  'Mật khẩu phòng': 'Room Password',
  'Nhập mật khẩu cho phòng private...': 'Enter password for private room...',
  'Dùng tên tài khoản': 'Use account name',
  'Nhập tên khác': 'Enter custom name',
  'Tự đặt biệt danh': 'Custom nickname',
  'Biệt danh (2–20 ký tự)': 'Nickname (2–20 chars)',

  // Join Page
  'Vào Trận Đấu': 'Join Match',
  'Nhập mã PIN hiển thị trên màn hình của Host để bắt đầu.':
    'Enter the PIN shown on the Host screen to begin.',
  'Mã PIN (6 số)': 'PIN Code (6 digits)',
  'Biệt danh của bạn': 'Your Nickname',
  'Tên hiển thị trong trận': 'Display name in match',
  'Tham Gia Ngay': 'Join Now',
  'Phòng cần mật khẩu': 'Password Required',
  'Nhập mật khẩu phòng...': 'Enter room password...',

  //play
  'Đã Vào Phòng Đấu!': 'Entered Game Room!',
  'Hãy chú ý màn hình máy chiếu của Host. Trận đấu sắp bắt đầu!':
    'Pay attention to the Host screen. The match is about to begin!',
  'Đã kết nối phòng đấu trực tiếp': 'Connected to live game room',
  'Thoát phòng chờ': 'Leave Lobby',
  'điểm': 'points',

  //host
  'MÃ PIN:': 'PIN:',
  'Rời phòng': 'Leave Room',
  'người chơi': 'player(s)',
  'Quét QR hoặc truy cập': 'Scan QR or use link',
  'Nhập PIN:': 'Enter PIN:',
  'Đấu Thủ Đã Tham Gia': 'Opponent(s) Joined',
  'Bắt đầu trận đấu': 'Start Game',
  'Chạm để kick người chơi': 'Click to kick player',
  'Đang đợi người chơi quét mã...': 'Waiting for players',

  // Host & Player Game
  'Đã Bị Loại': 'Kicked',
  'Trở về màn hình tham gia': 'Back to Join Screen',
  '✓ Đã ghi nhận câu trả lời! Đang chờ đối thủ nộp bài...':
    '✓ Answer recorded! Waiting for other players...',
  'Câu Tiếp Theo': 'Next Question',
  'Kết thúc': 'End Game',
  'Đã tạm dừng tự động chuyển câu': 'Auto-advance paused',
  'Phân Bổ Câu Trả Lời': 'Answer Distribution',
  'Giải thích:': 'Explanation:',
  'Kết quả câu': 'Question Result',
  'KẾT QUẢ CÂU': 'QUESTION RESULT',
  'BẢNG VINH DANH': 'LEADERBOARD',
  'Top các chiến binh xuất sắc nhất': 'Top players',
  'Xem Báo Cáo Phân Tích Lớp Học': 'View Class Analysis Report',
  'Về Quản Lý Quiz': 'Back to Quiz Management',
  'Câu': 'Question',

  'Chính Xác': 'Correct',
  'Chưa Đúng': 'Incorrect',
  'Cố gắng ở câu kế tiếp nhé!': 'Try again on the next question!',
  'Thứ hạng': 'Rank',
  'Chuỗi đúng': 'Correct Streak',
  'Trận Đấu Kết Thúc': 'Match Ended',
  'Bạn đã hoàn thành xuất sắc bài thi!': 'You have completed the test excellently!',
  'Thứ Hạng Chung Cuộc': 'Overall Rank',
  'THỨ HẠNG CHUNG CUỘC': 'OVERALL RANK',
  'Tổng điểm': 'Total Score',
  'Tổng điểm:': 'Total Score:',
  'Xem Báo Cáo & Nhận Xét Cá Nhân': 'View Report & Personal Feedback',
  'Chơi Trận Khác (Nhập PIN)': 'Play Another Match (Enter PIN)',
  'Xuất sắc': 'Excellent',
  'Khá giỏi': 'Good',
  'Cần nỗ lực hơn': 'Need to study more',
  'Lời Khuyên Ôn Tập Dành Cho Bạn': 'Advice for you',
  'Các chủ đề trả lời chưa chính xác:': 'Topics with incorrect answers:',
  'Mức Độ Nắm Bắt Kiến Thức Theo Chủ Đề': 'Topic-Based Knowledge Level',
  'Nhận Định Tổng Thể Từ Trợ Lý AI': 'Overall AI Summary',
  'Đã thành thạo': 'Mastered',
  'Cần ôn tập': 'Need to study more',
  'Đang yếu': 'Weak',

  //game report
  'Hoàn chỉnh': 'Completed',
  'Mã trận:': 'Match ID:',
  'Nhận xét cá nhân hóa (0-AI Engine)': 'Personal feedback (0-AI Engine)',
  'Chào,': 'Hi,',
  'Xuất sắc! Bạn đã nắm rất vững hầu hết các nội dung trọng tâm của bài thi.': 'Excellent! You have mastered most of the key content',
  'Đã gửi yêu cầu phân tích lại AI thành công!': 'Request for AI re-analysis submitted successfully!',
  'Không thể thử lại phân tích AI lúc này.': 'The AI analysis cannot be retried at this time.',
  'Đang tổng hợp báo cáo trận đấu...': 'Compiling match report...',
  'Hệ thống đang đối soát dữ liệu và phân tích chỉ số học tập.': 'The system is reconciling data and analyzing learning metrics.',
  'Không tìm thấy báo cáo': 'No report found',
  'Báo cáo chưa được khởi tạo hoặc trận đấu chưa kết thúc hoàn toàn.': 'The report has not been generated, or the match has not yet ended.',
  'Quay lại lịch sử': 'Back to history',
  'Thử lại phân tích AI': 'Retry AI analysis',
  'Chế độ phân tích dự phòng (Degraded):': 'Degraded analysis mode:',
  'Cổng AI Gemini tạm thời bận hoặc gặp lỗi mạng. Toàn bộ số liệu thống kê lớp học, câu hỏi, phân bố lựa chọn và điểm số vẫn chính xác tuyệt đối 100%.':
    'The Gemini AI portal is temporarily busy or experiencing a network error. All class statistics, questions, response distributions, and scores remain 100% accurate.',
  'Khá tốt! Bạn đã đạt yêu cầu cơ bản nhưng cần lưu ý thêm một số chủ đề hay nhầm lẫn.': 'Pretty good! You\'ve met the basic requirements, but watch out for a few commonly confused topics.',


  // History & Report
  // History Page
  'Theo dõi tiến độ học tập và các trận đấu đã hoàn tất':
    'Track your learning progress and completed matches',
  'Quản lý Quiz': 'Manage Quizzes',
  'Biệt danh:': 'Nickname:',
  'Điểm:': 'Score:',
  'Xem kết quả': 'View results',
  'Nhận xét AI →': 'AI Feedback →',
  'Trận đã tham gia': 'Played Games',
  'Trận đã làm Host': 'Hosted Games',
  'Báo Cáo Trận Đấu': 'Game Report',
  'Kết Quả Của Bạn': 'Your Result',
  'Báo Cáo Toàn Trận': 'Full Match Report',
  'Chi Tiết Phân Bố Trả Lời Từng Câu Hỏi': 'Answer Distribution by Question',
  'TỔNG ĐIỂM': 'TOTAL SCORE',
  'Số câu đúng': 'Correct Answers',
  'Tỷ lệ chính xác': 'Accuracy',
  'Đánh giá chung': 'Overall Rating',
  'Vào phòng đấu khác': 'Join Another Room',
  'Xem kết quả trận đấu': 'View Match Results',
  'Game': 'Game',
  'Đáp án đúng': 'Correct Answer',

  // AI Generate Modal
  // Public Quizzes Modal
  'Các bộ Quiz công khai từ người dùng khác. Bấm + để thêm về thư viện của bạn.':
    'Public quizzes shared by other users. Click + to add to your library.',
  'Tìm theo tên hoặc mô tả bộ quiz...': 'Search by quiz title or description...',

  // AI Generate Modal
  'Điền chủ đề muốn tạo quiz từ AI (VD: Tôi muốn bộ quiz có chủ đề liên quan đến lịch sử triều đại thời Lê Sơ)':
    'Enter a topic to generate a quiz with AI (e.g., World geography and capitals)',
  'SỐ LƯỢNG CÂU:': 'QUESTIONS:',
  'Số lượng câu:': 'Questions:',
  'ĐỘ KHÓ': 'DIFFICULTY',
  'Độ khó': 'Difficulty',
  'Trung bình (Hiểu & Vận dụng)': 'Medium (Understand & Apply)',
  'Dễ (Nhận biết)': 'Easy (Recall & Understand)',
  'Khó (Phân tích chuyên sâu)': 'Hard (Analyze & Apply)',
  'NGÔN NGỮ': 'LANGUAGE',
  'Ngôn ngữ': 'Language',
  'Hủy bỏ': 'Cancel',

  // Admin Page
  'Quản Trị Hệ Thống': 'System Administration',
  'Trận Đang Chạy': 'Active Games',
  'Kết Nối WebSocket': 'WebSocket Connections',
  'Thời gian thực qua Nginx': 'Real-time via Nginx',
  'Tổng Người Dùng': 'Total Users',
  'Host & Players đã đăng ký': 'Registered Hosts & Players',
  'Tổng Bộ Quiz': 'Total Quizzes',
  'Kho nội dung câu hỏi': 'Question library',
  'Người dùng': 'Users',
  'Vai trò': 'Role',
  'Trạng thái': 'Status',
  'Thao tác': 'Actions',
  'Tên Quiz': 'Quiz Name',
  'Lượt chơi': 'Plays',
  'Kiểm duyệt': 'Moderation',
  'Thời gian': 'Time',
  'Hành động': 'Action',
  'Đối tượng': 'Target',
  'Chi tiết': 'Details',
  'Tìm email hoặc biệt danh...': 'Search email or nickname...',
  'VD: Vi phạm bản quyền, ngôn từ không phù hợp...':
    'e.g. Copyright violation, inappropriate language...',

  // Dashboard
  'Trạng Thái An Ninh Phiên Làm Việc': 'Session Security Status',
  'Vị trí Access Token': 'Access Token Location',
  'In-Memory Only (An Toàn)': 'In-Memory Only (Secure)',
  'Cơ chế Refresh Token': 'Refresh Token Mechanism',
  'Vai trò hệ thống': 'System Role',
  'Tham gia trận đấu bằng mã PIN': 'Join match with PIN',
  'Trang Quản trị Hệ thống': 'System Admin Panel',

  // Game Report Page
  'Số người tham gia': 'Participants',
  'Điểm trung bình': 'Average Score',
  'Tỷ lệ trả lời đúng': 'Accuracy Rate',
  'Tổng số câu hỏi': 'Total Questions',
  'Chưa có tóm tắt chi tiết.': 'No detailed summary available yet.',
  'Chưa ghi nhận điểm mạnh đặc thù.': 'No specific strengths recorded yet.',
  'Lớp học không có điểm yếu nghiêm trọng.': 'No critical weaknesses found.',
  'Chủ đề': 'Topic',
  'Số câu': 'Questions',
  'Tỷ lệ đúng': 'Accuracy',
  'Mức độ': 'Level',
  'Đúng:': 'Correct:',

  // History Page
  'Đang tải thông tin phiên...': 'Loading session...',
  'Lịch Sử': 'History',
  'Đang tải lịch sử thi đấu...': 'Loading match history...',
  'Không thể tải lịch sử tham gia. Vui lòng thử lại sau.':
    'Could not load played history. Please try again later.',
  'Chưa có trận đấu nào': 'No matches yet',
  'Đang tải danh sách trận tổ chức...': 'Loading hosted games...',
  'Không thể tải danh sách trận Host (yêu cầu quyền Host). Vui lòng kiểm tra lại tài khoản.':
    'Could not load hosted games (Host role required). Please check your account.',
  'Chưa tổ chức trận nào': 'No hosted games yet',
  'Sắp xếp:': 'Sort:',
  'Điểm số giảm dần': 'Highest score first',
  'Streak giảm dần': 'Highest streak first',
  'Đang tải bảng kết quả...': 'Loading results...',
  'Không thể tải kết quả trận đấu này.': 'Could not load results for this match.',
  'Không có dữ liệu người chơi trong trận đấu này.': 'No player data for this match.',
  'Xem Báo Cáo Chi Tiết AI': 'View Detailed AI Report',
  'Xem báo cáo phân tích lớp học (AI)': 'View class analytics report (AI)',

  // Host & Player Game
  'Kết Quả Trận Đấu': 'Match Results',
  'Tổng số:': 'Total:',
  'Hạng /': 'Rank /',
  'Đấu Thủ Đã Tham Gia (': 'Players Joined (',
  'Bắt Đầu': 'Start',
  'Bắt Đầu Trận Đấu': 'Start Match',
  'Tiếp theo': 'Next',
  'Bế Mạc': 'Finish',
  'Xem Xếp Hạng & Bế Mạc': 'View Standings & Finish',
  'Rời phòng và quay về Quản lý Quiz': 'Leave room and return',
  'Kết thúc trận sớm': 'End match early',
  'Toàn màn hình': 'Fullscreen',
  'CHÍNH XÁC! 🎉': 'CORRECT! 🎉',
  'CHƯA ĐÚNG 😢': 'INCORRECT 😢',

  // Auth / Landing / Lobby / Join
  'Dành cho Host': 'For Hosts',
  'Làm mới danh sách phòng': 'Refresh room list',
  'VD: Siêu Trí Tuệ': 'e.g. BrainMaster',
  'Đăng Nhập Host': 'Host Login',
  '(Mã đã hết hạn, vui lòng đăng nhập lại)': '(Code expired, please log in again)',
  'Đang xác thực...': 'Verifying...',
  'hoặc đăng nhập nhanh': 'or quick sign in',
  'hoặc': 'or',
  'Tạo Tài Khoản': 'Create Account',
  'Đăng ký tài khoản': 'Sign up',
  'Thầy Hưng / QuizMaster': 'John / QuizMaster',

  // Quiz Editor & Quiz List
  'Đang tải bộ câu hỏi...': 'Loading quiz...',
  'Thêm lựa chọn': 'Add option',
  'Xuất bản': 'Publish',
  'Thêm câu hỏi mới': 'Add new question',
  'Xóa câu hỏi này': 'Delete this question',
  'Nhập nội dung câu hỏi trắc nghiệm...': 'Enter question content...',
  'VD: Thời Lý - Trần': 'e.g. World Geography',
  'Xóa lựa chọn này': 'Delete this option',
  'Giải thích ngắn gọn lý do tại sao phương án này là đúng...':
    'Briefly explain why this option is correct...',
  'Bạn không có quyền để tạo quiz hoặc mở phòng đấu.':
    'You do not have permission to create quizzes or host games.',
  'Đang tải danh sách Quiz...': 'Loading quizzes...',
  'Trống không': 'Empty',
  'Đang tải danh sách Quiz Public...': 'Loading public quizzes...',
  'Chưa có bộ Quiz Public nào khác': 'No other public quizzes yet',
  'Soạn mới': 'New Quiz',
  'Bấm để xem đầy đủ tên và mô tả': 'Click to view full title and description',
  'Thích bộ quiz này': 'Like this quiz',
  'Xóa tệp PDF': 'Remove PDF file',
  'Chọn tệp tài liệu (PDF, DOC, DOCX, TXT) nếu không muốn nhập chủ đề':
    'Choose a document (PDF, DOC, DOCX, TXT) instead of entering a topic',

  // Quiz Editor split JSX nodes
  'CÂU HỎI (': 'QUESTIONS (',
  'Câu hỏi (': 'Questions (',

  // Settings split/dynamic
  'Hiện tại:': 'Current:',
  'Chế độ Sáng (Light Mode)': 'Light Mode',
  'Chế độ Tối (Dark Mode)': 'Dark Mode',

  'Sinh Câu Hỏi Bằng AI': 'Generate Questions with AI',
  'Tải lên tài liệu giáo trình, slide bài giảng để AI tự động trích xuất câu hỏi.':
    'Upload textbooks or lecture slides to automatically extract questions with AI.',
  'Chọn tất cả': 'Select all',
  'Bỏ chọn': 'Deselect all',
  'Bắt đầu sinh câu hỏi': 'Start Generating',
  'Đang sinh câu hỏi...': 'Generating questions...',
  '← Sinh lại từ tệp khác': '← Regenerate from another file',
  'Ngôn ngữ đánh giá trong báo cáo AI': 'AI Report Language',
  'Đánh giá AI và email báo cáo sẽ dùng Tiếng Anh (English).': 'AI evaluation and report emails will be in English.',
  'Đánh giá AI và email báo cáo sẽ dùng Tiếng Việt.': 'AI evaluation and report emails will be in Vietnamese',

  // History Search / Filter / Load more
  'Tìm theo tên quiz hoặc biệt danh...': 'Search by quiz title or nickname...',
  'Tìm theo tên quiz hoặc mã PIN...': 'Search by quiz title or PIN...',
  'Tất cả thứ hạng': 'All ranks',
  'Hạng khác': 'Other ranks',
  'Tất cả trạng thái': 'All statuses',

  // Change Password
  'Đổi mật khẩu': 'Change Password',
  'Mật khẩu phải dài ít nhất 8 ký tự, bao gồm chữ cái và ít nhất 1 chữ số.': 'Password must be at least 8 characters with letters and at least 1 number.',
  'Mật khẩu hiện tại': 'Current password',
  'Mật khẩu mới': 'New password',
  'Xác nhận mật khẩu mới': 'Confirm new password',
  'Cập nhật mật khẩu': 'Update Password',
  'Đang cập nhật...': 'Updating...',
  'Đổi mật khẩu thành công!': 'Password updated successfully!',
  'Vui lòng nhập mật khẩu hiện tại.': 'Please enter your current password.',
  'Mật khẩu mới phải dài ít nhất 8 ký tự và có ít nhất 1 chữ cái và 1 chữ số.': 'New password must be at least 8 characters with at least 1 letter and 1 number.',
  'Xác nhận mật khẩu mới không khớp.': 'New password confirmation does not match.',
  'Đổi mật khẩu thất bại. Vui lòng kiểm tra mật khẩu hiện tại.': 'Failed to change password. Please check your current password.',

  // Admin Pagination
  'Trước': 'Previous',
  'Sau': 'Next',
  'người dùng': 'users',
  'nhật ký': 'logs',

  // Lobby & In-game Top 10 & Sticker Chat
  'Người chơi trong phòng': 'Players in room',
  'Đang cập nhật danh sách người chơi...': 'Updating player list...',
  'Top 10 Người Chơi': 'Top 10 Players',
  'Bảng xếp hạng Top 10': 'Top 10 Leaderboard',
  'Chưa có dữ liệu điểm số.': 'No score data yet.',
  'Gửi Sticker': 'Send Sticker',
  'Mỗi 20s / lần': 'Once per 20s',
  'đã gửi sticker': 'sent a sticker',
  'Chat Sticker': 'Sticker Chat',

  // Quiz Editor
  'Lưu nháp': 'Save Draft',
  'Xuất Bản': 'Publish',
  'Thêm từ AI': 'Add from AI',
  'Các phương án lựa chọn (Tích chọn đáp án đúng)': 'Answer options (Check the correct answer)',
  'Không công khai (Chỉ ai có link)': 'Unlisted (Anyone with link)',
  'Công khai (Mọi người có thể tìm thấy)': 'Public (Visible to everyone)',
  'Riêng tư': 'Private',

  // Auth
  'Đã có tài khoản?': 'Already have an account?',
  'Đăng ký ngay': 'Sign up now',
  'Đăng nhập ngay': 'Sign in now',
};

const originalTextMap = new WeakMap<Text, string>();
const originalAttrMap = new WeakMap<Element, Record<string, string>>();
const ATTRS = ['placeholder', 'title', 'aria-label'] as const;

let currentLang: AppLanguage = 'vi';
let observer: MutationObserver | null = null;
let rafId: number | null = null;

function translateString(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (VI_TO_EN[trimmed]) {
    return raw.replace(trimmed, VI_TO_EN[trimmed]);
  }
  // Xử lý một số mẫu động phổ biến
  const autoNext = trimmed.match(/^Tự động chuyển câu tiếp theo sau (\d+)s$/);
  if (autoNext) return raw.replace(trimmed, `Auto-advancing to next question in ${autoNext[1]}s`);

  const qCount = trimmed.match(/^(\d+) câu hỏi$/);
  if (qCount) return raw.replace(trimmed, `${qCount[1]} questions`);

  const pCount = trimmed.match(/^(\d+) người chơi$/);
  if (pCount) return raw.replace(trimmed, `${pCount[1]} players`);

  const moreQuizzes = trimmed.match(/^Xem thêm \((\d+) bộ quiz còn lại\)$/);
  if (moreQuizzes) return raw.replace(trimmed, `Load more (${moreQuizzes[1]} quizzes remaining)`);

  const addAi = trimmed.match(/^Thêm (\d+) câu vào Quiz$/);
  if (addAi) return raw.replace(trimmed, `Add ${addAi[1]} questions to Quiz`);

  const voteCount = trimmed.match(/^(\d+) lượt$/);
  if (voteCount) return raw.replace(trimmed, `${voteCount[1]} votes`);

  const optLabel = trimmed.match(/^Đáp án ([A-Z])$/);
  if (optLabel) return raw.replace(trimmed, `Option ${optLabel[1]}`);

  const qHeader = trimmed.match(/^(?:CÂU HỎI|Câu hỏi) \((\d+)\)$/);
  if (qHeader) return raw.replace(trimmed, `QUESTIONS (${qHeader[1]})`);

  const qNum = trimmed.match(/^Câu (\d+)$/);
  if (qNum) return raw.replace(trimmed, `Question ${qNum[1]}`);

  const qContent = trimmed.match(/^(?:NỘI DUNG CÂU HỎI|Nội dung câu hỏi) (\d+)$/);
  if (qContent) return raw.replace(trimmed, `QUESTION ${qContent[1]} CONTENT`);

  const charCount = trimmed.match(/^(\d+) ký tự$/);
  if (charCount) return raw.replace(trimmed, `${charCount[1]} chars`);

  const correctOutOf = trimmed.match(/^Đúng (\d+)\/(\d+) câu$/);
  if (correctOutOf) {
    return raw.replace(trimmed, `${correctOutOf[1]}/${correctOutOf[2]} correct`);
  }

  const secCount = trimmed.match(/^(\d+) giây$/);
  if (secCount) return raw.replace(trimmed, `${secCount[1]} seconds`);

  const qShort = trimmed.match(/^(\d+) câu$/);
  if (qShort) return raw.replace(trimmed, `${qShort[1]} Qs`);

  const playedTab = trimmed.match(/^Trận Đã Tham Gia \((\d+)\)$/);
  if (playedTab) return raw.replace(trimmed, `Played Games (${playedTab[1]})`);

  const hostedTab = trimmed.match(/^Trận Đã Tổ Chức \(Host\) \((\d+)\)$/);
  if (hostedTab) return raw.replace(trimmed, `Hosted Games (${hostedTab[1]})`);

  const emailSummary = trimmed.match(
    /^Nhận bản tóm tắt kết quả về (.+) khi trận đấu kết thúc\.$/,
  );
  if (emailSummary) {
    return raw.replace(trimmed, `Receive a match summary at ${emailSummary[1]} when a game ends.`);
  }

  const ptsCount = trimmed.match(/^(\d+) điểm$/);
  if (ptsCount) return raw.replace(trimmed, `${ptsCount[1]} pts`);

  const welcome = trimmed.match(/^Chào mừng trở lại, (.+)! 👋$/);
  if (welcome) return raw.replace(trimmed, `Welcome back, ${welcome[1]}! 👋`);

  return null;
}

function processNode(root: Node): void {
  if (root.nodeType === Node.TEXT_NODE) {
    const node = root as Text;
    const parent = node.parentElement;
    if (!parent || parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE') return;
    if (parent.closest('[data-no-translate]')) return;

    if (currentLang === 'en') {
      const orig = originalTextMap.get(node) ?? node.nodeValue ?? '';
      const translated = translateString(orig);
      if (translated !== null && translated !== node.nodeValue) {
        if (!originalTextMap.has(node)) originalTextMap.set(node, orig);
        node.nodeValue = translated;
      }
    } else if (originalTextMap.has(node)) {
      node.nodeValue = originalTextMap.get(node)!;
      originalTextMap.delete(node);
    }
    return;
  }

  if (root.nodeType === Node.ELEMENT_NODE) {
    const el = root as Element;
    if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return;
    if (el.hasAttribute('data-no-translate')) return;

    for (const attr of ATTRS) {
      const val = el.getAttribute(attr);
      if (!val) continue;
      const saved = originalAttrMap.get(el) || {};
      if (currentLang === 'en') {
        const orig = saved[attr] ?? val;
        const translated = translateString(orig);
        if (translated !== null && translated !== val) {
          saved[attr] = orig;
          originalAttrMap.set(el, saved);
          el.setAttribute(attr, translated);
        }
      } else if (saved[attr] !== undefined) {
        el.setAttribute(attr, saved[attr]);
        delete saved[attr];
      }
    }
  }

  const children = root.childNodes;
  for (let i = 0; i < children.length; i++) {
    processNode(children[i]);
  }
}

function scheduleSweep(): void {
  if (rafId !== null) return;
  rafId = requestAnimationFrame(() => {
    rafId = null;
    if (document.body) {
      processNode(document.body);
    }
  });
}

export function applyAutoTranslate(lang: AppLanguage): void {
  currentLang = lang;
  if (document.body) {
    processNode(document.body);
  }
  if (!observer && typeof MutationObserver !== 'undefined' && document.body) {
    observer = new MutationObserver(() => {
      if (currentLang === 'en') {
        scheduleSweep();
      }
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }
}
