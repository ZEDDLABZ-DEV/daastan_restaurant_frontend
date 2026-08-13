import { motion } from "framer-motion";
import {
  Activity,
  BadgeIndianRupee,
  BarChart3,
  BedDouble,
  Building,
  CheckCircle,
  ChefHat,
  Clock,
  CreditCard,
  DollarSign,
  Layers,
  Loader2,
  PieChart as PieChartIcon,
  Printer,
  Receipt,
  Search,
  ShoppingBag,
  Table as TableIcon,
  TrendingUp,
  Users,
  Utensils,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../../components/ui/tabs";
import { categoriesApi } from "../../lib/api/categories";
import { menuItemsApi } from "../../lib/api/menuItems";
import { ordersApi, WaiterOrder } from "../../lib/api/orders";
import { pulseApi } from "../../lib/api/pulse";
import { roomsApi } from "../../lib/api/rooms";
import { tablesApi } from "../../lib/api/tables";
import { authApi } from "../../lib/api/user";

interface User {
  id: number;
  name: string;
  email: string;
  role: number;
}

const COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
];

export default function ReportsPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [tables, setTables] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [orders, setOrders] = useState<WaiterOrder[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [roomBookings, setRoomBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [pulseMetrics, setPulseMetrics] = useState<any>(null);

  // Filter States
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState<
    "all" | "today" | "7days" | "30days"
  >("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  useEffect(() => {
    const fetchReportData = async () => {
      try {
        setLoading(true);

        const [
          usersData,
          itemsData,
          tablesData,
          categoriesData,
          ordersData,
          roomsData,
          bookingsData,
        ] = await Promise.all([
          authApi.getAllUsers().catch(() => []),
          menuItemsApi.getAll().catch(() => []),
          tablesApi.getAll().catch(() => []),
          categoriesApi.getAll().catch(() => []),
          ordersApi.getAll().catch(() => []),
          roomsApi.getRooms().catch(() => []),
          roomsApi.getRoomBookings().catch(() => []),
        ]);

        setUsers(usersData || []);
        setItems(itemsData || []);
        setTables(tablesData || []);
        setCategories(categoriesData || []);
        setOrders(ordersData || []);
        setRooms(roomsData || []);
        setRoomBookings(bookingsData || []);
      } catch (error) {
        console.error("Error fetching report data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchReportData();
  }, []);

  useEffect(() => {
    pulseApi
      .getMetrics()
      .then(setPulseMetrics)
      .catch(() => {});
  }, []);

  // Handle Export Report (Browser Print)
  const handleExport = () => {
    window.print();
  };

  // Filter orders by date range
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const orderDate = new Date(order.createdAt);
      const now = new Date();

      if (dateFilter === "today") {
        const isToday =
          orderDate.getDate() === now.getDate() &&
          orderDate.getMonth() === now.getMonth() &&
          orderDate.getFullYear() === now.getFullYear();
        if (!isToday) return false;
      } else if (dateFilter === "7days") {
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        if (orderDate < sevenDaysAgo) return false;
      } else if (dateFilter === "30days") {
        const thirtyDaysAgo = new Date(
          now.getTime() - 30 * 24 * 60 * 60 * 1000,
        );
        if (orderDate < thirtyDaysAgo) return false;
      }

      if (statusFilter !== "all" && order.status !== statusFilter) {
        return false;
      }

      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const matchesId = order.id.toString().includes(term);
        const matchesBill = order.billNumber?.toLowerCase().includes(term);
        const matchesTable = order.table?.tableNumber
          ?.toString()
          .includes(term);
        const matchesRoom = order.room?.roomNumber
          ?.toLowerCase()
          .includes(term);
        return matchesId || matchesBill || matchesTable || matchesRoom;
      }

      return true;
    });
  }, [orders, dateFilter, statusFilter, searchTerm]);

  // Derived Analytics Data
  const orderStats = useMemo(() => {
    const totalOrders = filteredOrders.length;
    const completedOrders = filteredOrders.filter(
      (o) => o.status === "COMPLETED",
    );
    const activeOrders = filteredOrders.filter((o) =>
      ["PENDING", "PREPARING", "READY", "DELIVERED"].includes(o.status),
    );
    const cancelledOrders = filteredOrders.filter(
      (o) => o.status === "CANCELLED",
    );

    const totalRevenue = completedOrders.reduce(
      (sum, o) => sum + Number(o.total || 0),
      0,
    );

    return {
      totalOrders,
      completedOrders: completedOrders.length,
      activeOrders: activeOrders.length,
      cancelledOrders: cancelledOrders.length,
      totalRevenue,
    };
  }, [filteredOrders]);

  // Daily / Weekly Revenue Data from filtered orders
  const revenueTrendData = useMemo(() => {
    const daysMap: Record<string, number> = {
      Mon: 0,
      Tue: 0,
      Wed: 0,
      Thu: 0,
      Fri: 0,
      Sat: 0,
      Sun: 0,
    };

    const daysList = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    filteredOrders.forEach((o) => {
      if (o.status === "COMPLETED") {
        const d = new Date(o.createdAt);
        const dayName = daysList[d.getDay()];
        if (daysMap[dayName] !== undefined) {
          daysMap[dayName] += Number(o.total || 0);
        }
      }
    });

    return [
      { day: "Mon", amount: daysMap["Mon"] },
      { day: "Tue", amount: daysMap["Tue"] },
      { day: "Wed", amount: daysMap["Wed"] },
      { day: "Thu", amount: daysMap["Thu"] },
      { day: "Fri", amount: daysMap["Fri"] },
      { day: "Sat", amount: daysMap["Sat"] },
      { day: "Sun", amount: daysMap["Sun"] },
    ];
  }, [filteredOrders]);

  // Orders by Time of day
  const ordersByTimeData = useMemo(() => {
    const slots = [
      { time: "6-9 AM", orders: 0 },
      { time: "9-12 PM", orders: 0 },
      { time: "12-3 PM", orders: 0 },
      { time: "3-6 PM", orders: 0 },
      { time: "6-9 PM", orders: 0 },
      { time: "9-12 AM", orders: 0 },
    ];

    filteredOrders.forEach((o) => {
      const hour = new Date(o.createdAt).getHours();
      if (hour >= 6 && hour < 9) slots[0].orders++;
      else if (hour >= 9 && hour < 12) slots[1].orders++;
      else if (hour >= 12 && hour < 15) slots[2].orders++;
      else if (hour >= 15 && hour < 18) slots[3].orders++;
      else if (hour >= 18 && hour < 21) slots[4].orders++;
      else if (hour >= 21 || hour < 6) slots[5].orders++;
    });

    return slots;
  }, [filteredOrders]);

  // Order Status Distribution Chart Data
  const orderStatusDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredOrders.forEach((o) => {
      counts[o.status] = (counts[o.status] || 0) + 1;
    });

    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [filteredOrders]);

  // Payment Methods Breakdown
  const paymentBreakdown = useMemo(() => {
    let cash = 0;
    let card = 0;
    let complimentary = 0;
    let other = 0;

    let cashAmount = 0;
    let cardAmount = 0;
    let complimentaryAmount = 0;

    filteredOrders.forEach((o) => {
      const pm = o.paymentDetails?.paymentMethod?.toLowerCase();
      if (pm === "cash") {
        cash++;
        cashAmount += Number(o.total || 0);
      } else if (pm === "card") {
        card++;
        cardAmount += Number(o.total || 0);
      } else if (pm === "complimentary") {
        complimentary++;
        complimentaryAmount += Number(o.total || 0);
      } else if (o.status === "COMPLETED") {
        other++;
        cashAmount += Number(o.total || 0);
      }
    });

    return {
      counts: [
        { name: "Cash", value: cash || 1 },
        { name: "Card", value: card },
        { name: "Complimentary", value: complimentary },
        { name: "Other", value: other },
      ].filter((p) => p.value > 0),
      amounts: { cashAmount, cardAmount, complimentaryAmount },
    };
  }, [filteredOrders]);

  // Top Selling Items Breakdown
  const topSellingItems = useMemo(() => {
    const itemMap: Record<
      number,
      {
        id: number;
        name: string;
        category: string;
        quantity: number;
        revenue: number;
        price: number;
      }
    > = {};

    filteredOrders.forEach((order) => {
      if (order.status !== "CANCELLED" && order.orderItems) {
        order.orderItems.forEach((oi) => {
          const itemId = oi.itemId;
          const name = oi.item?.name || `Item #${itemId}`;
          const catName =
            categories.find(
              (c) => items.find((i) => i.id === itemId)?.categoryId === c.id,
            )?.name || "General";
          const qty = oi.quantity || 1;
          const price = oi.price || 0;

          if (!itemMap[itemId]) {
            itemMap[itemId] = {
              id: itemId,
              name,
              category: catName,
              quantity: 0,
              revenue: 0,
              price,
            };
          }
          itemMap[itemId].quantity += qty;
          itemMap[itemId].revenue += qty * price;
        });
      }
    });

    return Object.values(itemMap)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 10);
  }, [filteredOrders, categories, items]);

  // Category Distribution & Sales
  const categorySalesData = useMemo(() => {
    return categories.map((category) => {
      const categoryItems = items.filter(
        (item) => item.categoryId === category.id,
      );
      const categoryItemIds = new Set(categoryItems.map((i) => i.id));

      let totalSold = 0;
      let totalRevenue = 0;

      filteredOrders.forEach((order) => {
        if (order.status !== "CANCELLED" && order.orderItems) {
          order.orderItems.forEach((oi) => {
            if (categoryItemIds.has(oi.itemId)) {
              totalSold += oi.quantity || 1;
              totalRevenue += (oi.quantity || 1) * (oi.price || 0);
            }
          });
        }
      });

      return {
        id: category.id,
        name: category.name,
        totalItems: categoryItems.length,
        totalSold,
        totalRevenue,
      };
    });
  }, [categories, items, filteredOrders]);

  // Staff Statistics
  const chefCount = users.filter((user) => user.role === 1).length;
  const waiterCount = users.filter((user) => user.role === 2).length;
  const adminCount = users.filter((user) => user.role === 0).length;
  const customerCount = users.filter((user) => user.role === 3).length;

  const userRoleData = [
    { name: "Chefs", value: chefCount },
    { name: "Waiters", value: waiterCount },
    { name: "Admins", value: adminCount },
    { name: "Customers", value: customerCount },
  ].filter((item) => item.value > 0);

  // Item availability data
  const availableItemsCount = items.filter((item) => item.isAvailable).length;
  const unavailableItemsCount = items.length - availableItemsCount;

  const availabilityData = [
    { name: "Available", value: availableItemsCount },
    { name: "Unavailable", value: unavailableItemsCount },
  ];

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center h-full min-h-[400px]">
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              Loading complete restaurant report data...
            </p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Reports & Analytics
            </h1>
            <p className="text-muted-foreground">
              Comprehensive reports and detailed restaurant data insights.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-lg border text-sm">
              <Button
                variant={dateFilter === "all" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setDateFilter("all")}
                className="h-8 text-xs"
              >
                All Time
              </Button>
              <Button
                variant={dateFilter === "today" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setDateFilter("today")}
                className="h-8 text-xs"
              >
                Today
              </Button>
              <Button
                variant={dateFilter === "7days" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setDateFilter("7days")}
                className="h-8 text-xs"
              >
                Last 7 Days
              </Button>
              <Button
                variant={dateFilter === "30days" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setDateFilter("30days")}
                className="h-8 text-xs"
              >
                Last 30 Days
              </Button>
            </div>
            <Button onClick={handleExport} className="gap-2">
              <Printer size={18} />
              Export Report
            </Button>
          </div>
        </div>

        {/* Main Tabbed Analytics */}
        <Tabs defaultValue="overview" className="w-full space-y-6">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-5">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="revenue">Revenue & Sales</TabsTrigger>
            <TabsTrigger value="operations">Operations & Orders</TabsTrigger>
            <TabsTrigger value="menu">Menu & Top Items</TabsTrigger>
            <TabsTrigger value="staff">Staff & Facilities</TabsTrigger>
          </TabsList>

          {/* OVERVIEW TAB */}
          <TabsContent value="overview" className="space-y-6">
            {/* Key Metrics Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <Card className="bg-gradient-to-br from-blue-50 to-blue-100/60 dark:from-blue-950/20 dark:to-blue-900/10 border-blue-200">
                <CardContent className="p-4 flex flex-col items-start">
                  <div className="flex items-center gap-2 mb-1 text-blue-600 font-medium text-xs">
                    <TrendingUp className="h-4 w-4" /> Total Orders
                  </div>
                  <div className="text-2xl font-bold text-blue-900 dark:text-blue-200">
                    {orderStats.totalOrders || pulseMetrics?.totalOrders || 0}
                  </div>
                  <span className="text-[11px] text-blue-600/80 mt-1">
                    Filtered range
                  </span>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100/60 dark:from-yellow-950/20 dark:to-yellow-900/10 border-yellow-200">
                <CardContent className="p-4 flex flex-col items-start">
                  <div className="flex items-center gap-2 mb-1 text-yellow-600 font-medium text-xs">
                    <Activity className="h-4 w-4" /> Active Orders
                  </div>
                  <div className="text-2xl font-bold text-yellow-900 dark:text-yellow-200">
                    {orderStats.activeOrders || pulseMetrics?.activeOrders || 0}
                  </div>
                  <span className="text-[11px] text-yellow-600/80 mt-1">
                    In progress
                  </span>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-green-50 to-green-100/60 dark:from-green-950/20 dark:to-green-900/10 border-green-200">
                <CardContent className="p-4 flex flex-col items-start">
                  <div className="flex items-center gap-2 mb-1 text-green-600 font-medium text-xs">
                    <CheckCircle className="h-4 w-4" /> Completed Orders
                  </div>
                  <div className="text-2xl font-bold text-green-900 dark:text-green-200">
                    {orderStats.completedOrders ||
                      pulseMetrics?.completedOrders ||
                      0}
                  </div>
                  <span className="text-[11px] text-green-600/80 mt-1">
                    Settled & paid
                  </span>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-purple-50 to-purple-100/60 dark:from-purple-950/20 dark:to-purple-900/10 border-purple-200 overflow-hidden">
                <CardContent className="p-4 flex flex-col items-start min-w-0">
                  <div className="flex items-center gap-2 mb-1 text-purple-600 font-medium text-xs">
                    <BadgeIndianRupee className="h-4 w-4 shrink-0" /> Total
                    Revenue
                  </div>
                  <div className="text-xl md:text-2xl font-bold text-purple-900 dark:text-purple-200 truncate w-full">
                    ₹
                    {(
                      Number(orderStats.totalRevenue) ||
                      Number(pulseMetrics?.totalRevenue) ||
                      0
                    ).toLocaleString("en-IN")}
                  </div>
                  <span className="text-[11px] text-purple-600/80 mt-1">
                    Gross earnings
                  </span>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-pink-50 to-pink-100/60 dark:from-pink-950/20 dark:to-pink-900/10 border-pink-200">
                <CardContent className="p-4 flex flex-col items-start">
                  <div className="flex items-center gap-2 mb-1 text-pink-600 font-medium text-xs">
                    <BedDouble className="h-4 w-4" /> Occupied Rooms
                  </div>
                  <div className="text-2xl font-bold text-pink-900 dark:text-pink-200">
                    {pulseMetrics?.occupiedRooms ??
                      rooms.filter((r) => r.status === "OCCUPIED").length}
                  </div>
                  <span className="text-[11px] text-pink-600/80 mt-1">
                    Out of {rooms.length || 0} rooms
                  </span>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-indigo-50 to-indigo-100/60 dark:from-indigo-950/20 dark:to-indigo-900/10 border-indigo-200">
                <CardContent className="p-4 flex flex-col items-start">
                  <div className="flex items-center gap-2 mb-1 text-indigo-600 font-medium text-xs">
                    <TableIcon className="h-4 w-4" /> Occupied Tables
                  </div>
                  <div className="text-2xl font-bold text-indigo-900 dark:text-indigo-200">
                    {pulseMetrics?.occupiedTables ??
                      tables.filter((t) => t.isOccupied).length}
                  </div>
                  <span className="text-[11px] text-indigo-600/80 mt-1">
                    Out of {tables.length || 0} tables
                  </span>
                </CardContent>
              </Card>
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Revenue Trend Chart */}
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base font-semibold">
                      <DollarSign className="h-5 w-5 text-primary" />
                      Weekly Revenue Trend
                    </CardTitle>
                    <CardDescription>
                      Calculated revenue from orders over the week
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={revenueTrendData}
                        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="day" />
                        <YAxis />
                        <Tooltip
                          formatter={(value) => [`₹${value}`, "Revenue"]}
                        />
                        <Line
                          type="monotone"
                          dataKey="amount"
                          stroke="#3b82f6"
                          strokeWidth={3}
                          dot={{ r: 4 }}
                          activeDot={{ r: 8 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Order Status Breakdown */}
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base font-semibold">
                      <PieChartIcon className="h-5 w-5 text-primary" />
                      Order Status Breakdown
                    </CardTitle>
                    <CardDescription>
                      Distribution of order statuses across restaurant
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={
                            orderStatusDistribution.length > 0
                              ? orderStatusDistribution
                              : [{ name: "No Orders", value: 1 }]
                          }
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={90}
                          paddingAngle={4}
                          dataKey="value"
                          label={({ name, percent }) =>
                            `${name} ${(percent * 100).toFixed(0)}%`
                          }
                        >
                          {orderStatusDistribution.map((_, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={COLORS[index % COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => [value, "Orders"]} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </motion.div>
            </div>

            {/* Quick Top Items Summary */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Utensils className="h-5 w-5 text-primary" /> Top Performing
                    Items Summary
                  </CardTitle>
                  <CardDescription>
                    Most ordered food & beverage items by volume
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
                  {topSellingItems.slice(0, 5).map((item, idx) => (
                    <div
                      key={item.id}
                      className="border rounded-lg p-3 bg-card flex flex-col justify-between"
                    >
                      <div>
                        <span className="text-xs font-semibold text-muted-foreground">
                          #{idx + 1} Best Seller
                        </span>
                        <h4 className="font-bold text-sm truncate mt-1">
                          {item.name}
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          {item.category}
                        </p>
                      </div>
                      <div className="mt-3 pt-2 border-t flex justify-between items-center text-xs">
                        <span className="text-muted-foreground">
                          {item.quantity} sold
                        </span>
                        <span className="font-semibold text-emerald-600">
                          ₹{item.revenue}
                        </span>
                      </div>
                    </div>
                  ))}
                  {topSellingItems.length === 0 && (
                    <p className="text-sm text-muted-foreground col-span-5 py-4 text-center">
                      No order data available yet to display top items.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* REVENUE & SALES TAB */}
          <TabsContent value="revenue" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Payment Methods Breakdown Cards */}
              <Card className="lg:col-span-1">
                <CardHeader>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <CreditCard className="h-5 w-5 text-primary" />
                    Payment Collection Summary
                  </CardTitle>
                  <CardDescription>Breakdown by method</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-3 rounded-lg border bg-blue-50/50 flex justify-between items-center">
                    <div>
                      <p className="text-xs font-medium text-blue-700">
                        Cash Payments
                      </p>
                      <p className="text-lg font-bold text-blue-900">
                        ₹
                        {Number(
                          paymentBreakdown.amounts.cashAmount || 0,
                        ).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className="bg-blue-100 text-blue-700 border-blue-300"
                    >
                      Cash
                    </Badge>
                  </div>
                  <div className="p-3 rounded-lg border bg-green-50/50 flex justify-between items-center">
                    <div>
                      <p className="text-xs font-medium text-green-700">
                        Card / Digital Payments
                      </p>
                      <p className="text-lg font-bold text-green-900">
                        ₹
                        {Number(
                          paymentBreakdown.amounts.cardAmount || 0,
                        ).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className="bg-green-100 text-green-700 border-green-300"
                    >
                      Card / UPI
                    </Badge>
                  </div>
                  <div className="p-3 rounded-lg border bg-purple-50/50 flex justify-between items-center">
                    <div>
                      <p className="text-xs font-medium text-purple-700">
                        Complimentary Orders
                      </p>
                      <p className="text-lg font-bold text-purple-900">
                        ₹
                        {Number(
                          paymentBreakdown.amounts.complimentaryAmount || 0,
                        ).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className="bg-purple-100 text-purple-700 border-purple-300"
                    >
                      Free / Promo
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              {/* Revenue Bar Chart */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-primary" />
                    Daily Revenue Breakdown
                  </CardTitle>
                  <CardDescription>
                    Revenue distribution per weekday
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={revenueTrendData}
                      margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="day" />
                      <YAxis />
                      <Tooltip
                        formatter={(value) => [`₹${value}`, "Revenue"]}
                      />
                      <Bar
                        dataKey="amount"
                        fill="#3b82f6"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Category Revenue Table */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Layers className="h-5 w-5 text-primary" />
                  Category Revenue Performance
                </CardTitle>
                <CardDescription>
                  Detailed revenue generated by menu categories
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Category Name</TableHead>
                      <TableHead>Total Menu Items</TableHead>
                      <TableHead>Total Sold Quantity</TableHead>
                      <TableHead className="text-right">
                        Total Revenue
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {categorySalesData.map((cat) => (
                      <TableRow key={cat.id}>
                        <TableCell className="font-semibold">
                          {cat.name}
                        </TableCell>
                        <TableCell>{cat.totalItems} items</TableCell>
                        <TableCell>{cat.totalSold} units</TableCell>
                        <TableCell className="text-right font-bold text-emerald-600">
                          ₹{cat.totalRevenue}
                        </TableCell>
                      </TableRow>
                    ))}
                    {categorySalesData.length === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={4}
                          className="text-center text-muted-foreground py-6"
                        >
                          No category revenue data available.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* OPERATIONS & ORDERS TAB */}
          <TabsContent value="operations" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Orders by Time of Day */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Clock className="h-5 w-5 text-primary" />
                    Orders by Time of Day
                  </CardTitle>
                  <CardDescription>
                    Peak dining hours and volume
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={ordersByTimeData}
                      margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="time" />
                      <YAxis />
                      <Tooltip formatter={(value) => [value, "Orders"]} />
                      <Bar
                        dataKey="orders"
                        fill="#10b981"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Item Availability Chart */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Utensils className="h-5 w-5 text-primary" />
                    Menu Item Availability
                  </CardTitle>
                  <CardDescription>
                    Available vs Unavailable items in kitchen
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={availabilityData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={5}
                        dataKey="value"
                        label={({ name, percent }) =>
                          `${name} ${(percent * 100).toFixed(0)}%`
                        }
                      >
                        <Cell fill="#10b981" />
                        <Cell fill="#ef4444" />
                      </Pie>
                      <Tooltip formatter={(value) => [value, "Items"]} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Comprehensive Restaurant Orders Table */}
            <Card>
              <CardHeader>
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <CardTitle className="text-base font-semibold flex items-center gap-2">
                      <Receipt className="h-5 w-5 text-primary" />
                      All Restaurant Orders & Bills
                    </CardTitle>
                    <CardDescription>
                      Live list of all customer orders in restaurant system
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap gap-2 w-full md:w-auto">
                    <div className="relative w-full md:w-64">
                      <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search ID, Bill #, Table..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-9 text-xs h-9"
                      />
                    </div>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="border rounded-md px-3 text-xs h-9 bg-background"
                    >
                      <option value="all">All Statuses</option>
                      <option value="PENDING">Pending</option>
                      <option value="PREPARING">Preparing</option>
                      <option value="READY">Ready</option>
                      <option value="DELIVERED">Delivered</option>
                      <option value="COMPLETED">Completed</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Order ID</TableHead>
                        <TableHead>Bill Number</TableHead>
                        <TableHead>Table / Room</TableHead>
                        <TableHead>Items Count</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Payment Method</TableHead>
                        <TableHead>Date & Time</TableHead>
                        <TableHead className="text-right">
                          Total Amount
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredOrders.map((order) => (
                        <TableRow key={order.id}>
                          <TableCell className="font-bold">
                            #{order.id}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {order.billNumber || "—"}
                          </TableCell>
                          <TableCell>
                            {order.table?.tableNumber ? (
                              <Badge variant="outline" className="gap-1">
                                <TableIcon className="h-3 w-3" /> Table{" "}
                                {order.table.tableNumber}
                              </Badge>
                            ) : order.room?.roomNumber ? (
                              <Badge
                                variant="outline"
                                className="gap-1 bg-purple-50 text-purple-700"
                              >
                                <BedDouble className="h-3 w-3" /> Room{" "}
                                {order.room.roomNumber}
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground text-xs">
                                Direct / Counter
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            {order.orderItems?.length || 0} items
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                order.status === "COMPLETED"
                                  ? "default"
                                  : order.status === "CANCELLED"
                                    ? "destructive"
                                    : "secondary"
                              }
                              className={
                                order.status === "COMPLETED"
                                  ? "bg-emerald-600 text-white"
                                  : order.status === "DELIVERED"
                                    ? "bg-blue-600 text-white"
                                    : order.status === "PREPARING"
                                      ? "bg-amber-500 text-white"
                                      : ""
                              }
                            >
                              {order.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="capitalize text-xs">
                            {order.paymentDetails?.paymentMethod || "—"}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {new Date(order.createdAt).toLocaleString()}
                          </TableCell>
                          <TableCell className="text-right font-bold">
                            ₹{order.total || 0}
                          </TableCell>
                        </TableRow>
                      ))}
                      {filteredOrders.length === 0 && (
                        <TableRow>
                          <TableCell
                            colSpan={8}
                            className="text-center text-muted-foreground py-8"
                          >
                            No restaurant orders match your criteria.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* MENU & TOP ITEMS TAB */}
          <TabsContent value="menu" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <ShoppingBag className="h-5 w-5 text-primary" />
                  Top Selling Menu Items & Details
                </CardTitle>
                <CardDescription>
                  Complete list of menu items sorted by total order quantity
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Rank</TableHead>
                      <TableHead>Item Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Quantity Sold</TableHead>
                      <TableHead className="text-right">
                        Total Revenue
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {topSellingItems.map((item, index) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-bold text-muted-foreground">
                          #{index + 1}
                        </TableCell>
                        <TableCell className="font-semibold">
                          {item.name}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{item.category}</Badge>
                        </TableCell>
                        <TableCell>₹{item.price}</TableCell>
                        <TableCell className="font-medium">
                          {item.quantity} units
                        </TableCell>
                        <TableCell className="text-right font-bold text-emerald-600">
                          ₹{item.revenue}
                        </TableCell>
                      </TableRow>
                    ))}
                    {topSellingItems.length === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="text-center text-muted-foreground py-8"
                        >
                          No menu sales details available yet.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* STAFF & FACILITIES TAB */}
          <TabsContent value="staff" className="space-y-6">
            {/* Staff Distribution Analytics */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  Staff Overview
                </CardTitle>
                <CardDescription>
                  Breakdown of restaurant system users and staff
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <Card className="bg-blue-50/70 border-blue-200">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-medium text-blue-600">
                          Total Users
                        </p>
                        <p className="text-2xl font-bold text-blue-900">
                          {users.length}
                        </p>
                      </div>
                      <Users className="h-8 w-8 text-blue-600" />
                    </CardContent>
                  </Card>

                  <Card className="bg-amber-50/70 border-amber-200">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-medium text-amber-600">
                          Chefs
                        </p>
                        <p className="text-2xl font-bold text-amber-900">
                          {chefCount}
                        </p>
                      </div>
                      <ChefHat className="h-8 w-8 text-amber-600" />
                    </CardContent>
                  </Card>

                  <Card className="bg-emerald-50/70 border-emerald-200">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-medium text-emerald-600">
                          Waiters
                        </p>
                        <p className="text-2xl font-bold text-emerald-900">
                          {waiterCount}
                        </p>
                      </div>
                      <Users className="h-8 w-8 text-emerald-600" />
                    </CardContent>
                  </Card>

                  <Card className="bg-purple-50/70 border-purple-200">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-medium text-purple-600">
                          Admins
                        </p>
                        <p className="text-2xl font-bold text-purple-900">
                          {adminCount}
                        </p>
                      </div>
                      <Users className="h-8 w-8 text-purple-600" />
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>

            {/* Table & Room Facility Details */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Tables Detail List */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <TableIcon className="h-5 w-5 text-primary" />
                    Tables Facilities Detail
                  </CardTitle>
                  <CardDescription>
                    Status and details of restaurant dining tables
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Table #</TableHead>
                        <TableHead>Capacity</TableHead>
                        <TableHead>Section / Floor</TableHead>
                        <TableHead className="text-right">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {tables.map((tbl) => (
                        <TableRow key={tbl.id}>
                          <TableCell className="font-bold">
                            Table {tbl.tableNumber}
                          </TableCell>
                          <TableCell>{tbl.capacity || 4} Guests</TableCell>
                          <TableCell>{tbl.section || "Main Dining"}</TableCell>
                          <TableCell className="text-right">
                            <Badge
                              variant={
                                tbl.isOccupied ? "destructive" : "outline"
                              }
                            >
                              {tbl.isOccupied ? "Occupied" : "Available"}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                      {tables.length === 0 && (
                        <TableRow>
                          <TableCell
                            colSpan={4}
                            className="text-center text-muted-foreground py-4"
                          >
                            No table facilities configured.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              {/* Rooms Facilities Detail */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Building className="h-5 w-5 text-primary" />
                    Room Facilities Detail
                  </CardTitle>
                  <CardDescription>
                    Hotel rooms and occupancy data
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Room #</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead className="text-right">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rooms.map((rm) => (
                        <TableRow key={rm.id}>
                          <TableCell className="font-bold">
                            Room {rm.roomNumber}
                          </TableCell>
                          <TableCell>
                            {rm.type?.name || rm.roomType || "Standard"}
                          </TableCell>
                          <TableCell className="text-right">
                            <Badge
                              variant={
                                rm.status === "OCCUPIED"
                                  ? "destructive"
                                  : rm.status === "VACANT"
                                    ? "default"
                                    : "secondary"
                              }
                            >
                              {rm.status || "VACANT"}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                      {rooms.length === 0 && (
                        <TableRow>
                          <TableCell
                            colSpan={3}
                            className="text-center text-muted-foreground py-4"
                          >
                            No room facilities configured.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
