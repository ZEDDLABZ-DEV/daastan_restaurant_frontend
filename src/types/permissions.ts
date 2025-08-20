// Permission types for the restaurant management system
export enum Permission {
  // User Management
  USER_CREATE = 'user:create',
  USER_READ = 'user:read',
  USER_UPDATE = 'user:update',
  USER_DELETE = 'user:delete',
  USER_ROLE_MANAGE = 'user:role_manage',
  
  // Menu Management
  MENU_CREATE = 'menu:create',
  MENU_READ = 'menu:read',
  MENU_UPDATE = 'menu:update',
  MENU_DELETE = 'menu:delete',
  MENU_ITEMS_MANAGE = 'menu:items_manage',
  
  // Category Management
  CATEGORY_CREATE = 'category:create',
  CATEGORY_READ = 'category:read',
  CATEGORY_UPDATE = 'category:update',
  CATEGORY_DELETE = 'category:delete',
  
  // Item Management
  ITEM_CREATE = 'item:create',
  ITEM_READ = 'item:read',
  ITEM_UPDATE = 'item:update',
  ITEM_DELETE = 'item:delete',
  ITEM_AVAILABILITY_TOGGLE = 'item:availability_toggle',
  
  // Table Management
  TABLE_CREATE = 'table:create',
  TABLE_READ = 'table:read',
  TABLE_UPDATE = 'table:update',
  TABLE_DELETE = 'table:delete',
  TABLE_QR_GENERATE = 'table:qr_generate',
  
  // Order Management
  ORDER_CREATE = 'order:create',
  ORDER_READ = 'order:read',
  ORDER_UPDATE = 'order:update',
  ORDER_DELETE = 'order:delete',
  ORDER_STATUS_UPDATE = 'order:status_update',
  ORDER_COMPLETE = 'order:complete',
  
  // POS Operations
  POS_ACCESS = 'pos:access',
  POS_ORDER_CREATE = 'pos:order_create',
  POS_PAYMENT_PROCESS = 'pos:payment_process',
  POS_DISCOUNT_APPLY = 'pos:discount_apply',
  POS_RECEIPT_PRINT = 'pos:receipt_print',
  
  // Kitchen Operations
  KITCHEN_ACCESS = 'kitchen:access',
  KITCHEN_ORDER_VIEW = 'kitchen:order_view',
  KITCHEN_ORDER_STATUS_UPDATE = 'kitchen:order_status_update',
  KITCHEN_KOT_MANAGE = 'kitchen:kot_manage',
  
  // Waiter Operations
  WAITER_ACCESS = 'waiter:access',
  WAITER_ORDER_VIEW = 'waiter:order_view',
  WAITER_ORDER_STATUS_UPDATE = 'waiter:order_status_update',
  WAITER_TABLE_MANAGE = 'waiter:table_manage',
  
  // Room Management
  ROOM_CREATE = 'room:create',
  ROOM_READ = 'room:read',
  ROOM_UPDATE = 'room:update',
  ROOM_DELETE = 'room:delete',
  ROOM_BOOKING_MANAGE = 'room:booking_manage',
  
  // Banquet Management
  BANQUET_ACCESS = 'banquet:access',
  BANQUET_HALL_MANAGE = 'banquet:hall_manage',
  BANQUET_BOOKING_MANAGE = 'banquet:booking_manage',
  
  // Shift Management
  SHIFT_ACCESS = 'shift:access',
  SHIFT_START = 'shift:start',
  SHIFT_END = 'shift:end',
  SHIFT_MANAGE = 'shift:manage',
  
  // Reports & Analytics
  REPORTS_ACCESS = 'reports:access',
  REPORTS_SALES = 'reports:sales',
  REPORTS_INVENTORY = 'reports:inventory',
  REPORTS_USER_ACTIVITY = 'reports:user_activity',
  
  // System Settings
  SETTINGS_ACCESS = 'settings:access',
  SETTINGS_SYSTEM = 'settings:system',
  SETTINGS_BILLING = 'settings:billing',
  
  // Cart Operations
  CART_ACCESS = 'cart:access',
  CART_ADD_ITEM = 'cart:add_item',
  CART_UPDATE_ITEM = 'cart:update_item',
  CART_REMOVE_ITEM = 'cart:remove_item',
  CART_PLACE_ORDER = 'cart:place_order',
}

