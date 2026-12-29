import { MenuCategory, MenuProduct, MenuTopping } from '../types';

export function createInitialMenuCategories(
  now: Date = new Date()
): MenuCategory[] {
  const iso = now.toISOString();
  return [
    {
      id: 'cat-coffee',
      name: 'COFFEE',
      description: 'Cà phê phin truyền thống, pha máy và dòng kem sáng tạo.',
      sortOrder: 1,
      createdAt: iso,
    },
    {
      id: 'cat-tea',
      name: 'TRÀ',
      description: 'Trà trái cây thanh mát và trà gừng nóng.',
      sortOrder: 2,
      createdAt: iso,
    },
    {
      id: 'cat-milktea',
      name: 'TRÀ SỮA',
      description: 'Các dòng trà sữa size M / L kèm topping đa dạng.',
      sortOrder: 3,
      createdAt: iso,
    },
    {
      id: 'cat-soda',
      name: 'SODA - NƯỚC ÉP',
      description: 'Soda trái cây tươi và nước ép nguyên chất.',
      sortOrder: 4,
      createdAt: iso,
    },
    {
      id: 'cat-matcha',
      name: 'MATCHA',
      description: 'Matcha Latte và các biến thể kem béo size M / L.',
      sortOrder: 5,
      createdAt: iso,
    },
    {
      id: 'cat-yogurt',
      name: 'SỮA CHUA',
      description: 'Sữa chua hũ và sữa chua kết hợp trái cây, hạt đác.',
      sortOrder: 6,
      createdAt: iso,
    },
    {
      id: 'cat-softdrink',
      name: 'NƯỚC NGỌT',
      description: 'Nước giải khát đóng lon/chai phục vụ lạnh.',
      sortOrder: 7,
      createdAt: iso,
    },
    {
      id: 'cat-lamti',
      name: 'LÀM TÍ',
      description: 'Danh mục dành cho quản trị viên tự bổ sung sản phẩm sau.',
      sortOrder: 8,
      createdAt: iso,
    },
  ];
}

export function createInitialMenuToppings(now: Date = new Date()): MenuTopping[] {
  const iso = now.toISOString();
  return [
    {
      id: 'top-tran-chau-den',
      name: 'Trân châu đen',
      price: 5000,
      isAvailable: true,
      updatedAt: iso,
    },
    {
      id: 'top-kem-muoi',
      name: 'Kem muối',
      price: 7000,
      isAvailable: true,
      updatedAt: iso,
    },
    {
      id: 'top-kem-trung',
      name: 'Kem trứng',
      price: 10000,
      isAvailable: true,
      updatedAt: iso,
    },
    {
      id: 'top-macchiato',
      name: 'Kem Macchiato',
      price: 8000,
      isAvailable: true,
      updatedAt: iso,
    },
    {
      id: 'top-thach-dao',
      name: 'Thạch đào',
      price: 6000,
      isAvailable: true,
      updatedAt: iso,
    },
    {
      id: 'top-hat-dac',
      name: 'Hạt đác rim',
      price: 8000,
      isAvailable: true,
      updatedAt: iso,
    },
  ];
}

