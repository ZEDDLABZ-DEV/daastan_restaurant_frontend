import {
  LayoutGrid,
  Utensils,
  ShoppingBag,
  Table,
  UtensilsCrossed,
  Users,
  DollarSign,
  Printer,
  BedDouble,
  Clock,
  FileText,
  UserCog,
  Settings,
  Building2,
  ChevronDown,
  Calendar,
  Package,
  Receipt,
  ShieldCheck,
} from "lucide-react";
import { Role } from "../lib/AuthContext";

export const getAllMenuItems = () => {
  return [
    {
      icon: <LayoutGrid size={20} />,
      title: "Dashboard",
      path: "/admin/dashboard",
      roles: [Role.ADMIN, Role.WAITER],
    },
    {
      icon: <UserCog size={20} />,
      title: "User Management",
      path: "/admin/users",
      roles: [Role.ADMIN],
    },
    {
      icon: <ShieldCheck size={20} />,
      title: "Approvals",
      path: "/admin/approvals",
      roles: [Role.ADMIN, Role.POS_ADMIN, Role.POS_MANAGER, Role.POS_SUPERVISOR],
    },
    {
      icon: <FileText size={20} />,
      title: "Reports & Analytics",
      path: "/admin/reports",
      roles: [Role.ADMIN],
    },
    {
      icon: <Building2 size={20} />,
      title: "Restaurant Management",
      path: null, // No direct path for dropdown
      roles: [Role.ADMIN, Role.CHEF, Role.WAITER],
      isDropdown: true,
      children: [
        {
          icon: <LayoutGrid size={16} />,
          title: "Categories",
          path: "/admin/categories",
          roles: [Role.ADMIN],
        },
        {
          icon: <Utensils size={16} />,
          title: "Menus",
          path: "/admin/menus",
          roles: [Role.ADMIN],
        },
        {
          icon: <ShoppingBag size={16} />,
          title: "Items",
          path: "/admin/items",
          roles: [Role.ADMIN, Role.CHEF],
        },
        {
          icon: <Package size={16} />,
          title: "Inventory",
          path: "/admin/inventory",
          roles: [Role.ADMIN, Role.CHEF],
        },
        {
          icon: <Table size={16} />,
          title: "Tables",
          path: "/admin/tables",
          roles: [Role.ADMIN, Role.WAITER],
        },
      ],
    },
    {
      icon: <Calendar size={20} />,
      title: "Banquet Hall Management",
      path: "/admin/banquet",
      roles: [Role.ADMIN, Role.WAITER, Role.POS_MANAGER],
    },
    {
      icon: <Settings size={20} />,
      title: "Settings",
      path: "/admin/settings",
      roles: [Role.ADMIN],
    },
    {
      icon: <DollarSign size={20} />,
      title: "POS System",
      path: "/posAdmin/pos",
      roles: [Role.POS_ADMIN, Role.ADMIN, Role.POS_CASHIER, Role.POS_SUPERVISOR, Role.POS_MANAGER],
    },
    {
      icon: <UtensilsCrossed size={20} />,
      title: "Chef Dashboard",
      path: "/chef",
      roles: [Role.CHEF],
    },
    {
      icon: <ShoppingBag size={20} />,
      title: "Orders",
      path: "/chef/orders",
      roles: [Role.CHEF, Role.ADMIN],
    },
    {
      icon: <ShoppingBag size={20} />,
      title: "Order Status",
      path: "/waiter/orders",
      roles: [Role.WAITER, Role.ADMIN],
    },
    {
      icon: <Printer size={20} />,
      title: "Order Status KOT",
      path: "/waiter/ordersKOT",
      roles: [Role.WAITER, Role.ADMIN],
    },
    {
      icon: <BedDouble size={20} />,
      title: "Room Management",
      path: "/admin/rooms",
      roles: [Role.ADMIN, Role.POS_MANAGER],
    },
    {
      icon: <Calendar size={20} />,
      title: "Room Bookings",
      path: "/admin/room-bookings",
      roles: [
        Role.ADMIN,
        Role.WAITER,
        Role.CHEF,
        Role.POS_ADMIN,
        Role.CUSTOMER,
        Role.POS_CASHIER,
        Role.POS_SUPERVISOR,
        Role.POS_MANAGER,
        null as any
      ],
    },
    {
      icon: <Clock size={20} />,
      title: "Shift Management",
      path: "/admin/shifts",
      roles: [Role.ADMIN],
    },
    {
      icon: <Receipt size={20} />,
      title: "Day Closing",
      path: "/admin/day-closing",
      roles: [Role.ADMIN, Role.POS_ADMIN, Role.POS_MANAGER, Role.POS_SUPERVISOR],
    },
  ];
};