// Permission groups for better organization
export const PERMISSION_GROUPS = {
  USER_MANAGEMENT: {
    name: 'User Management',
    permissions: [
      Permission.USER_CREATE,
      Permission.USER_READ,
      Permission.USER_UPDATE,
      Permission.USER_DELETE,
      Permission.USER_ROLE_MANAGE,
    ]
  },
  MENU_MANAGEMENT: {
    name: 'Menu Management',
    permissions: [
      Permission.MENU_CREATE,
      Permission.MENU_READ,
      Permission.MENU_UPDATE,
      Permission.MENU_DELETE,
      Permission.MENU_ITEMS_MANAGE,
    ]
  },
  CATEGORY_MANAGEMENT: {
    name: 'Category Management',
    permissions: [
      Permission.CATEGORY_CREATE,
      Permission.CATEGORY_READ,
      Permission.CATEGORY_UPDATE,
      Permission.CATEGORY_DELETE,
    ]
  },
  ITEM_MANAGEMENT: {
    name: 'Item Management',
    permissions: [
      Permission.ITEM_CREATE,
      Permission.ITEM_READ,
      Permission.ITEM_UPDATE,
      Permission.ITEM_DELETE,
      Permission.ITEM_AVAILABILITY_TOGGLE,
    ]
  },
  TABLE_MANAGEMENT: {
    name: 'Table Management',
    permissions: [
      Permission.TABLE_CREATE,
      Permission.TABLE_READ,
      Permission.TABLE_UPDATE,
      Permission.TABLE_DELETE,
      Permission.TABLE_QR_GENERATE,
    ]
  },
  ORDER_MANAGEMENT: {
    name: 'Order Management',
    permissions: [
      Permission.ORDER_CREATE,
      Permission.ORDER_READ,
      Permission.ORDER_UPDATE,
      Permission.ORDER_DELETE,
      Permission.ORDER_STATUS_UPDATE,
      Permission.ORDER_COMPLETE,
    ]
  },
  POS_OPERATIONS: {
    name: 'POS Operations',
    permissions: [
      Permission.POS_ACCESS,
      Permission.POS_ORDER_CREATE,
      Permission.POS_PAYMENT_PROCESS,
      Permission.POS_DISCOUNT_APPLY,
      Permission.POS_RECEIPT_PRINT,
    ]
  },
  KITCHEN_OPERATIONS: {
    name: 'Kitchen Operations',
    permissions: [
      Permission.KITCHEN_ACCESS,
      Permission.KITCHEN_ORDER_VIEW,
      Permission.KITCHEN_ORDER_STATUS_UPDATE,
      Permission.KITCHEN_KOT_MANAGE,
    ]
  },
  WAITER_OPERATIONS: {
    name: 'Waiter Operations',
    permissions: [
      Permission.WAITER_ACCESS,
      Permission.WAITER_ORDER_VIEW,
      Permission.WAITER_ORDER_STATUS_UPDATE,
      Permission.WAITER_TABLE_MANAGE,
    ]
  },
  ROOM_MANAGEMENT: {
    name: 'Room Management',
    permissions: [
      Permission.ROOM_CREATE,
      Permission.ROOM_READ,
      Permission.ROOM_UPDATE,
      Permission.ROOM_DELETE,
      Permission.ROOM_BOOKING_MANAGE,
    ]
  },
  BANQUET_MANAGEMENT: {
    name: 'Banquet Management',
    permissions: [
      Permission.BANQUET_ACCESS,
      Permission.BANQUET_HALL_MANAGE,
      Permission.BANQUET_BOOKING_MANAGE,
    ]
  },
  SHIFT_MANAGEMENT: {
    name: 'Shift Management',
    permissions: [
      Permission.SHIFT_ACCESS,
      Permission.SHIFT_START,
      Permission.SHIFT_END,
      Permission.SHIFT_MANAGE,
    ]
  },
  REPORTS_ANALYTICS: {
    name: 'Reports & Analytics',
    permissions: [
      Permission.REPORTS_ACCESS,
      Permission.REPORTS_SALES,
      Permission.REPORTS_INVENTORY,
      Permission.REPORTS_USER_ACTIVITY,
    ]
  },
  SYSTEM_SETTINGS: {
    name: 'System Settings',
    permissions: [
      Permission.SETTINGS_ACCESS,
      Permission.SETTINGS_SYSTEM,
      Permission.SETTINGS_BILLING,
    ]
  },
  CART_OPERATIONS: {
    name: 'Cart Operations',
    permissions: [
      Permission.CART_ACCESS,
      Permission.CART_ADD_ITEM,
      Permission.CART_UPDATE_ITEM,
      Permission.CART_REMOVE_ITEM,
      Permission.CART_PLACE_ORDER,
    ]
  },
} as const;

