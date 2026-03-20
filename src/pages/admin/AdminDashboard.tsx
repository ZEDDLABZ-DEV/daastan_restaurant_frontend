import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { authApi } from "../../lib/api/user";
import { menuItemsApi } from "../../lib/api/menuItems";
import { tablesApi } from "../../lib/api/tables";
import { categoriesApi } from "../../lib/api/categories";
import { pulseApi } from '../../lib/api/pulse';
import {
  ChefHat,
  Users,
  Receipt,
  Utensils,
  Table,
  FileText,
  Loader2,
  Calculator,
  TrendingUp,
  Wallet,
  DollarSign,
  Printer,
  Activity,
  CheckCircle,
  BedDouble,
  Table as TableIcon,
  IndianRupee,
  BadgeIndianRupee,
  Wifi,
  WifiOff,
  Clock,
  UserCheck,
  Shield,
  ShoppingCart,
  RefreshCw,
  Building2,
  LayoutGrid,
  ShoppingBag
} from "lucide-react";
import { Button } from "../../components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { Skeleton } from '../../components/ui/skeleton';
import { Badge } from "../../components/ui/badge";
import { Avatar, AvatarFallback } from "../../components/ui/avatar";
import { RolePermissionManager } from "../../components/admin/RolePermissionManager";

interface User {
  id: number;
  name: string;
  email: string;
  role: number;
}

interface ActiveUser {
  userId: number;
  name: string;
  email: string;
  role: number;
  roleName: string;
  lastSeen: string;
}

