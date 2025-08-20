import {
  CheckCircle,
  Clock,
  Download,
  Edit,
  Loader2,
  Plus,
  Trash,
  User,
  Search,
  Filter,
  Grid3X3,
  List,
  Table as TableIcon,
  RefreshCw,
  Calendar as CalendarIcon,
  Users,
  Timer,
  TrendingUp,
  AlertCircle,
  CheckSquare,
  Square,
  MoreHorizontal,
  Eye,
  BarChart3,
  Activity,
  XCircle,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { AdminLayout } from "../../components/layout/AdminLayout";
import { Button } from "../../components/ui/button";
import { Calendar } from "../../components/ui/calendar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../../components/ui/dialog";
import { Input } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "../../components/ui/avatar";
import { Separator } from "../../components/ui/separator";

// Dummy data for UI prototyping
const dummyShifts = [
  {
    id: 1,
    user: { id: 1, name: "John Doe", email: "john@example.com", avatar: null },
    startTime: "2024-07-21T14:30:00Z",
    endTime: "2024-07-21T22:30:00Z",
    isActive: false,
  },
  {
    id: 2,
    user: { id: 2, name: "Jane Smith", email: "jane@example.com", avatar: null },
    startTime: "2024-07-21T15:30:00Z",
    endTime: null,
    isActive: true,
  },
  {
    id: 3,
    user: { id: 3, name: "Mike Johnson", email: "jane@example.com", avatar: null },
    startTime: "2024-07-21T08:00:00Z",
    endTime: "2024-07-21T16:00:00Z",
    isActive: false,
  },
  {
    id: 4,
    user: { id: 4, name: "Sarah Wilson", email: "sarah@example.com", avatar: null },
    startTime: "2024-07-21T12:00:00Z",
    endTime: null,
    isActive: true,
  },
];

const dummyUsers = [
  { id: 1, name: "John Doe", email: "john@example.com" },
  { id: 2, name: "Jane Smith", email: "jane@example.com" },
  { id: 3, name: "Mike Johnson", email: "mike@example.com" },
  { id: 4, name: "Sarah Wilson", email: "sarah@example.com" },
];

export default function ShiftManagementPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const [shifts, setShifts] = useState(dummyShifts);
  const [loading] = useState(false);
  const [users, setUsers] = useState(dummyUsers);
  const [employees, setEmployees] = useState([]);
  const [attendanceData, setAttendanceData] = useState({});
  const [employeeStatus, setEmployeeStatus] = useState({});
  const [attendanceDialogOpen, setAttendanceDialogOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [attendanceForm, setAttendanceForm] = useState({ date: '', status: 'PRESENT', checkInTime: '', checkOutTime: '', notes: '' });
  
  // URL parameter states
  const [currentTab, setCurrentTab] = useState(searchParams.get("tab") || "overview");
  const [searchQuery, setSearchQuery] = useState(searchParams.get("search") || "");
  const [filterUser, setFilterUser] = useState(searchParams.get("user") || "all");
  const [filterStatus, setFilterStatus] = useState(searchParams.get("status") || "all");
  const [filterDate, setFilterDate] = useState<Date | null>(
    searchParams.get("date") ? new Date(searchParams.get("date")!) : null
  );
  const [viewMode, setViewMode] = useState<"grid" | "list" | "table">(
    (searchParams.get("view") as "grid" | "list" | "table") || "table"
  );
  
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editShift, setEditShift] = useState<(typeof dummyShifts)[0] | null>(null);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedShift, setSelectedShift] = useState<(typeof dummyShifts)[0] | null>(null);
  const [shiftDetailsOpen, setShiftDetailsOpen] = useState(false);



  // URL parameter management
  const updateURLParams = (key: string, value: string | null) => {
    const newSearchParams = new URLSearchParams(searchParams);
    if (value && value !== "") {
      newSearchParams.set(key, value);
    } else {
      newSearchParams.delete(key);
    }
    setSearchParams(newSearchParams);
  };

  const handleTabChange = (value: string) => {
    setCurrentTab(value);
    updateURLParams("tab", value);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    updateURLParams("search", value || null);
  };

  const handleUserFilterChange = (value: string) => {
    setFilterUser(value);
    updateURLParams("user", value === "all" ? null : value);
  };

  const handleStatusFilterChange = (value: string) => {
    setFilterStatus(value);
    updateURLParams("status", value === "all" ? null : value);
  };

  const handleDateFilterChange = (date: Date | null) => {
    setFilterDate(date);
    updateURLParams("date", date ? date.toISOString().split('T')[0] : null);
  };

  const handleViewModeChange = (mode: "grid" | "list" | "table") => {
    setViewMode(mode);
    updateURLParams("view", mode);
  };

  // Helper functions
  const getStatusBadge = (isActive: boolean) => {
    return isActive ? (
      <Badge variant="default" className="bg-green-100 text-green-700 hover:bg-green-100">
        <Clock className="h-3 w-3 mr-1" />
        Active
      </Badge>
    ) : (
      <Badge variant="secondary" className="bg-gray-100 text-gray-600 hover:bg-gray-100">
        <CheckCircle className="h-3 w-3 mr-1" />
        Completed
      </Badge>
    );
  };

  // Attendance management functions
  const handleAttendanceSubmit = async () => {
    try {
      // Here you would typically call an API to save attendance
      const attendanceRecord = {
        employeeId: selectedEmployee.id,
        ...attendanceForm,
        date: new Date(attendanceForm.date).toISOString()
      };
      
      // Update local state
      setAttendanceData(prev => ({
        ...prev,
        [`${selectedEmployee.id}-${attendanceForm.date}`]: attendanceRecord
      }));
      
      // Update employee status
      setEmployeeStatus(prev => ({
        ...prev,
        [selectedEmployee.id]: attendanceForm.status
      }));
      
      toast.success('Attendance recorded successfully');
      setAttendanceDialogOpen(false);
      setAttendanceForm({ date: '', status: 'PRESENT', checkInTime: '', checkOutTime: '', notes: '' });
      setSelectedEmployee(null);
    } catch (error) {
      toast.error('Failed to record attendance');
    }
  };

  const openAttendanceDialog = (employee) => {
    setSelectedEmployee(employee);
    setAttendanceForm({
      date: new Date().toISOString().split('T')[0],
      status: 'PRESENT',
      checkInTime: new Date().toTimeString().slice(0, 5),
      checkOutTime: '',
      notes: ''
    });
    setAttendanceDialogOpen(true);
  };

  const getAttendanceStatusBadge = (status) => {
    const statusConfig = {
      'PRESENT': { color: 'bg-green-100 text-green-700', icon: CheckCircle },
      'ABSENT': { color: 'bg-red-100 text-red-700', icon: XCircle },
      'LATE': { color: 'bg-yellow-100 text-yellow-700', icon: Clock },
      'HALF_DAY': { color: 'bg-orange-100 text-orange-700', icon: Timer },
      'ON_LEAVE': { color: 'bg-blue-100 text-blue-700', icon: CalendarIcon }
    };
    
    const config = statusConfig[status] || statusConfig['PRESENT'];
    const IconComponent = config.icon;
    
    return (
      <Badge className={`${config.color} flex items-center gap-1`}>
        <IconComponent className="h-3 w-3" />
        {status}
      </Badge>
    );
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  // Statistics calculation
  const stats = {
    totalShifts: shifts.length,
    activeShifts: shifts.filter(s => s.isActive).length,
    completedShifts: shifts.filter(s => !s.isActive).length,
    totalUsers: users.length,
    averageDuration: shifts.filter(s => s.endTime).length > 0 
      ? Math.round(shifts.filter(s => s.endTime).reduce((acc, s) => {
          const start = new Date(s.startTime).getTime();
          const end = new Date(s.endTime!).getTime();
          return acc + (end - start);
        }, 0) / shifts.filter(s => s.endTime).length / 3600000)
      : 0,
  };

  // Filtered shifts
  const filteredShifts = shifts.filter((shift) => {
    if (searchQuery && !shift.user.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (filterUser !== "all" && shift.user.id !== Number(filterUser)) return false;
    if (filterStatus === "active" && !shift.isActive) return false;
    if (filterStatus === "completed" && shift.isActive) return false;
    if (filterDate && shift.startTime.slice(0, 10) !== filterDate.toISOString().slice(0, 10)) return false;
    return true;
  });

  // Format time
  const formatTime = (iso: string | null) =>
    iso ? new Date(iso).toLocaleString() : "--";
    
  const getDuration = (start: string | null, end: string | null) => {
    if (!start) return "--";
    const s = new Date(start);
    const e = end ? new Date(end) : new Date();
    const ms = e.getTime() - s.getTime();
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    return `${h}h ${m}m`;
  };

  // UI handlers
  const handleEdit = (shift: (typeof dummyShifts)[0]) => {
    setEditShift(shift);
    setEditDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    setShifts(shifts.filter((s) => s.id !== id));
    toast.success("Shift deleted");
  };

  const handleEndShift = (id: number) => {
    setShifts(
      shifts.map((s) =>
        s.id === id
          ? { ...s, endTime: new Date().toISOString(), isActive: false }
          : s
      )
    );
    toast.success("Shift ended");
  };

  const handleAdd = () => {
    setAddDialogOpen(true);
  };

  const handleViewShift = (shift: (typeof dummyShifts)[0]) => {
    setSelectedShift(shift);
    setShiftDetailsOpen(true);
  };

  // CSV Export
  const downloadCSV = () => {
    if (!filteredShifts.length) return;
    const header = ["Worker", "Start Time", "End Time", "Duration", "Status"];
    const rows = filteredShifts.map((shift) => [
      shift.user.name,
      formatTime(shift.startTime),
      formatTime(shift.endTime),
      getDuration(shift.startTime, shift.endTime),
      shift.isActive ? "Active" : "Completed",
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((x) => `"${x}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "shifts.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout>
      <div className="p-6 flex flex-col gap-6">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Shift Management</h1>
            <p className="text-muted-foreground mt-1">
              Track and manage all worker shifts with real-time monitoring
            </p>
          </div>
          <Button onClick={handleAdd} className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Add Shift
          </Button>
        </div>

        {/* Statistics Dashboard */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-blue-700">Total Shifts</CardTitle>
              <BarChart3 className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-900">{stats.totalShifts}</div>
              <p className="text-xs text-blue-600 mt-1">All time shifts</p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-green-700">Active Shifts</CardTitle>
              <Activity className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-900">{stats.activeShifts}</div>
              <p className="text-xs text-green-600 mt-1">Currently running</p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-purple-700">Completed</CardTitle>
              <CheckCircle className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-900">{stats.completedShifts}</div>
              <p className="text-xs text-purple-600 mt-1">Finished shifts</p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-orange-700">Avg Duration</CardTitle>
              <Timer className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-900">{stats.averageDuration}h</div>
              <p className="text-xs text-orange-600 mt-1">Per completed shift</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content with Tabs */}
        <Tabs value={currentTab} onValueChange={handleTabChange} className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="attendance" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Employee Status & Attendance
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            {/* Search and Filters */}
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                  <div className="flex flex-col sm:flex-row gap-4 flex-1">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                      <Input
                        placeholder="Search shifts by worker name..."
                        value={searchQuery}
                        onChange={(e) => handleSearchChange(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                    
                    <Select value={filterUser} onValueChange={handleUserFilterChange}>
                      <SelectTrigger className="w-40">
                        <Filter className="h-4 w-4 mr-2" />
                        <SelectValue placeholder="All Users" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Users</SelectItem>
                        {users.map((u) => (
                          <SelectItem key={u.id} value={u.id.toString()}>
                            {u.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    <Select value={filterStatus} onValueChange={handleStatusFilterChange}>
                      <SelectTrigger className="w-32">
                        <SelectValue placeholder="All Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      <Button
                        variant={viewMode === "grid" ? "default" : "outline"}
                        size="sm"
                        onClick={() => handleViewModeChange("grid")}
                      >
                        <Grid3X3 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant={viewMode === "list" ? "default" : "outline"}
                        size="sm"
                        onClick={() => handleViewModeChange("list")}
                      >
                        <List className="h-4 w-4" />
                      </Button>
                      <Button
                        variant={viewMode === "table" ? "default" : "outline"}
                        size="sm"
                        onClick={() => handleViewModeChange("table")}
                      >
                        <TableIcon className="h-4 w-4" />
                      </Button>
                    </div>
                    
                    <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={downloadCSV}
                      disabled={filteredShifts.length === 0}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Export
                    </Button>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent>
                {/* Date Filter */}
                <div className="mb-4">
                  <label className="text-sm font-medium mb-2 block">Filter by Date</label>
                  <Calendar
                    selected={filterDate || undefined}
                    onSelect={(date: Date | undefined) => handleDateFilterChange(date || null)}
                    className="rounded-md border"
                  />
                </div>

                {/* Shifts Display */}
                {loading ? (
                  <div className="flex justify-center items-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>
                ) : filteredShifts.length === 0 ? (
                  <div className="text-center py-12">
                    <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-muted-foreground mb-2">No shifts found</h3>
                    <p className="text-muted-foreground">Try adjusting your filters or add a new shift.</p>
                  </div>
                ) : (
                  <>
                    {/* Grid View */}
                    {viewMode === "grid" && (
                      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {filteredShifts.map((shift) => (
                          <Card key={shift.id} className="hover:shadow-md transition-shadow">
                            <CardHeader className="pb-3">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <Avatar className="h-10 w-10">
                                    <AvatarImage src={shift.user.avatar || undefined} />
                                    <AvatarFallback className="bg-primary/10 text-primary">
                                      {getInitials(shift.user.name)}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div>
                                    <CardTitle className="text-base">{shift.user.name}</CardTitle>
                                    <CardDescription className="text-xs">{shift.user.email}</CardDescription>
                                  </div>
                                </div>
                                {getStatusBadge(shift.isActive)}
                              </div>
                            </CardHeader>
                            <CardContent className="space-y-3">
                              <div className="grid grid-cols-2 gap-2 text-sm">
                                <div>
                                  <span className="text-muted-foreground">Start:</span>
                                  <p className="font-medium">{formatTime(shift.startTime)}</p>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">End:</span>
                                  <p className="font-medium">{formatTime(shift.endTime)}</p>
                                </div>
                              </div>
                              <div>
                                <span className="text-muted-foreground text-sm">Duration:</span>
                                <p className="font-medium">{getDuration(shift.startTime, shift.endTime)}</p>
                              </div>
                              <Separator />
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleViewShift(shift)}
                                  className="flex-1"
                                >
                                  <Eye className="h-4 w-4 mr-1" />
                                  View
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleEdit(shift)}
                                  className="flex-1"
                                >
                                  <Edit className="h-4 w-4 mr-1" />
                                  Edit
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => handleDelete(shift.id)}
                                >
                                  <Trash className="h-4 w-4" />
                                </Button>
                              </div>
                              {shift.isActive && (
                                <Button
                                  size="sm"
                                  onClick={() => handleEndShift(shift.id)}
                                  className="w-full bg-primary text-white hover:bg-primary/90"
                                >
                                  <Clock className="h-4 w-4 mr-1" />
                                  End Shift
                                </Button>
                              )}
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}

                    {/* List View */}
                    {viewMode === "list" && (
                      <div className="space-y-3">
                        {filteredShifts.map((shift) => (
                          <Card key={shift.id} className="hover:shadow-md transition-shadow">
                            <CardContent className="p-4">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                  <Avatar className="h-10 w-10">
                                    <AvatarImage src={shift.user.avatar || undefined} />
                                    <AvatarFallback className="bg-primary/10 text-primary">
                                      {getInitials(shift.user.name)}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div>
                                    <h4 className="font-semibold">{shift.user.name}</h4>
                                    <p className="text-sm text-muted-foreground">{shift.user.email}</p>
                                  </div>
                                </div>
                                
                                <div className="flex items-center gap-6">
                                  <div className="text-center">
                                    <p className="text-sm text-muted-foreground">Start</p>
                                    <p className="font-medium text-sm">{formatTime(shift.startTime)}</p>
                                  </div>
                                  <div className="text-center">
                                    <p className="text-sm text-muted-foreground">End</p>
                                    <p className="font-medium text-sm">{formatTime(shift.endTime)}</p>
                                  </div>
                                  <div className="text-center">
                                    <p className="text-sm text-muted-foreground">Duration</p>
                                    <p className="font-medium text-sm">{getDuration(shift.startTime, shift.endTime)}</p>
                                  </div>
                                  {getStatusBadge(shift.isActive)}
                                  
                                  <div className="flex gap-2">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleViewShift(shift)}
                                    >
                                      <Eye className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleEdit(shift)}
                                    >
                                      <Edit className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="destructive"
                                      onClick={() => handleDelete(shift.id)}
                                    >
                                      <Trash className="h-4 w-4" />
                                    </Button>
                                    {shift.isActive && (
                                      <Button
                                        size="sm"
                                        onClick={() => handleEndShift(shift.id)}
                                        className="bg-primary text-white hover:bg-primary/90"
                                      >
                                        <Clock className="h-4 w-4" />
                                      </Button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}

                    {/* Table View */}
                    {viewMode === "table" && (
                      <div className="rounded-md border">
                        <table className="min-w-full text-sm">
                          <thead>
                            <tr className="border-b bg-muted/50">
                              <th className="text-left p-3 font-medium">Worker</th>
                              <th className="text-left p-3 font-medium">Start Time</th>
                              <th className="text-left p-3 font-medium">End Time</th>
                              <th className="text-left p-3 font-medium">Duration</th>
                              <th className="text-left p-3 font-medium">Status</th>
                              <th className="text-left p-3 font-medium">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredShifts.map((shift) => (
                              <tr key={shift.id} className="border-b hover:bg-muted/20 transition">
                                <td className="p-3">
                                  <div className="flex items-center gap-3">
                                    <Avatar className="h-8 w-8">
                                      <AvatarImage src={shift.user.avatar || undefined} />
                                      <AvatarFallback className="bg-primary/10 text-primary text-xs">
                                        {getInitials(shift.user.name)}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <p className="font-medium">{shift.user.name}</p>
                                      <p className="text-xs text-muted-foreground">{shift.user.email}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="p-3">{formatTime(shift.startTime)}</td>
                                <td className="p-3">{formatTime(shift.endTime)}</td>
                                <td className="p-3">{getDuration(shift.startTime, shift.endTime)}</td>
                                <td className="p-3">{getStatusBadge(shift.isActive)}</td>
                                <td className="p-3">
                                  <div className="flex gap-2">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleViewShift(shift)}
                                    >
                                      <Eye className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleEdit(shift)}
                                    >
                                      <Edit className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="destructive"
                                      onClick={() => handleDelete(shift.id)}
                                    >
                                      <Trash className="h-4 w-4" />
                                    </Button>
                                    {shift.isActive && (
                                      <Button
                                        size="sm"
                                        onClick={() => handleEndShift(shift.id)}
                                        className="bg-primary text-white hover:bg-primary/90"
                                      >
                                        <Clock className="h-4 w-4" />
                                      </Button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Shift Analytics</CardTitle>
                <CardDescription>
                  Detailed insights and analytics for shift management
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <TrendingUp className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-muted-foreground mb-2">Analytics Coming Soon</h3>
                  <p className="text-muted-foreground">
                    Advanced analytics and reporting features will be available soon.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="attendance" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Users className="h-5 w-5" />
                      Employee Status & Attendance
                    </CardTitle>
                    <CardDescription>
                      Monitor employee attendance and current status
                    </CardDescription>
                  </div>
                  <Button onClick={() => setAttendanceDialogOpen(true)} variant="outline" size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    Record Attendance
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {shifts.map((shift) => (
                    <Card key={shift.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3 mb-3">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={shift.user.avatar || undefined} />
                            <AvatarFallback className="bg-primary/10 text-primary">
                              {getInitials(shift.user.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <h4 className="font-semibold text-sm">{shift.user.name}</h4>
                            <p className="text-xs text-muted-foreground">{shift.user.email}</p>
                          </div>
                        </div>
                        
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-xs text-muted-foreground">Shift Status:</span>
                            {getStatusBadge(shift.isActive)}
                          </div>
                          
                          <div className="flex justify-between items-center">
                            <span className="text-xs text-muted-foreground">Attendance:</span>
                            {getAttendanceStatusBadge(employeeStatus[shift.user.id] || 'PRESENT')}
                          </div>
                          
                          <div className="flex justify-between items-center">
                            <span className="text-xs text-muted-foreground">Today:</span>
                            <span className="text-xs font-medium">
                              {attendanceData[`${shift.user.id}-${new Date().toISOString().split('T')[0]}`]?.checkInTime || 'Not recorded'}
                            </span>
                          </div>
                        </div>
                        
                        <div className="mt-3 pt-3 border-t">
                          <Button
                            onClick={() => openAttendanceDialog(shift.user)}
                            size="sm"
                            variant="outline"
                            className="w-full"
                          >
                            <Clock className="h-3 w-3 mr-2" />
                            Record Attendance
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Edit Shift Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Shift</DialogTitle>
              <DialogDescription>
                Update the shift details for {editShift?.user.name}
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Start Time</label>
                <Input
                  type="datetime-local"
                  value={
                    editShift?.startTime
                      ? new Date(editShift.startTime).toISOString().slice(0, 16)
                      : ""
                  }
                  onChange={(e) =>
                    setEditShift((s) =>
                      s
                        ? {
                            ...s,
                            startTime: new Date(e.target.value).toISOString(),
                          }
                        : null
                    )
                  }
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">End Time</label>
                <Input
                  type="datetime-local"
                  value={
                    editShift?.endTime
                      ? new Date(editShift.endTime).toISOString().slice(0, 16)
                      : ""
                  }
                  onChange={(e) =>
                    setEditShift((s) =>
                      s
                        ? {
                            ...s,
                            endTime: new Date(e.target.value).toISOString(),
                          }
                        : null
                    )
                  }
                />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={() => setEditDialogOpen(false)} variant="outline">
                Cancel
              </Button>
              <Button
                onClick={() => {
                  setEditDialogOpen(false);
                  toast.success("Shift updated successfully");
                }}
              >
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add Shift Dialog */}
        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Shift</DialogTitle>
              <DialogDescription>
                Create a new shift assignment for an employee
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Select Employee</label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose an employee" />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((u) => (
                      <SelectItem key={u.id} value={u.id.toString()}>
                        {u.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Start Time</label>
                <Input type="datetime-local" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">End Time</label>
                <Input type="datetime-local" />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={() => setAddDialogOpen(false)} variant="outline">
                Cancel
              </Button>
              <Button
                onClick={() => {
                  setAddDialogOpen(false);
                  toast.success("Shift added successfully");
                }}
              >
                Add Shift
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Shift Details Dialog */}
        <Dialog open={shiftDetailsOpen} onOpenChange={setShiftDetailsOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Shift Details</DialogTitle>
              <DialogDescription>
                Detailed information about the selected shift
              </DialogDescription>
            </DialogHeader>
            {selectedShift && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={selectedShift.user.avatar || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {getInitials(selectedShift.user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h4 className="font-semibold">{selectedShift.user.name}</h4>
                    <p className="text-sm text-muted-foreground">{selectedShift.user.email}</p>
                  </div>
                </div>
                
                <Separator />
                
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Status:</span>
                    {getStatusBadge(selectedShift.isActive)}
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Start Time:</span>
                    <span className="font-medium">{formatTime(selectedShift.startTime)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">End Time:</span>
                    <span className="font-medium">{formatTime(selectedShift.endTime)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Duration:</span>
                    <span className="font-medium">{getDuration(selectedShift.startTime, selectedShift.endTime)}</span>
                  </div>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button onClick={() => setShiftDetailsOpen(false)} variant="outline">
                Close
              </Button>
              {selectedShift && (
                <Button onClick={() => {
                  setShiftDetailsOpen(false);
                  handleEdit(selectedShift);
                }}>
                  Edit Shift
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Attendance Dialog */}
        <Dialog open={attendanceDialogOpen} onOpenChange={setAttendanceDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Record Attendance
              </DialogTitle>
              <DialogDescription>
                Record attendance for {selectedEmployee?.name}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <label className="text-sm font-medium">Date</label>
                <Input
                  type="date"
                  value={attendanceForm.date}
                  onChange={(e) => setAttendanceForm({ ...attendanceForm, date: e.target.value })}
                />
              </div>
              
              <div>
                <label className="text-sm font-medium">Status</label>
                <Select value={attendanceForm.status} onValueChange={(value) => setAttendanceForm({ ...attendanceForm, status: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PRESENT">Present</SelectItem>
                    <SelectItem value="ABSENT">Absent</SelectItem>
                    <SelectItem value="LATE">Late</SelectItem>
                    <SelectItem value="HALF_DAY">Half Day</SelectItem>
                    <SelectItem value="ON_LEAVE">On Leave</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Check-in Time</label>
                  <Input
                    type="time"
                    value={attendanceForm.checkInTime}
                    onChange={(e) => setAttendanceForm({ ...attendanceForm, checkInTime: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Check-out Time</label>
                  <Input
                    type="time"
                    value={attendanceForm.checkOutTime}
                    onChange={(e) => setAttendanceForm({ ...attendanceForm, checkOutTime: e.target.value })}
                  />
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium">Notes</label>
                <Input
                  value={attendanceForm.notes}
                  onChange={(e) => setAttendanceForm({ ...attendanceForm, notes: e.target.value })}
                  placeholder="Any additional notes"
                />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={() => setAttendanceDialogOpen(false)} variant="outline">Cancel</Button>
              <Button onClick={handleAttendanceSubmit}>Record Attendance</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