// Permission descriptions for better understanding
export const PERMISSION_DESCRIPTIONS: Record<Permission, string> = {
  [Permission.USER_CREATE]: 'Create new users',
  [Permission.USER_READ]: 'View user information',
  [Permission.USER_UPDATE]: 'Update user details',
  [Permission.USER_DELETE]: 'Delete users',
  [Permission.USER_ROLE_MANAGE]: 'Manage user roles and permissions',
  
  [Permission.MENU_CREATE]: 'Create new menus',
  [Permission.MENU_READ]: 'View menu information',
  [Permission.MENU_UPDATE]: 'Update menu details',
  [Permission.MENU_DELETE]: 'Delete menus',
  [Permission.MENU_ITEMS_MANAGE]: 'Manage items within menus',
  
  [Permission.CATEGORY_CREATE]: 'Create new categories',
  [Permission.CATEGORY_READ]: 'View category information',
  [Permission.CATEGORY_UPDATE]: 'Update category details',
  [Permission.CATEGORY_DELETE]: 'Delete categories',
  
  [Permission.ITEM_CREATE]: 'Create new menu items',
  [Permission.ITEM_READ]: 'View item information',
  [Permission.ITEM_UPDATE]: 'Update item details',
  [Permission.ITEM_DELETE]: 'Delete items',
  [Permission.ITEM_AVAILABILITY_TOGGLE]: 'Toggle item availability',
  
  [Permission.TABLE_CREATE]: 'Create new tables',
  [Permission.TABLE_READ]: 'View table information',
  [Permission.TABLE_UPDATE]: 'Update table details',
  [Permission.TABLE_DELETE]: 'Delete tables',
  [Permission.TABLE_QR_GENERATE]: 'Generate QR codes for tables',
  
  [Permission.ORDER_CREATE]: 'Create new orders',
  [Permission.ORDER_READ]: 'View order information',
  [Permission.ORDER_UPDATE]: 'Update order details',
  [Permission.ORDER_DELETE]: 'Delete orders',
  [Permission.ORDER_STATUS_UPDATE]: 'Update order status',
  [Permission.ORDER_COMPLETE]: 'Mark orders as complete',
  
  [Permission.POS_ACCESS]: 'Access POS system',
  [Permission.POS_ORDER_CREATE]: 'Create orders through POS',
  [Permission.POS_PAYMENT_PROCESS]: 'Process payments',
  [Permission.POS_DISCOUNT_APPLY]: 'Apply discounts to orders',
  [Permission.POS_RECEIPT_PRINT]: 'Print receipts',
  
  [Permission.KITCHEN_ACCESS]: 'Access kitchen system',
  [Permission.KITCHEN_ORDER_VIEW]: 'View kitchen orders',
  [Permission.KITCHEN_ORDER_STATUS_UPDATE]: 'Update order status in kitchen',
  [Permission.KITCHEN_KOT_MANAGE]: 'Manage Kitchen Order Tickets (KOT)',
  
  [Permission.WAITER_ACCESS]: 'Access waiter system',
  [Permission.WAITER_ORDER_VIEW]: 'View waiter orders',
  [Permission.WAITER_ORDER_STATUS_UPDATE]: 'Update order status as waiter',
  [Permission.WAITER_TABLE_MANAGE]: 'Manage table assignments',
  
  [Permission.ROOM_CREATE]: 'Create new rooms',
  [Permission.ROOM_READ]: 'View room information',
  [Permission.ROOM_UPDATE]: 'Update room details',
  [Permission.ROOM_DELETE]: 'Delete rooms',
  [Permission.ROOM_BOOKING_MANAGE]: 'Manage room bookings',
  
  [Permission.BANQUET_ACCESS]: 'Access banquet system',
  [Permission.BANQUET_HALL_MANAGE]: 'Manage banquet halls',
  [Permission.BANQUET_BOOKING_MANAGE]: 'Manage banquet bookings',
  
  [Permission.SHIFT_ACCESS]: 'Access shift system',
  [Permission.SHIFT_START]: 'Start shifts',
  [Permission.SHIFT_END]: 'End shifts',
  [Permission.SHIFT_MANAGE]: 'Manage all shifts',
  
  [Permission.REPORTS_ACCESS]: 'Access reports system',
  [Permission.REPORTS_SALES]: 'View sales reports',
  [Permission.REPORTS_INVENTORY]: 'View inventory reports',
  [Permission.REPORTS_USER_ACTIVITY]: 'View user activity reports',
  
  [Permission.SETTINGS_ACCESS]: 'Access system settings',
  [Permission.SETTINGS_SYSTEM]: 'Modify system settings',
  [Permission.SETTINGS_BILLING]: 'Modify billing settings',
  
  [Permission.CART_ACCESS]: 'Access shopping cart',
  [Permission.CART_ADD_ITEM]: 'Add items to cart',
  [Permission.CART_UPDATE_ITEM]: 'Update cart items',
  [Permission.CART_REMOVE_ITEM]: 'Remove items from cart',
  [Permission.CART_PLACE_ORDER]: 'Place orders from cart',
};