export function createInitialMenuProducts(now: Date = new Date()): MenuProduct[] {
  const iso = now.toISOString();

  const single = (
    idx: number,
    code: string,
    name: string,
    categoryId: string,
    price: number,
    toppingIds: string[] = []
  ): MenuProduct => ({
    id: `prd-${String(idx).padStart(3, '0')}`,
    code,
    name,
    categoryId,
    hasSizes: false,
    price,
    isHidden: false,
    toppingIds,
    updatedAt: iso,
  });

  const sized = (
    idx: number,
    code: string,
    name: string,
    categoryId: string,
    priceM: number,
    priceL: number,
    toppingIds: string[] = []
  ): MenuProduct => ({
    id: `prd-${String(idx).padStart(3, '0')}`,
    code,
    name,
    categoryId,
    hasSizes: true,
    priceM,
    priceL,
    isHidden: false,
    toppingIds,
    updatedAt: iso,
  });

  const milkTeaToppings = [
    'top-tran-chau-den',
    'top-kem-muoi',
    'top-kem-trung',
    'top-macchiato',
  ];
  const teaToppings = ['top-thach-dao', 'top-hat-dac'];
  const coffeeToppings = ['top-kem-muoi', 'top-kem-trung'];
  const matchaToppings = ['top-tran-chau-den', 'top-macchiato', 'top-kem-trung'];

  return [
    // COFFEE (10)
    single(1, 'CF-01', 'Cà phê đen', 'cat-coffee', 15000, coffeeToppings),
    single(2, 'CF-02', 'Cà phê sữa', 'cat-coffee', 15000, coffeeToppings),
    single(3, 'CF-03', 'Cà phê sữa đá Sài Gòn', 'cat-coffee', 18000, coffeeToppings),
    single(4, 'CF-04', 'Cà phê kem muối', 'cat-coffee', 20000, ['top-kem-muoi']),
    single(5, 'CF-05', 'Cà phê kem trứng', 'cat-coffee', 25000, ['top-kem-trung']),
    single(6, 'CF-06', 'Cà phê latte kem caramel muối', 'cat-coffee', 25000, ['top-kem-muoi']),
    single(7, 'CF-07', 'Cacao', 'cat-coffee', 20000, coffeeToppings),
    single(8, 'CF-08', 'Cacao latte kem dẻo', 'cat-coffee', 25000, ['top-kem-muoi']),
    single(9, 'CF-09', 'Cacao latte kem trứng', 'cat-coffee', 28000, ['top-kem-trung']),
    single(10, 'CF-10', 'Bạc xỉu', 'cat-coffee', 20000, coffeeToppings),

    // TRÀ (7)
    single(11, 'TR-01', 'Trà gừng nóng', 'cat-tea', 17000),
    single(12, 'TR-02', 'Trà Lipton chanh xí muội', 'cat-tea', 25000, teaToppings),
    single(13, 'TR-03', 'Trà đào', 'cat-tea', 25000, teaToppings),
    single(14, 'TR-04', 'Trà đào cam sả', 'cat-tea', 30000, teaToppings),
    single(15, 'TR-05', 'Trà vải', 'cat-tea', 25000, teaToppings),
    single(16, 'TR-06', 'Trà dâu', 'cat-tea', 25000, teaToppings),
    single(17, 'TR-07', 'Trà ổi', 'cat-tea', 25000, teaToppings),

    // TRÀ SỮA (8) - Size M / L
    sized(18, 'TS-01', 'Trà sữa truyền thống', 'cat-milktea', 20000, 25000, milkTeaToppings),
    sized(19, 'TS-02', 'Trà sữa Thái xanh', 'cat-milktea', 20000, 25000, milkTeaToppings),
    sized(20, 'TS-03', 'Trà sữa Thái đỏ', 'cat-milktea', 20000, 25000, milkTeaToppings),
    sized(21, 'TS-04', 'Trà sữa khoai môn', 'cat-milktea', 20000, 25000, milkTeaToppings),
    sized(22, 'TS-05', 'Trà sữa chocolate', 'cat-milktea', 20000, 25000, milkTeaToppings),
    sized(23, 'TS-06', 'Sữa tươi trân châu đen', 'cat-milktea', 20000, 25000, milkTeaToppings),
    sized(24, 'TS-07', 'Trà sữa kem Macchiato', 'cat-milktea', 25000, 30000, milkTeaToppings),
    sized(25, 'TS-08', 'Trà sữa kem trứng', 'cat-milktea', 28000, 35000, milkTeaToppings),

    // SODA - NƯỚC ÉP (6)
    single(26, 'SD-01', 'Soda Blue', 'cat-soda', 20000, ['top-hat-dac']),
    single(27, 'SD-02', 'Soda Xoài', 'cat-soda', 20000, ['top-hat-dac']),
    single(28, 'SD-03', 'Soda Dâu', 'cat-soda', 20000, ['top-hat-dac']),
    single(29, 'SD-04', 'Soda Việt Quất', 'cat-soda', 20000, ['top-hat-dac']),
    single(30, 'SD-05', 'Nước ép cam', 'cat-soda', 25000),
    single(31, 'SD-06', 'Nước ép dứa', 'cat-soda', 25000),

    // MATCHA (3) - Size M / L
    sized(32, 'MC-01', 'Matcha Latte', 'cat-matcha', 23000, 25000, matchaToppings),
    sized(33, 'MC-02', 'Matcha Latte kem Macchiato', 'cat-matcha', 25000, 30000, matchaToppings),
    sized(34, 'MC-03', 'Matcha Latte kem trứng', 'cat-matcha', 28000, 35000, matchaToppings),

    // SỮA CHUA (3)
    single(35, 'SC-01', 'Sữa chua hũ', 'cat-yogurt', 15000),
    single(36, 'SC-02', 'Sữa chua mix vị trái cây', 'cat-yogurt', 25000, ['top-hat-dac']),
    single(37, 'SC-03', 'Sữa chua hạt đác', 'cat-yogurt', 25000, ['top-hat-dac']),

    // NƯỚC NGỌT (3)
    single(38, 'NN-01', 'Pepsi', 'cat-softdrink', 15000),
    single(39, 'NN-02', 'Sting dâu', 'cat-softdrink', 15000),
    single(40, 'NN-03', 'Red Bull', 'cat-softdrink', 20000),
  ];
}