export default function AdminDashboard() {
  const [users, setUsers] = useState<User[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [tables, setTables] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [pulseMetrics, setPulseMetrics] = useState<any>(null);
  const [activeUsers, setActiveUsers] = useState<ActiveUser[]>([]);
  const [activeUsersLoading, setActiveUsersLoading] = useState(false);
  const [showRolePermissions, setShowRolePermissions] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);

        // Fetch all data in parallel
        const [usersData, itemsData, tablesData, categoriesData] = await Promise.all([
          authApi.getAllUsers(),
          menuItemsApi.getAll(),
          tablesApi.getAll(),
          categoriesApi.getAll(),
        ]);

        setUsers(Array.isArray(usersData) ? usersData : []);
        setItems(Array.isArray(itemsData) ? itemsData : []);
        setTables(Array.isArray(tablesData) ? tablesData : []);
        setCategories(Array.isArray(categoriesData) ? categoriesData : []);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  useEffect(() => {
    pulseApi.getMetrics().then(setPulseMetrics).catch(() => {});
  }, []);

  // Fetch active users
  const fetchActiveUsers = async () => {
    try {
      setActiveUsersLoading(true);
      const response = await authApi.getActiveUsers();
      setActiveUsers(response.activeUsers || []);
    } catch (error) {
      console.error("Error fetching active users:", error);
    } finally {
      setActiveUsersLoading(false);
    }
  };

  // Fetch active users on mount and set up interval
  useEffect(() => {
    fetchActiveUsers();
    const interval = setInterval(fetchActiveUsers, 30000); // Update every 30 seconds
    return () => clearInterval(interval);
  }, []);

  // Update user activity
  useEffect(() => {
    const updateActivity = async () => {
      try {
        await authApi.updateActivity();
      } catch (error) {
        console.error("Error updating activity:", error);
      }
    };

    updateActivity();
    const interval = setInterval(updateActivity, 60000); // Update activity every minute
    return () => clearInterval(interval);
  }, []);

  // Calculate user stats
  const chefCount = Array.isArray(users) ? users.filter(user => user.role === 1).length : 0;
  const waiterCount = Array.isArray(users) ? users.filter(user => user.role === 2).length : 0;
  const adminCount = Array.isArray(users) ? users.filter(user => user.role === 0).length : 0;
  const customerCount = Array.isArray(users) ? users.filter(user => user.role === 3).length : 0;

  // Calculate item stats
  const availableItems = Array.isArray(items) ? items.filter(item => item.isAvailable).length : 0;
  const unavailableItems = Array.isArray(items) ? items.length - availableItems : 0;

  const getRoleBadge = (roleName: string) => {
    const roleConfig = {
      admin: { color: "bg-red-100 text-red-800 border-red-200", icon: Shield },
      chef: { color: "bg-orange-100 text-orange-800 border-orange-200", icon: ChefHat },
      waiter: { color: "bg-blue-100 text-blue-800 border-blue-200", icon: UserCheck },
      "pos-admin": { color: "bg-purple-100 text-purple-800 border-purple-200", icon: ShoppingCart },
      "pos-cashier": { color: "bg-green-100 text-green-800 border-green-200", icon: ShoppingCart },
      "pos-supervisor": { color: "bg-yellow-100 text-yellow-800 border-yellow-200", icon: ShoppingCart },
      "pos-manager": { color: "bg-indigo-100 text-indigo-800 border-indigo-200", icon: ShoppingCart },
      customer: { color: "bg-gray-100 text-gray-800 border-gray-200", icon: Users },
    };

    const config = roleConfig[roleName as keyof typeof roleConfig];
    if (!config) return null;
    
    const IconComponent = config.icon;
    return (
      <Badge className={`${config.color} flex items-center gap-1`}>
        <IconComponent className="h-3 w-3" />
        {roleName.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
      </Badge>
    );
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const lastSeen = new Date(timestamp);
    const diffInSeconds = Math.floor((now.getTime() - lastSeen.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    return `${Math.floor(diffInSeconds / 3600)}h ago`;
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center h-full min-h-[400px]">
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Loading dashboard data...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>

            <Link to="/admin/categories?tId=123456643">Temp</Link>
            <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
            <p className="text-muted-foreground">Welcome to your administration dashboard.</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => navigate("/admin/reports")} variant="outline">
              <FileText size={20} className="mr-2" />
              View Reports
            </Button>
            <Button onClick={() => navigate("/waiter/ordersKOT")}>
              <Printer size={20} className="mr-2" />
              Print KOT
            </Button>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="mb-8">
          {pulseMetrics === null ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-28 bg-gray-200 rounded-xl shadow" />
              ))}
            </div>
          ) : (
            (pulseMetrics.totalOrders === 0 && pulseMetrics.activeOrders === 0 && pulseMetrics.completedOrders === 0) ? (
              <div className="text-center text-gray-500 py-8">No metrics available yet. Add some orders, rooms, or tables to see data here!</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                <div className="rounded-xl shadow bg-gradient-to-br from-blue-50 to-blue-100 p-6 flex flex-col items-start">
                  <div className="flex items-center gap-2 mb-2 text-blue-600">
                    <TrendingUp className="h-6 w-6" />Total Orders
                  </div>
                  <div className="text-3xl font-bold text-blue-900">{pulseMetrics.totalOrders}</div>
                </div>
                <div className="rounded-xl shadow bg-gradient-to-br from-yellow-50 to-yellow-100 p-6 flex flex-col items-start">
                  <div className="flex items-center gap-2 mb-2 text-yellow-600">
                    <Activity className="h-6 w-6" />Active Orders
                  </div>
                  <div className="text-3xl font-bold text-yellow-900">{pulseMetrics.activeOrders}</div>
                </div>
                <div className="rounded-xl shadow bg-gradient-to-br from-green-50 to-green-100 p-6 flex flex-col items-start">
                  <div className="flex items-center gap-2 mb-2 text-green-600">
                    <CheckCircle className="h-6 w-6" />Completed Orders
                  </div>
                  <div className="text-3xl font-bold text-green-900">{pulseMetrics.completedOrders}</div>
                </div>
                <div className="rounded-xl shadow bg-gradient-to-br from-purple-50 to-purple-100 p-6 flex flex-col items-start">
                  <div className="flex items-center gap-2 mb-2 text-purple-600">
                    <BadgeIndianRupee className="h-6 w-6" />Total Revenue
                  </div>
                  <div className="text-3xl font-bold text-purple-900">₹{pulseMetrics.totalRevenue}</div>
                </div>
                <div className="rounded-xl shadow bg-gradient-to-br from-pink-50 to-pink-100 p-6 flex flex-col items-start">
                  <div className="flex items-center gap-2 mb-2 text-pink-600">
                    <BedDouble className="h-6 w-6" />Occupied Rooms
                  </div>
                  <div className="text-3xl font-bold text-pink-900">{pulseMetrics.occupiedRooms}</div>
                </div>
                <div className="rounded-xl shadow bg-gradient-to-br from-indigo-50 to-indigo-100 p-6 flex flex-col items-start">
                  <div className="flex items-center gap-2 mb-2 text-indigo-600">
                    <TableIcon className="h-6 w-6" />Occupied Tables
                  </div>
                  <div className="text-3xl font-bold text-indigo-900">{pulseMetrics.occupiedTables}</div>
                </div>
              </div>
            )
          )}
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Active Users */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Users className="h-5 w-5 text-primary" />
                      Active Users
                    </CardTitle>
                    <CardDescription>Users currently active in the system</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className="border-green-500 bg-green-50 text-green-700 flex items-center gap-1"
                    >
                      <div className="relative">
                        <Wifi className="h-3 w-3" />
                        <span className="absolute top-0 right-0 h-1.5 w-1.5 rounded-full bg-green-500 animate-ping"></span>
                      </div>
                      Live
                    </Badge>
                    <Button onClick={fetchActiveUsers} variant="outline" size="sm">
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {activeUsersLoading ? (
                  <div className="flex justify-center items-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                ) : activeUsers.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>No active users at the moment.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {activeUsers.slice(0, 5).map((user) => (
                      <div key={user.userId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                              {getInitials(user.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-sm">{user.name}</p>
                            <p className="text-xs text-gray-500">{user.email}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {getRoleBadge(user.roleName)}
                          <div className="text-xs text-gray-500">
                            {formatTimeAgo(user.lastSeen)}
                          </div>
                        </div>
                      </div>
                    ))}
                    {activeUsers.length > 5 && (
                      <div className="text-center pt-2">
                        <p className="text-sm text-gray-500">
                          +{activeUsers.length - 5} more active users
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Quick Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-4"
          >
            <Card className="bg-gradient-to-br from-emerald-50 to-background">
              <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-md font-medium">Users</CardTitle>
                <Users className="h-5 w-5 text-emerald-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{Array.isArray(users) ? users.length : 0}</div>
                <p className="text-xs text-muted-foreground">Total registered users</p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-amber-50 to-background">
              <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-md font-medium">Items</CardTitle>
                <Utensils className="h-5 w-5 text-amber-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{Array.isArray(items) ? items.length : 0}</div>
                <p className="text-xs text-muted-foreground">Menu items total</p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-rose-50 to-background">
              <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-md font-medium">Tables</CardTitle>
                <Table className="h-5 w-5 text-rose-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{Array.isArray(tables) ? tables.length : 0}</div>
                <p className="text-xs text-muted-foreground">Total restaurant tables</p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-violet-50 to-background">
              <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-md font-medium">Categories</CardTitle>
                <FileText className="h-5 w-5 text-violet-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{Array.isArray(categories) ? categories.length : 0}</div>
                <p className="text-xs text-muted-foreground">Menu categories</p>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common administrative tasks</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Button 
                  onClick={() => navigate("/admin/users")} 
                  variant="outline" 
                  className="h-20 flex flex-col gap-2"
                >
                  <Users className="h-6 w-6" />
                  <span>Manage Users</span>
                </Button>
                <Button 
                  onClick={() => navigate("/admin/reports")} 
                  variant="outline" 
                  className="h-20 flex flex-col gap-2"
                >
                  <FileText className="h-6 w-6" />
                  <span>View Reports</span>
                </Button>
                <Button 
                  onClick={() => navigate("/admin/categories")} 
                  variant="outline" 
                  className="h-20 flex flex-col gap-2"
                >
                  <LayoutGrid className="h-6 w-6" />
                  <span>Categories</span>
                </Button>
                <Button 
                  onClick={() => navigate("/admin/items")} 
                  variant="outline" 
                  className="h-20 flex flex-col gap-2"
                >
                  <ShoppingBag className="h-6 w-6" />
                  <span>Items</span>
                </Button>
                <Button 
                  onClick={() => setShowRolePermissions(true)} 
                  variant="outline" 
                  className="h-20 flex flex-col gap-2"
                >
                  <Shield className="h-6 w-6" />
                  <span>Role Permissions</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Role Permission Manager Dialog */}
      {showRolePermissions && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg w-full max-w-7xl max-h-[90vh] overflow-hidden">
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-2xl font-bold">Role Permission Management</h2>
              <Button
                variant="outline"
                onClick={() => setShowRolePermissions(false)}
              >
                Close
              </Button>
            </div>
            <div className="overflow-y-auto max-h-[calc(90vh-120px)]">
              <RolePermissionManager />
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
} 