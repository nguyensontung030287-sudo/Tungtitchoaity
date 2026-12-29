import { NavigationItem } from '../types';

export const NAVIGATION_ITEMS: NavigationItem[] = [
  {
    id: 'dashboard',
    label: 'Tổng quan',
    shortLabel: 'Tổng quan',
    section: 'main',
    iconName: 'LayoutDashboard',
    phase: 1,
    summary: 'Theo dõi nhanh doanh thu, đơn hàng, chi phí và lợi nhuận tạm tính theo thời gian thực.',
    storageKey: 'drip_coffee_v1_orders',
    plannedFeatures: [],
  },
  {
    id: 'pos',
    label: 'Bán hàng POS',
    shortLabel: 'POS',
    section: 'main',
    iconName: 'ShoppingBag',
    phase: 2,
    summary: 'Quầy gọi món nhanh, chọn kích cỡ, topping, ghi chú pha chế và in hóa đơn tại quầy.',
    storageKey: 'drip_coffee_v1_orders',
    plannedFeatures: [
      {
        title: 'Màn hình gọi món cảm ứng',
        detail: 'Lọc nhanh theo nhóm đồ uống, tìm kiếm món và tùy chọn đá/đường/topping.',
      },
      {
        title: 'Gắn bàn hoặc bán mang đi',
        detail: 'Đồng bộ trạng thái bàn trống và chuyển tiếp yêu cầu sang quầy pha chế.',
      },
      {
        title: 'Thanh toán đa phương thức',
        detail: 'Ghi nhận tiền mặt, chuyển khoản VietQR hoặc thẻ và lưu thành giao dịch thật.',
      },
    ],
  },
  {
    id: 'tables',
    label: 'Quản lý bàn',
    shortLabel: 'Bàn',
    section: 'main',
    iconName: 'Armchair',
    phase: 2,
    summary: 'Sơ đồ khu vực ngồi trong nhà, sân vườn và theo dõi bàn trống, đang phục vụ hoặc đã đặt.',
    storageKey: 'drip_coffee_v1_tables',
    plannedFeatures: [
      {
        title: 'Sơ đồ bàn theo khu vực',
        detail: 'Phân tách rõ tầng trệt, ban công và phòng họp nhỏ.',
      },
      {
        title: 'Gộp bàn & chuyển bàn',
        detail: 'Hỗ trợ linh hoạt khi khách đổi chỗ ngồi hoặc đi theo nhóm lớn.',
      },
      {
        title: 'Thời gian phục vụ thực tế',
        detail: 'Hiển thị thời lượng khách đang ngồi và tổng tạm tính của từng bàn.',
      },
    ],
  },
  {
    id: 'menu',
    label: 'Thực đơn',
    shortLabel: 'Thực đơn',
    section: 'operations',
    iconName: 'Coffee',
    phase: 2,
    summary: 'Quản lý danh mục đồ uống, bánh ngọt, giá bán, công thức định lượng và trạng thái còn món.',
    storageKey: 'drip_coffee_v1_menu',
    plannedFeatures: [
      {
        title: 'Danh mục & biến thể món',
        detail: 'Quản lý size S/M/L, nóng/đá và giá vốn ước tính cho từng món.',
      },
      {
        title: 'Định lượng nguyên liệu (Recipe)',
        detail: 'Tự động liên kết trừ kho nguyên liệu khi hoàn tất một đơn hàng.',
      },
      {
        title: 'Bật/tắt món tạm hết',
        detail: 'Cập nhật tức thì lên màn hình POS mà không cần xóa dữ liệu món.',
      },
    ],
  },
  {
    id: 'orders',
    label: 'Đơn hàng',
    shortLabel: 'Đơn hàng',
    section: 'operations',
    iconName: 'ReceiptText',
    phase: 2,
    summary: 'Tra cứu toàn bộ lịch sử đơn hàng, lọc giao dịch thật với dữ liệu mẫu và xử lý hoàn/hủy.',
    storageKey: 'drip_coffee_v1_orders',
    plannedFeatures: [
      {
        title: 'Bộ lọc nâng cao',
        detail: 'Lọc theo khoảng ngày, phương thức thanh toán, trạng thái và nguồn dữ liệu.',
      },
      {
        title: 'Xem chi tiết & in lại hóa đơn',
        detail: 'Kiểm tra danh sách món, giảm giá, ghi chú và nhân viên phụ trách.',
      },
      {
        title: 'Xuất danh sách giao dịch',
        detail: 'Hỗ trợ xuất CSV/JSON phục vụ đối soát cuối ca.',
      },
    ],
  },
  {
    id: 'inventory',
    label: 'Kho nguyên liệu',
    shortLabel: 'Kho',
    section: 'operations',
    iconName: 'Boxes',
    phase: 3,
    summary: 'Kiểm soát tồn kho hạt cà phê, sữa tươi, syrup, ly cốc và cảnh báo sắp hết hàng.',
    storageKey: 'drip_coffee_v1_inventory',
    plannedFeatures: [
      {
        title: 'Định mức tồn kho tối thiểu',
        detail: 'Gửi thông báo tự động lên thanh header khi nguyên liệu dưới ngưỡng an toàn.',
      },
      {
        title: 'Kiểm kê cuối ngày',
        detail: 'Đối chiếu số lượng lý thuyết và thực tế để ghi nhận hao hụt pha chế.',
      },
      {
        title: 'Lịch sử biến động kho',
        detail: 'Theo dõi rõ từng lần nhập, xuất bán hàng hoặc điều chỉnh thủ công.',
      },
    ],
  },
  {
    id: 'imports',
    label: 'Nhập hàng',
    shortLabel: 'Nhập hàng',
    section: 'operations',
    iconName: 'Truck',
    phase: 3,
    summary: 'Quản lý phiếu nhập nguyên liệu, nhà cung cấp, đơn giá nhập và công nợ phải trả.',
    storageKey: 'drip_coffee_v1_imports',
    plannedFeatures: [
      {
        title: 'Tạo phiếu nhập kho',
        detail: 'Cộng trực tiếp số lượng vào kho và ghi nhận chi phí nhập hàng.',
      },
      {
        title: 'Danh bạ nhà cung cấp',
        detail: 'Lưu thông tin liên hệ xưởng rang, nhà phân phối sữa và bao bì.',
      },
      {
        title: 'Theo dõi công nợ nhập',
        detail: 'Quản lý các phiếu đã thanh toán và phiếu cần thanh toán định kỳ.',
      },
    ],
  },
  {
    id: 'expenses',
    label: 'Chi phí',
    shortLabel: 'Chi phí',
    section: 'operations',
    iconName: 'Wallet',
    phase: 3,
    summary: 'Ghi nhận chi phí mặt bằng, điện nước, marketing, bảo trì máy pha và chi lặt vặt.',
    storageKey: 'drip_coffee_v1_expenses',
    plannedFeatures: [
      {
        title: 'Phân loại nhóm chi phí',
        detail: 'Tách bạch nguyên liệu, vận hành, nhân sự và marketing để tính biên lợi nhuận.',
      },
      {
        title: 'Chi phí định kỳ hàng tháng',
        detail: 'Nhắc lịch thanh toán tiền thuê mặt bằng, internet và dịch vụ vệ sinh.',
      },
      {
        title: 'Đồng bộ lợi nhuận tạm tính',
        detail: 'Tự động phản ánh trực tiếp vào thẻ lợi nhuận trên trang Tổng quan.',
      },
    ],
  },
  {
    id: 'customers',
    label: 'Khách hàng',
    shortLabel: 'Khách hàng',
    section: 'people',
    iconName: 'Users',
    phase: 4,
    summary: 'Xây dựng hồ sơ khách quen, lịch sử đồ uống yêu thích và tích điểm thành viên.',
    storageKey: 'drip_coffee_v1_customers',
    plannedFeatures: [
      {
        title: 'Hồ sơ & thói quen dùng món',
        detail: 'Ghi chú khẩu vị riêng của khách thân thiết để cá nhân hóa phục vụ.',
      },
      {
        title: 'Tích điểm & hạng thành viên',
        detail: 'Quy đổi điểm thưởng theo tổng chi tiêu từ các giao dịch thật.',
      },
      {
        title: 'Ưu đãi sinh nhật & quay lại',
        detail: 'Theo dõi nhóm khách hàng thân thiết đóng góp doanh thu cao nhất.',
      },
    ],
  },
  {
    id: 'staff',
    label: 'Nhân viên',
    shortLabel: 'Nhân viên',
    section: 'people',
    iconName: 'UserCog',
    phase: 4,
    summary: 'Quản lý danh sách nhân sự, phân quyền theo vai trò, xếp ca làm việc và chấm công.',
    storageKey: 'drip_coffee_v1_staff',
    plannedFeatures: [
      {
        title: 'Phân quyền vai trò rõ ràng',
        detail: 'Thiết lập quyền truy cập cho Chủ quán, Quản lý, Thu ngân và Pha chế.',
      },
      {
        title: 'Lịch chia ca sáng/chiều/tối',
        detail: 'Hạn chế trùng ca và đảm bảo đủ nhân sự cho giờ cao điểm.',
      },
      {
        title: 'Tổng hợp giờ công & bảng lương',
        detail: 'Tính tạm ứng lương theo số giờ thực tế trong tháng.',
      },
    ],
  },
  {
    id: 'reports',
    label: 'Báo cáo',
    shortLabel: 'Báo cáo',
    section: 'people',
    iconName: 'BarChart3',
    phase: 4,
    summary: 'Phân tích chuyên sâu doanh thu, món bán chạy, khung giờ cao điểm và hiệu quả kinh doanh.',
    storageKey: 'drip_coffee_v1_orders',
    plannedFeatures: [
      {
        title: 'Báo cáo lãi lỗ (P&L)',
        detail: 'Đối chiếu doanh thu, giá vốn nguyên liệu và chi phí vận hành theo kỳ.',
      },
      {
        title: 'Xếp hạng món bán chạy',
        detail: 'Nhận diện đồ uống tạo biên lợi nhuận tốt nhất để tối ưu thực đơn.',
      },
      {
        title: 'Phân tích khung giờ vàng',
        detail: 'Theo dõi lượng đơn theo từng giờ trong ngày để bố trí nhân sự hợp lý.',
      },
    ],
  },
  {
    id: 'settings',
    label: 'Cài đặt',
    shortLabel: 'Cài đặt',
    section: 'system',
    iconName: 'Settings',
    phase: 1,
    summary: 'Tùy chỉnh thông tin quán, giao diện sáng/tối, quản lý dữ liệu mẫu và sao lưu LocalStorage.',
    storageKey: 'drip_coffee_v1_settings',
    plannedFeatures: [],
  },
];

export const NAV_SECTION_LABELS: Record<NavigationItem['section'], string> = {
  main: 'Điều hành',
  operations: 'Vận hành quán',
  people: 'Khách & Nhân sự',
  system: 'Hệ thống',
};