// Role permission interface
export interface RolePermissions {
  roleId: number;
  roleName: string;
  permissions: Permission[];
  isCustom?: boolean;
  description?: string;
}

// Permission check result
export interface PermissionCheckResult {
  hasPermission: boolean;
  missingPermissions: Permission[];
}

// Default role permissions (these can be modified by admin)
export const DEFAULT_ROLE_PERMISSIONS: Record<string, Permission[]> = {
  admin: Object.values(Permission), // Admin has all permissions
  chef: [
    Permission.KITCHEN_ACCESS,
    Permission.KITCHEN_ORDER_VIEW,
    Permission.KITCHEN_ORDER_STATUS_UPDATE,
    Permission.KITCHEN_KOT_MANAGE,
    Permission.ITEM_READ,
    Permission.ITEM_AVAILABILITY_TOGGLE,
  ],
  waiter: [
    Permission.WAITER_ACCESS,
    Permission.WAITER_ORDER_VIEW,
    Permission.WAITER_ORDER_STATUS_UPDATE,
    Permission.WAITER_TABLE_MANAGE,
    Permission.ORDER_READ,
    Permission.TABLE_READ,
  ],
  'pos-admin': [
    Permission.POS_ACCESS,
    Permission.POS_ORDER_CREATE,
    Permission.POS_PAYMENT_PROCESS,
    Permission.POS_DISCOUNT_APPLY,
    Permission.POS_RECEIPT_PRINT,
    Permission.ORDER_READ,
    Permission.ORDER_STATUS_UPDATE,
  ],
  'pos-cashier': [
    Permission.POS_ACCESS,
    Permission.POS_ORDER_CREATE,
    Permission.POS_PAYMENT_PROCESS,
    Permission.POS_RECEIPT_PRINT,
    Permission.ORDER_READ,
  ],
  'pos-supervisor': [
    Permission.POS_ACCESS,
    Permission.POS_ORDER_CREATE,
    Permission.POS_PAYMENT_PROCESS,
    Permission.POS_DISCOUNT_APPLY,
    Permission.POS_RECEIPT_PRINT,
    Permission.ORDER_READ,
    Permission.ORDER_STATUS_UPDATE,
  ],
  'pos-manager': [
    Permission.POS_ACCESS,
    Permission.POS_ORDER_CREATE,
    Permission.POS_PAYMENT_PROCESS,
    Permission.POS_DISCOUNT_APPLY,
    Permission.POS_RECEIPT_PRINT,
    Permission.ORDER_READ,
    Permission.ORDER_STATUS_UPDATE,
    Permission.REPORTS_ACCESS,
    Permission.REPORTS_SALES,
  ],
  customer: [
    Permission.CART_ACCESS,
    Permission.CART_ADD_ITEM,
    Permission.CART_UPDATE_ITEM,
    Permission.CART_REMOVE_ITEM,
    Permission.CART_PLACE_ORDER,
    Permission.MENU_READ,
    Permission.ITEM_READ,
  ],
};
