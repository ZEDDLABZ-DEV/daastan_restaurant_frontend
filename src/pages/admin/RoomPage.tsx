import React, { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { roomsApi } from "../../lib/api/rooms";
import { AdminLayout } from "../../components/layout/AdminLayout";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "../../components/ui/dialog";
import { Input } from "../../components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../../components/ui/tabs";
import { toast } from "sonner";
import {
  Plus,
  Edit,
  Trash,
  CheckCircle,
  Loader2,
  Search,
  Filter,
  Grid3X3,
  List,
  Table as TableIcon,
  BedDouble,
  ClipboardList,
  RefreshCw,
  Home,
  Star,
  Crown,
  Users,
  Building,
  Camera,
  Eye,
  AlertCircle,
  CheckSquare,
  Square,
  Receipt,
} from "lucide-react";

interface RoomImageGalleryProps {
  images: string[];
  onDelete?: (url: string) => void;
  compact?: boolean;
}

function RoomImageGallery({
  images,
  onDelete,
  compact = false,
}: RoomImageGalleryProps) {
  if (!images || images.length === 0) {
    return (
      <div className="flex items-center justify-center h-20 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
        <div className="text-center">
          <Camera className="h-6 w-6 text-gray-400 mx-auto mb-1" />
          <p className="text-xs text-gray-500">No images</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`grid ${compact ? "grid-cols-2 gap-1" : "grid-cols-3 gap-2"} mt-2`}
    >
      {images.slice(0, compact ? 2 : 6).map((url, idx) => (
        <div key={idx} className="relative group aspect-video">
          <img
            src={url}
            alt={`Room ${idx + 1}`}
            className="w-full h-full object-cover rounded-lg shadow-sm group-hover:shadow-md transition-shadow duration-200"
          />
          {onDelete && (
            <button
              className="absolute top-1 right-1 bg-white/90 rounded-full p-1 text-red-500 hover:bg-red-50 hover:text-red-600 transition-colors opacity-0 group-hover:opacity-100"
              onClick={() => onDelete(url)}
              title="Delete image"
            >
              <Trash className="h-3 w-3" />
            </button>
          )}
          {idx === 2 && images.length > 3 && !compact && (
            <div className="absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center">
              <span className="text-white text-sm font-medium">
                +{images.length - 3}
              </span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default function RoomPage() {
  const [searchParams, searchParamsSetter] = useSearchParams();
  const navigate = useNavigate();
  const [rooms, setRooms] = useState<any[]>([]);
  const [roomTypes, setRoomTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [addEditDialogOpen, setAddEditDialogOpen] = useState(false);
  const [addEditTypeDialogOpen, setAddEditTypeDialogOpen] = useState(false);
  const [currentRoom, setCurrentRoom] = useState<any | null>(null);
  const [currentType, setCurrentType] = useState<any | null>(null);
  const [form, setForm] = useState<{
    roomNumber: string;
    typeId: string | number;
    status: string;
    images: string[];
    checklist: Record<string, boolean>;
  }>({
    roomNumber: "",
    typeId: "",
    status: "AVAILABLE",
    images: [],
    checklist: {},
  });
  const [typeForm, setTypeForm] = useState({
    name: "",
    description: "",
    basePrice: "",
    corporatePrice: "",
  });
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<any | null>(null);
  const [checklistItems, setChecklistItems] = useState<any[]>([]);
  const [checklistDialogOpen, setChecklistDialogOpen] = useState(false);
  const [newChecklistCategory, setNewChecklistCategory] =
    useState("Housekeeping");
  const [newChecklistLabel, setNewChecklistLabel] = useState("");
  const [newChecklistDesc, setNewChecklistDesc] = useState("");
  const [uploading, setUploading] = useState(false);
  const [checkinDialogOpen, setCheckinDialogOpen] = useState(false);
  const [checkoutDialogOpen, setCheckoutDialogOpen] = useState(false);
  const [selectedRoomForAction, setSelectedRoomForAction] = useState<
    any | null
  >(null);
  const [checkinForm, setCheckinForm] = useState({
    guestName: "",
    guestPhone: "",
    checkinDate: "",
    checkinTime: "",
    expectedCheckout: "",
    notes: "",
  });
  const [checkoutForm, setCheckoutForm] = useState({
    checkoutDate: "",
    checkoutTime: "",
    finalNotes: "",
    roomCondition: "GOOD",
  });
  const [deleteConfirmDialogOpen, setDeleteConfirmDialogOpen] = useState(false);
  const [roomToDelete, setRoomToDelete] = useState<any | null>(null);

  // Get state from URL parameters with defaults
  const currentTab = searchParams.get("tab") || "overview";
  const searchQuery = searchParams.get("search") || "";
  const statusFilter = searchParams.get("status") || "all";
  const typeFilter = searchParams.get("type") || "all";
  const viewMode =
    (searchParams.get("view") as "grid" | "list" | "table") || "grid";

  // Update URL parameters
  const updateURLParams = (updates: Record<string, string>) => {
    const newSearchParams = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value && value !== "all") {
        newSearchParams.set(key, value);
      } else {
        newSearchParams.delete(key);
      }
    });
    searchParamsSetter(newSearchParams);
  };

  // Handle tab change
  const handleTabChange = (value: string) => {
    updateURLParams({ tab: value });
  };

  // Handle search query change
  const handleSearchChange = (value: string) => {
    updateURLParams({ search: value });
  };

  // Handle status filter change
  const handleStatusFilterChange = (value: string) => {
    updateURLParams({ status: value });
  };

  // Handle type filter change
  const handleTypeFilterChange = (value: string) => {
    updateURLParams({ type: value });
  };

  // Handle view mode change
  const handleViewModeChange = (value: "grid" | "list" | "table") => {
    updateURLParams({ view: value });
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [roomsData, typesData, checklistData] = await Promise.all([
        roomsApi.getRooms(),
        roomsApi.getRoomTypes(),
        roomsApi.getChecklistItems(),
      ]);
      setRooms(roomsData);
      setRoomTypes(typesData);
      setChecklistItems(checklistData);
    } catch (err) {
      toast.error("Failed to load rooms or types");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Room Type CRUD
  const handleAddEditType = async () => {
    try {
      if (currentType) {
        // No edit for type in backend, so just delete and re-add
        await roomsApi.deleteRoomType(currentType.id);
        await roomsApi.createRoomType(typeForm);
        toast.success("Room type updated");
      } else {
        await roomsApi.createRoomType(typeForm);
        toast.success("Room type created");
      }
      setAddEditTypeDialogOpen(false);
      setTypeForm({
        name: "",
        description: "",
        basePrice: "",
        corporatePrice: "",
      });
      setCurrentType(null);
      fetchData();
    } catch {
      toast.error("Failed to save room type");
    }
  };
  const handleDeleteType = async (id: number) => {
    try {
      await roomsApi.deleteRoomType(id);
      toast.success("Room type deleted");
      fetchData();
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Failed to delete room type";
      toast.error(errorMsg);
    }
  };

  // Room CRUD (add images and checklist)
  const handleAddEditRoom = async () => {
    try {
      const roomData = {
        ...form,
        typeId: Number(form.typeId),
      };
      if (currentRoom) {
        await roomsApi.updateRoom(currentRoom.id, roomData);
        toast.success("Room updated");
      } else {
        await roomsApi.createRoom(roomData);
        toast.success("Room created");
      }
      setAddEditDialogOpen(false);
      setForm({
        roomNumber: "",
        typeId: "",
        status: "AVAILABLE",
        images: [],
        checklist: {},
      });
      setCurrentRoom(null);
      fetchData();
    } catch {
      toast.error("Failed to save room");
    }
  };
  const handleDeleteRoomClick = (room: any) => {
    setRoomToDelete(room);
    setDeleteConfirmDialogOpen(true);
  };
  const handleConfirmDeleteRoom = async () => {
    if (!roomToDelete) return;
    try {
      await roomsApi.deleteRoom(roomToDelete.id);
      toast.success("Room and all associated records deleted");
      setDeleteConfirmDialogOpen(false);
      setRoomToDelete(null);
      fetchData();
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Failed to delete room";
      toast.error(errorMsg);
    }
  };

  // Room image upload
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const reader = new FileReader();
        await new Promise<void>((resolve, reject) => {
          reader.onload = async (ev) => {
            try {
              const base64 = ev.target?.result as string;
              if (!base64) {
                reject(new Error("Failed to read file"));
                return;
              }
              console.log("Uploading image event:", file, base64);
              const response = await roomsApi.uploadRoomImage(base64);
              console.log("Image upload response:", response);
              const url = response.url || response;
              uploaded.push(url);
              resolve();
            } catch (err) {
              console.error("Image upload error:", err);
              reject(err);
            }
          };
          reader.onerror = (err) => {
            console.error("FileReader error:", err);
            reject(err);
          };
          reader.readAsDataURL(file);
        });
      }
      setForm((f) => ({ ...f, images: [...(f.images || []), ...uploaded] }));
      toast.success("Images uploaded");
    } catch (err) {
      toast.error("Failed to upload images");
      console.error("Failed to upload images:", err);
    } finally {
      setUploading(false);
    }
  };
  const handleDeleteImage = (url: string) => {
    setForm((f) => ({
      ...f,
      images: (f.images || []).filter((img: string) => img !== url),
    }));
  };

  // Checklist item CRUD
  const handleAddChecklistItem = async () => {
    if (!newChecklistLabel.trim()) return;
    try {
      await roomsApi.createChecklistItem({
        category: newChecklistCategory.trim() || "Housekeeping",
        label: newChecklistLabel.trim(),
        description: newChecklistDesc.trim(),
      });
      setNewChecklistLabel("");
      setNewChecklistDesc("");
      fetchData();
      toast.success(
        `Checklist item added to category "${newChecklistCategory.trim() || "Housekeeping"}"`,
      );
    } catch {
      toast.error("Failed to add checklist item");
    }
  };
  const handleDeleteChecklistItem = async (id: number) => {
    try {
      await roomsApi.deleteChecklistItem(id);
      fetchData();
      toast.success("Checklist item deleted");
    } catch {
      toast.error("Failed to delete checklist item");
    }
  };

  // Room checklist toggle
  const handleToggleChecklist = async (room: any, key: string) => {
    const updated = { ...room.checklist, [key]: !room.checklist?.[key] };
    await roomsApi.updateRoomChecklist(room.id, updated);
    fetchData();
  };

  // Room details modal open
  const openRoomDetails = (room: any) => {
    setSelectedRoom(room);
    setDetailsDialogOpen(true);
  };

  // Room details modal image delete
  const handleDeleteRoomImage = async (room: any, url: string) => {
    const updatedImages = (room.images || []).filter(
      (img: string) => img !== url,
    );
    await roomsApi.updateRoomImages(room.id, updatedImages);
    fetchData();
  };

  // Check-in functionality
  const handleCheckin = async () => {
    if (!selectedRoomForAction) return;
    try {
      const checkinData = {
        ...checkinForm,
        checkinDateTime: new Date(
          `${checkinForm.checkinDate}T${checkinForm.checkinTime}`,
        ).toISOString(),
        expectedCheckoutDateTime: new Date(
          `${checkinForm.expectedCheckout}T${checkinForm.checkinTime}`,
        ).toISOString(),
      };

      await roomsApi.checkinRoom(selectedRoomForAction.id, checkinData);
      toast.success("Guest checked in successfully");
      setCheckinDialogOpen(false);
      setCheckinForm({
        guestName: "",
        guestPhone: "",
        checkinDate: "",
        checkinTime: "",
        expectedCheckout: "",
        notes: "",
      });
      setSelectedRoomForAction(null);
      fetchData();
    } catch (error) {
      toast.error("Failed to check in guest");
    }
  };

  // Check-out functionality
  const handleCheckout = async () => {
    if (!selectedRoomForAction) return;
    try {
      const checkoutData = {
        ...checkoutForm,
        checkoutDateTime: new Date(
          `${checkoutForm.checkoutDate}T${checkoutForm.checkoutTime}`,
        ).toISOString(),
      };

      await roomsApi.checkoutRoom(selectedRoomForAction.id, checkoutData);
      toast.success("Guest checked out successfully");
      setCheckoutDialogOpen(false);
      setCheckoutForm({
        checkoutDate: "",
        checkoutTime: "",
        finalNotes: "",
        roomCondition: "GOOD",
      });
      setSelectedRoomForAction(null);
      fetchData();
    } catch (error) {
      toast.error("Failed to check out guest");
    }
  };

  // Open check-in dialog
  const openCheckinDialog = (room: any) => {
    setSelectedRoomForAction(room);
    setCheckinForm({
      guestName: "",
      guestPhone: "",
      checkinDate: new Date().toISOString().split("T")[0],
      checkinTime: new Date().toTimeString().slice(0, 5),
      expectedCheckout: new Date(Date.now() + 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0],
      notes: "",
    });
    setCheckinDialogOpen(true);
  };

  // Open check-out dialog
  const openCheckoutDialog = (room: any) => {
    setSelectedRoomForAction(room);
    setCheckoutForm({
      checkoutDate: new Date().toISOString().split("T")[0],
      checkoutTime: new Date().toTimeString().slice(0, 5),
      finalNotes: "",
      roomCondition: "GOOD",
    });
    setCheckoutDialogOpen(true);
  };

  // Helper functions
  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { color: string; icon: any }> = {
      AVAILABLE: {
        color: "bg-green-100 text-green-800 border-green-200",
        icon: CheckCircle,
      },
      OCCUPIED: {
        color: "bg-pink-100 text-pink-800 border-pink-200",
        icon: Users,
      },
      MAINTENANCE: {
        color: "bg-yellow-100 text-yellow-800 border-yellow-200",
        icon: AlertCircle,
      },
    };

    const config = statusConfig[status] || statusConfig["AVAILABLE"];
    const IconComponent = config.icon;

    return (
      <Badge className={`${config.color} flex items-center gap-1 border`}>
        <IconComponent className="h-3 w-3" />
        {status}
      </Badge>
    );
  };

  const getTypeIcon = (typeName: string) => {
    const iconMap: Record<string, any> = {
      Regular: Home,
      Premium: Star,
      Suite: Crown,
      Deluxe: Building,
    };
    return iconMap[typeName] || Home;
  };

  // Calculate statistics
  const stats = {
    total: rooms.length,
    available: rooms.filter((r) => r.status === "AVAILABLE").length,
    occupied: rooms.filter((r) => r.status === "OCCUPIED").length,
    maintenance: rooms.filter((r) => r.status === "MAINTENANCE").length,
    types: roomTypes.length,
    checklistItems: checklistItems.length,
  };

  // Filter rooms based on search and filters
  const filteredRooms = rooms.filter((room) => {
    const matchesSearch =
      room.roomNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      room.type?.name.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || room.status === statusFilter;
    const matchesType =
      typeFilter === "all" || room.typeId === parseInt(typeFilter);

    return matchesSearch && matchesStatus && matchesType;
  });

  return (
    <AdminLayout>
      <div className="space-y-6 p-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Room Management
            </h1>
            <p className="text-muted-foreground">
              Manage hotel rooms, types, and checklists
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={fetchData}
              disabled={loading}
              variant="outline"
              className="flex items-center gap-2"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
          </div>
        </div>

        {/* Statistics Dashboard */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-600">
                    Total Rooms
                  </p>
                  <p className="text-2xl font-bold text-blue-800">
                    {stats.total}
                  </p>
                </div>
                <BedDouble className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-600">
                    Available
                  </p>
                  <p className="text-2xl font-bold text-green-800">
                    {stats.available}
                  </p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-pink-50 to-pink-100 border-pink-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-pink-600">Occupied</p>
                  <p className="text-2xl font-bold text-pink-800">
                    {stats.occupied}
                  </p>
                </div>
                <Users className="h-8 w-8 text-pink-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-yellow-600">
                    Maintenance
                  </p>
                  <p className="text-2xl font-bold text-yellow-800">
                    {stats.maintenance}
                  </p>
                </div>
                <AlertCircle className="h-8 w-8 text-yellow-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-600">
                    Room Types
                  </p>
                  <p className="text-2xl font-bold text-purple-800">
                    {stats.types}
                  </p>
                </div>
                <Building className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-indigo-50 to-indigo-100 border-indigo-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-indigo-600">
                    Checklist Items
                  </p>
                  <p className="text-2xl font-bold text-indigo-800">
                    {stats.checklistItems}
                  </p>
                </div>
                <ClipboardList className="h-8 w-8 text-indigo-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content with Tabs */}
        <Tabs
          value={currentTab}
          onValueChange={handleTabChange}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <BedDouble className="h-4 w-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="types" className="flex items-center gap-2">
              <Building className="h-4 w-4" />
              Room Types
            </TabsTrigger>
            <TabsTrigger value="checklist" className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4" />
              Checklist
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Search and Filters */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Search className="h-5 w-5" />
                  Search & Filters
                </CardTitle>
                <CardDescription>
                  Find and filter rooms by various criteria
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row gap-4 mb-6">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      placeholder="Search rooms by number or type..."
                      value={searchQuery}
                      onChange={(e) => handleSearchChange(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Select
                      value={statusFilter}
                      onValueChange={handleStatusFilterChange}
                    >
                      <SelectTrigger className="w-40">
                        <Filter className="h-4 w-4 mr-2" />
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="AVAILABLE">Available</SelectItem>
                        <SelectItem value="OCCUPIED">Occupied</SelectItem>
                        <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select
                      value={typeFilter}
                      onValueChange={handleTypeFilterChange}
                    >
                      <SelectTrigger className="w-40">
                        <Building className="h-4 w-4 mr-2" />
                        <SelectValue placeholder="Type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        {roomTypes.map((type) => (
                          <SelectItem key={type.id} value={type.id.toString()}>
                            {type.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {/* View Mode Toggle */}
                    <div className="flex border rounded-md">
                      <Button
                        variant={viewMode === "grid" ? "default" : "ghost"}
                        size="sm"
                        onClick={() => handleViewModeChange("grid")}
                        className="rounded-r-none"
                      >
                        <Grid3X3 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant={viewMode === "list" ? "default" : "ghost"}
                        size="sm"
                        onClick={() => handleViewModeChange("list")}
                        className="rounded-none"
                      >
                        <List className="h-4 w-4" />
                      </Button>
                      <Button
                        variant={viewMode === "table" ? "default" : "ghost"}
                        size="sm"
                        onClick={() => handleViewModeChange("table")}
                        className="rounded-l-none"
                      >
                        <TableIcon className="h-4 w-4" />
                      </Button>
                    </div>

                    <Button
                      onClick={() => {
                        setAddEditDialogOpen(true);
                        setCurrentRoom(null);
                        setForm({
                          roomNumber: "",
                          typeId: "",
                          status: "AVAILABLE",
                          images: [],
                          checklist: {},
                        });
                      }}
                      className="flex items-center gap-2"
                    >
                      <Plus className="h-4 w-4" />
                      Add Room
                    </Button>
                  </div>
                </div>

                {/* Rooms Display */}
                {loading ? (
                  <div className="flex justify-center items-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : filteredRooms.length === 0 ? (
                  <div className="text-center py-12">
                    <BedDouble className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      No rooms found
                    </h3>
                    <p className="text-gray-500">
                      {searchQuery ||
                      statusFilter !== "all" ||
                      typeFilter !== "all"
                        ? "Try adjusting your search or filter criteria"
                        : "No rooms have been added yet"}
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Grid View */}
                    {viewMode === "grid" && (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredRooms.map((room) => (
                          <Card
                            key={room.id}
                            className="hover:shadow-lg transition-shadow duration-200 group"
                          >
                            <CardContent className="p-6">
                              <div className="flex items-start justify-between mb-4">
                                <div className="flex items-center gap-3">
                                  <div className="p-2 bg-primary/10 rounded-lg">
                                    {React.createElement(
                                      getTypeIcon(room.type?.name),
                                      { className: "h-6 w-6 text-primary" },
                                    )}
                                  </div>
                                  <div>
                                    <h3 className="font-semibold text-gray-900">
                                      Room {room.roomNumber}
                                    </h3>
                                    <p className="text-sm text-gray-500">
                                      {room.type?.name}
                                    </p>
                                  </div>
                                </div>
                                {getStatusBadge(room.status)}
                              </div>

                              <RoomImageGallery
                                images={room.images || []}
                                compact={true}
                              />

                              <div className="mt-4 space-y-3">
                                <div className="flex flex-wrap gap-1">
                                  {checklistItems.map((item) => (
                                    <span
                                      key={item.id}
                                      className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 ${room.checklist?.[item.label] ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}
                                    >
                                      {room.checklist?.[item.label] ? (
                                        <CheckSquare className="h-3 w-3" />
                                      ) : (
                                        <Square className="h-3 w-3" />
                                      )}
                                      {item.label}
                                    </span>
                                  ))}
                                </div>

                                <div className="flex gap-2">
                                  {room.status === "AVAILABLE" && (
                                    <Button
                                      onClick={() => openCheckinDialog(room)}
                                      size="sm"
                                      className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                                    >
                                      <Users className="h-4 w-4 mr-2" />
                                      Check-in
                                    </Button>
                                  )}
                                  {room.status === "OCCUPIED" && (
                                    <Button
                                      onClick={() => openCheckoutDialog(room)}
                                      size="sm"
                                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                                    >
                                      <CheckCircle className="h-4 w-4 mr-2" />
                                      Check-out
                                    </Button>
                                  )}
                                  <Button
                                    onClick={() => {
                                      setCurrentRoom(room);
                                      setForm({
                                        roomNumber: room.roomNumber,
                                        typeId: room.typeId,
                                        status: room.status,
                                        images: room.images || [],
                                        checklist: room.checklist || {},
                                      });
                                      setAddEditDialogOpen(true);
                                    }}
                                    variant="outline"
                                    size="sm"
                                    className="flex-1"
                                  >
                                    <Edit className="h-4 w-4 mr-2" />
                                    Edit
                                  </Button>
                                  <Button
                                    onClick={() => openRoomDetails(room)}
                                    size="sm"
                                    className="flex-1"
                                  >
                                    <Eye className="h-4 w-4 mr-2" />
                                    Details
                                  </Button>
                                  <Button
                                    onClick={() => handleDeleteRoomClick(room)}
                                    variant="destructive"
                                    size="sm"
                                  >
                                    <Trash className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}

                    {/* List View */}
                    {viewMode === "list" && (
                      <div className="space-y-3">
                        {filteredRooms.map((room) => (
                          <Card
                            key={room.id}
                            className="hover:shadow-md transition-shadow duration-200"
                          >
                            <CardContent className="p-4">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                  <div className="p-2 bg-primary/10 rounded-lg">
                                    {React.createElement(
                                      getTypeIcon(room.type?.name),
                                      { className: "h-5 w-5 text-primary" },
                                    )}
                                  </div>
                                  <div>
                                    <h3 className="font-semibold text-gray-900">
                                      Room {room.roomNumber}
                                    </h3>
                                    <p className="text-sm text-gray-500">
                                      {room.type?.name}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-3">
                                  <div className="text-right">
                                    {getStatusBadge(room.status)}
                                  </div>
                                  <div className="flex gap-2">
                                    <Button
                                      onClick={() => {
                                        setCurrentRoom(room);
                                        setForm({
                                          roomNumber: room.roomNumber,
                                          typeId: room.typeId,
                                          status: room.status,
                                          images: room.images || [],
                                          checklist: room.checklist || {},
                                        });
                                        setAddEditDialogOpen(true);
                                      }}
                                      variant="outline"
                                      size="sm"
                                    >
                                      <Edit className="h-4 w-4 mr-2" />
                                      Edit
                                    </Button>
                                    <Button
                                      onClick={() => openRoomDetails(room)}
                                      size="sm"
                                    >
                                      <Eye className="h-4 w-4 mr-2" />
                                      Details
                                    </Button>
                                    <Button
                                      onClick={() =>
                                        handleDeleteRoomClick(room)
                                      }
                                      variant="destructive"
                                      size="sm"
                                    >
                                      <Trash className="h-4 w-4" />
                                    </Button>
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
                      <div className="border rounded-lg overflow-hidden">
                        <table className="w-full">
                          <thead className="bg-gray-50 border-b">
                            <tr>
                              <th className="text-left p-4 font-medium text-gray-900">
                                Room
                              </th>
                              <th className="text-left p-4 font-medium text-gray-900">
                                Type
                              </th>
                              <th className="text-left p-4 font-medium text-gray-900">
                                Status
                              </th>
                              <th className="text-left p-4 font-medium text-gray-900">
                                Checklist
                              </th>
                              <th className="text-left p-4 font-medium text-gray-900">
                                Actions
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredRooms.map((room, index) => (
                              <tr
                                key={room.id}
                                className={`border-b hover:bg-gray-50 transition-colors ${index % 2 === 0 ? "bg-white" : "bg-gray-25"}`}
                              >
                                <td className="p-4">
                                  <div className="flex items-center gap-3">
                                    <div className="p-1 bg-primary/10 rounded">
                                      {React.createElement(
                                        getTypeIcon(room.type?.name),
                                        { className: "h-4 w-4 text-primary" },
                                      )}
                                    </div>
                                    <span className="font-medium text-gray-900">
                                      Room {room.roomNumber}
                                    </span>
                                  </div>
                                </td>
                                <td className="p-4 text-gray-600">
                                  {room.type?.name}
                                </td>
                                <td className="p-4">
                                  {getStatusBadge(room.status)}
                                </td>
                                <td className="p-4">
                                  <div className="flex flex-wrap gap-1">
                                    {checklistItems.map((item) => (
                                      <span
                                        key={item.id}
                                        className={`px-2 py-1 rounded text-xs font-medium ${room.checklist?.[item.label] ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}
                                      >
                                        {room.checklist?.[item.label] ? (
                                          <CheckSquare className="inline h-3 w-3 mr-1" />
                                        ) : (
                                          <Square className="inline h-3 w-3 mr-1" />
                                        )}
                                        {item.label}
                                      </span>
                                    ))}
                                  </div>
                                </td>
                                <td className="p-4">
                                  <div className="flex gap-2">
                                    {room.status === "AVAILABLE" && (
                                      <Button
                                        onClick={() => openCheckinDialog(room)}
                                        size="sm"
                                        className="bg-green-600 hover:bg-green-700 text-white"
                                      >
                                        <Users className="h-4 w-4 mr-2" />
                                        Check-in
                                      </Button>
                                    )}
                                    {room.status === "OCCUPIED" && (
                                      <Button
                                        onClick={() => openCheckoutDialog(room)}
                                        size="sm"
                                        className="bg-blue-600 hover:bg-blue-700 text-white"
                                      >
                                        <CheckCircle className="h-4 w-4 mr-2" />
                                        Check-out
                                      </Button>
                                    )}
                                    <Button
                                      onClick={() => {
                                        setCurrentRoom(room);
                                        setForm({
                                          roomNumber: room.roomNumber,
                                          typeId: room.typeId,
                                          status: room.status,
                                          images: room.images || [],
                                          checklist: room.checklist || {},
                                        });
                                        setAddEditDialogOpen(true);
                                      }}
                                      variant="outline"
                                      size="sm"
                                    >
                                      <Edit className="h-4 w-4 mr-2" />
                                      Edit
                                    </Button>
                                    <Button
                                      onClick={() => openRoomDetails(room)}
                                      size="sm"
                                    >
                                      <Eye className="h-4 w-4 mr-2" />
                                      Details
                                    </Button>
                                    <Button
                                      onClick={() =>
                                        handleDeleteRoomClick(room)
                                      }
                                      variant="destructive"
                                      size="sm"
                                    >
                                      <Trash className="h-4 w-4" />
                                    </Button>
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

          {/* Room Types Tab */}
          <TabsContent value="types" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building className="h-5 w-5" />
                  Room Types
                </CardTitle>
                <CardDescription>
                  Manage different types of rooms available in your hotel
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex justify-between items-center mb-6">
                  <div className="text-sm text-muted-foreground">
                    {roomTypes.length} room type
                    {roomTypes.length !== 1 ? "s" : ""} configured
                  </div>
                  <Button
                    onClick={() => {
                      setAddEditTypeDialogOpen(true);
                      setCurrentType(null);
                      setTypeForm({
                        name: "",
                        description: "",
                        basePrice: "",
                        corporatePrice: "",
                      });
                    }}
                    className="flex items-center gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Add Room Type
                  </Button>
                </div>

                {roomTypes.length === 0 ? (
                  <div className="text-center py-12">
                    <Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      No room types yet
                    </h3>
                    <p className="text-gray-500 mb-4">
                      Add your first room type to get started
                    </p>
                    <Button
                      onClick={() => {
                        setAddEditTypeDialogOpen(true);
                        setCurrentType(null);
                        setTypeForm({
                          name: "",
                          description: "",
                          basePrice: "",
                          corporatePrice: "",
                        });
                      }}
                      className="flex items-center gap-2"
                    >
                      <Plus className="h-4 w-4" />
                      Add Room Type
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {roomTypes.map((type) => {
                      const indPrice =
                        type.roomPricing?.find(
                          (p: any) => p.category === "INDIVIDUAL",
                        )?.basePrice ?? type.roomPricing?.[0]?.basePrice;
                      const corpPrice = type.roomPricing?.find(
                        (p: any) => p.category === "CORPORATE",
                      )?.basePrice;
                      return (
                        <Card
                          key={type.id}
                          className="hover:shadow-md transition-shadow duration-200"
                        >
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <div className="p-2 bg-primary/10 rounded-lg">
                                  {React.createElement(getTypeIcon(type.name), {
                                    className: "h-5 w-5 text-primary",
                                  })}
                                </div>
                                <div>
                                  <h3 className="font-semibold text-gray-900">
                                    {type.name}
                                  </h3>
                                  {type.description && (
                                    <p className="text-sm text-gray-500">
                                      {type.description}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 my-3 text-xs">
                              <div className="p-2 bg-blue-50/80 border border-blue-100 rounded-lg">
                                <span className="text-blue-600 font-semibold block">
                                  Individual Rate
                                </span>
                                <span className="text-sm font-bold text-blue-950">
                                  {indPrice !== undefined && indPrice !== null
                                    ? `₹${Number(indPrice).toLocaleString("en-IN")}`
                                    : "Not set"}
                                </span>
                              </div>
                              <div className="p-2 bg-purple-50/80 border border-purple-100 rounded-lg">
                                <span className="text-purple-600 font-semibold block">
                                  Corporate Rate
                                </span>
                                <span className="text-sm font-bold text-purple-950">
                                  {corpPrice !== undefined && corpPrice !== null
                                    ? `₹${Number(corpPrice).toLocaleString("en-IN")}`
                                    : "Not set"}
                                </span>
                              </div>
                            </div>

                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setCurrentType(type);
                                  setTypeForm({
                                    name: type.name,
                                    description: type.description || "",
                                    basePrice:
                                      indPrice !== undefined &&
                                      indPrice !== null
                                        ? indPrice.toString()
                                        : "",
                                    corporatePrice:
                                      corpPrice !== undefined &&
                                      corpPrice !== null
                                        ? corpPrice.toString()
                                        : "",
                                  });
                                  setAddEditTypeDialogOpen(true);
                                }}
                                className="flex-1"
                              >
                                <Edit className="h-4 w-4 mr-2" />
                                Edit
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleDeleteType(type.id)}
                              >
                                <Trash className="h-4 w-4" />
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Checklist Tab */}
          <TabsContent value="checklist" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ClipboardList className="h-5 w-5" />
                  Room Checklist Items
                </CardTitle>
                <CardDescription>
                  Manage checklist items for room maintenance and preparation
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex justify-between items-center mb-6">
                  <div className="text-sm text-muted-foreground">
                    {checklistItems.length} checklist item
                    {checklistItems.length !== 1 ? "s" : ""} configured
                  </div>
                  <Button
                    onClick={() => setChecklistDialogOpen(true)}
                    className="flex items-center gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Manage Checklist
                  </Button>
                </div>

                {checklistItems.length === 0 ? (
                  <div className="text-center py-12">
                    <ClipboardList className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      No checklist items yet
                    </h3>
                    <p className="text-gray-500 mb-4">
                      Add your first checklist item to get started
                    </p>
                    <Button
                      onClick={() => setChecklistDialogOpen(true)}
                      className="flex items-center gap-2"
                    >
                      <Plus className="h-4 w-4" />
                      Manage Checklist
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Object.entries(
                      checklistItems.reduce(
                        (acc: Record<string, any[]>, item) => {
                          const cat = item.category || "Housekeeping";
                          if (!acc[cat]) acc[cat] = [];
                          acc[cat].push(item);
                          return acc;
                        },
                        {},
                      ),
                    ).map(([category, items]) => (
                      <Card
                        key={category}
                        className="hover:shadow-md transition-shadow duration-200 border-indigo-100 overflow-hidden"
                      >
                        <CardHeader className="py-3 px-4 bg-indigo-50/50 border-b border-indigo-100">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <div className="p-1.5 bg-indigo-600 text-white rounded-md shadow-sm">
                                <CheckSquare className="h-4 w-4" />
                              </div>
                              <div>
                                <h3 className="font-bold text-indigo-950 text-base">
                                  {category}
                                </h3>
                                <p className="text-xs text-indigo-600 font-medium">
                                  {items.length} sub-checklist item
                                  {items.length !== 1 ? "s" : ""}
                                </p>
                              </div>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="p-4 space-y-2">
                          {items.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between p-2.5 bg-gray-50 rounded-lg border border-gray-100 text-sm"
                            >
                              <div>
                                <span className="font-semibold text-gray-800 text-xs">
                                  {item.label}
                                </span>
                                {item.description && (
                                  <p className="text-[11px] text-gray-500">
                                    {item.description}
                                  </p>
                                )}
                              </div>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  handleDeleteChecklistItem(item.id)
                                }
                                className="h-7 w-7 text-red-500 hover:text-red-700 hover:bg-red-50 p-0 rounded-full"
                                title="Delete item"
                              >
                                <Trash className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          ))}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
      {/* Room Type Dialog */}
      <Dialog
        open={addEditTypeDialogOpen}
        onOpenChange={setAddEditTypeDialogOpen}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building className="h-5 w-5" />
              {currentType ? "Edit Room Type" : "Add Room Type"}
            </DialogTitle>
            <DialogDescription>
              {currentType
                ? "Update the room type details"
                : "Create a new room type for your hotel"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Name</label>
              <Input
                placeholder="e.g., Premium, Suite, Deluxe"
                value={typeForm.name}
                onChange={(e) =>
                  setTypeForm((f) => ({ ...f, name: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">
                Description (Optional)
              </label>
              <Input
                placeholder="Brief description of the room type"
                value={typeForm.description}
                onChange={(e) =>
                  setTypeForm((f) => ({ ...f, description: e.target.value }))
                }
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center justify-between">
                  <span>Individual Price (₹)</span>
                  <span className="text-[11px] text-blue-600 font-semibold">
                    Standard Guest
                  </span>
                </label>
                <Input
                  type="number"
                  placeholder="e.g., 3000"
                  value={typeForm.basePrice}
                  onChange={(e) =>
                    setTypeForm((f) => ({ ...f, basePrice: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center justify-between">
                  <span>Corporate Price (₹)</span>
                  <span className="text-[11px] text-purple-600 font-semibold">
                    Company Booking
                  </span>
                </label>
                <Input
                  type="number"
                  placeholder="e.g., 2500"
                  value={typeForm.corporatePrice}
                  onChange={(e) =>
                    setTypeForm((f) => ({
                      ...f,
                      corporatePrice: e.target.value,
                    }))
                  }
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={() => setAddEditTypeDialogOpen(false)}
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddEditType}
              disabled={!typeForm.name.trim()}
            >
              {currentType ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Room Dialog */}
      <Dialog open={addEditDialogOpen} onOpenChange={setAddEditDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BedDouble className="h-5 w-5" />
              {currentRoom ? "Edit Room" : "Add Room"}
            </DialogTitle>
            <DialogDescription>
              {currentRoom
                ? "Update the room details and settings"
                : "Add a new room to your hotel"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Room Number</label>
                <Input
                  placeholder="e.g., 101, 202"
                  value={form.roomNumber}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, roomNumber: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Room Type</label>
                <Select
                  value={form.typeId?.toString() || ""}
                  onValueChange={(value) =>
                    setForm((f) => ({ ...f, typeId: parseInt(value) }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select room type" />
                  </SelectTrigger>
                  <SelectContent>
                    {roomTypes.map((type) => {
                      const price = type.roomPricing?.[0]?.basePrice;
                      return (
                        <SelectItem key={type.id} value={type.id.toString()}>
                          <div className="flex items-center justify-between w-full gap-2">
                            <div className="flex items-center gap-2">
                              {React.createElement(getTypeIcon(type.name), {
                                className: "h-4 w-4",
                              })}
                              <span>{type.name}</span>
                            </div>
                            {price !== undefined && price !== null && (
                              <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100 ml-2">
                                ₹{Number(price).toLocaleString("en-IN")}/night
                              </span>
                            )}
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select
                value={form.status}
                onValueChange={(value) =>
                  setForm((f) => ({ ...f, status: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AVAILABLE">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      Available
                    </div>
                  </SelectItem>
                  <SelectItem value="OCCUPIED">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-pink-600" />
                      Occupied
                    </div>
                  </SelectItem>
                  <SelectItem value="MAINTENANCE">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-yellow-600" />
                      Maintenance
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Room Images</label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={uploading}
                  className="hidden"
                  id="room-images"
                />
                <label htmlFor="room-images" className="cursor-pointer">
                  <Camera className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-600">
                    {uploading
                      ? "Uploading..."
                      : "Click to upload images or drag and drop"}
                  </p>
                  {uploading && (
                    <Loader2 className="animate-spin h-5 w-5 text-primary mt-2 mx-auto" />
                  )}
                </label>
              </div>
              <RoomImageGallery
                images={form.images || []}
                onDelete={handleDeleteImage}
              />
            </div>

            {checklistItems.length > 0 && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Checklist Items</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 p-3 bg-gray-50 rounded-lg">
                  {checklistItems.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-center gap-2 p-2 bg-white rounded border cursor-pointer hover:bg-gray-50"
                    >
                      <input
                        type="checkbox"
                        checked={!!form.checklist[item.label]}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            checklist: {
                              ...f.checklist,
                              [item.label]: !f.checklist[item.label],
                            },
                          }))
                        }
                        className="rounded"
                      />
                      <span className="text-sm">{item.label}</span>
                      {item.description && (
                        <span className="text-xs text-gray-500">
                          ({item.description})
                        </span>
                      )}
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              onClick={() => setAddEditDialogOpen(false)}
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddEditRoom}
              disabled={!form.roomNumber.trim() || !form.typeId}
            >
              {currentRoom ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Checklist Management Dialog */}
      <Dialog open={checklistDialogOpen} onOpenChange={setChecklistDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5" />
              Manage Room Checklist Items
            </DialogTitle>
            <DialogDescription>
              Add and manage checklist items for room maintenance and
              preparation
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-3 p-4 bg-indigo-50/40 rounded-xl border border-indigo-100">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase text-indigo-900 tracking-wider">
                    Checklist Category
                  </label>
                  <Input
                    placeholder="e.g. Housekeeping, Maintenance"
                    value={newChecklistCategory}
                    onChange={(e) => setNewChecklistCategory(e.target.value)}
                    className="bg-white mt-1"
                  />
                  <div className="flex flex-wrap gap-1 mt-2">
                    {Array.from(
                      new Set([
                        "Housekeeping",
                        "Maintenance",
                        "Linen & Laundry",
                        "Amenities",
                        ...checklistItems.map(
                          (i) => i.category || "Housekeeping",
                        ),
                      ]),
                    ).map((cat) => (
                      <span
                        key={cat}
                        onClick={() => setNewChecklistCategory(cat)}
                        className={`cursor-pointer px-2 py-0.5 rounded text-[10px] font-semibold border transition-all ${newChecklistCategory === cat ? "bg-indigo-600 text-white border-indigo-600 shadow-sm" : "bg-white text-gray-700 hover:bg-gray-100 border-gray-200"}`}
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-indigo-900 tracking-wider">
                    Checklist Item Label
                  </label>
                  <Input
                    placeholder="e.g. Clean bedsheets, Check AC"
                    value={newChecklistLabel}
                    onChange={(e) => setNewChecklistLabel(e.target.value)}
                    className="bg-white mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-indigo-900 tracking-wider">
                    Description (Optional)
                  </label>
                  <Input
                    placeholder="Brief description"
                    value={newChecklistDesc}
                    onChange={(e) => setNewChecklistDesc(e.target.value)}
                    className="bg-white mt-1"
                  />
                </div>
              </div>
              <Button
                onClick={handleAddChecklistItem}
                disabled={!newChecklistLabel.trim()}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Sub-Checklist Item
              </Button>
            </div>

            {checklistItems.length > 0 && (
              <div className="space-y-3">
                <label className="text-xs font-bold uppercase text-gray-600 tracking-wider">
                  Configured Categories & Sub-Checklists
                </label>
                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {Object.entries(
                    checklistItems.reduce(
                      (acc: Record<string, any[]>, item) => {
                        const cat = item.category || "Housekeeping";
                        if (!acc[cat]) acc[cat] = [];
                        acc[cat].push(item);
                        return acc;
                      },
                      {},
                    ),
                  ).map(([category, items]) => (
                    <div
                      key={category}
                      className="border border-indigo-100 rounded-lg overflow-hidden bg-white shadow-sm"
                    >
                      <div className="bg-indigo-50/70 px-3 py-2 border-b border-indigo-100 flex justify-between items-center">
                        <span className="font-bold text-sm text-indigo-950">
                          {category}
                        </span>
                        <Badge
                          variant="outline"
                          className="text-[10px] bg-white text-indigo-700 border-indigo-200"
                        >
                          {items.length} item{items.length !== 1 ? "s" : ""}
                        </Badge>
                      </div>
                      <div className="divide-y divide-gray-100 p-2 space-y-1">
                        {items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between p-2 hover:bg-gray-50 rounded text-xs"
                          >
                            <div>
                              <p className="font-semibold text-gray-800">
                                {item.label}
                              </p>
                              {item.description && (
                                <p className="text-[10px] text-gray-500">
                                  {item.description}
                                </p>
                              )}
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeleteChecklistItem(item.id)}
                              className="h-6 w-6 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-full"
                              title="Delete sub-item"
                            >
                              <Trash className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              onClick={() => setChecklistDialogOpen(false)}
              variant="outline"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Room Details Dialog */}
      <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Room Details
            </DialogTitle>
            <DialogDescription>
              View and manage detailed information about the room
            </DialogDescription>
          </DialogHeader>
          {selectedRoom && (
            <div className="space-y-6 py-4">
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 rounded-lg">
                    {React.createElement(getTypeIcon(selectedRoom.type?.name), {
                      className: "h-8 w-8 text-primary",
                    })}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">
                      Room {selectedRoom.roomNumber}
                    </h3>
                    <p className="text-gray-500">{selectedRoom.type?.name}</p>
                  </div>
                </div>
                {getStatusBadge(selectedRoom.status)}
              </div>

              <div className="space-y-4">
                <h4 className="font-semibold text-lg">Room Images</h4>
                <RoomImageGallery
                  images={selectedRoom.images || []}
                  onDelete={(url) => handleDeleteRoomImage(selectedRoom, url)}
                />
              </div>

              <div className="space-y-4">
                <h4 className="font-semibold text-lg">Checklist Status</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {checklistItems.map((item) => (
                    <div
                      key={item.id}
                      className={`p-3 rounded-lg border-2 ${selectedRoom.checklist?.[item.label] ? "bg-green-50 border-green-200" : "bg-gray-50 border-gray-200"}`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {selectedRoom.checklist?.[item.label] ? (
                            <CheckSquare className="h-5 w-5 text-green-600" />
                          ) : (
                            <Square className="h-5 w-5 text-gray-400" />
                          )}
                          <div>
                            <p className="font-medium">{item.label}</p>
                            {item.description && (
                              <p className="text-sm text-gray-500">
                                {item.description}
                              </p>
                            )}
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={!!selectedRoom.checklist?.[item.label]}
                          onChange={() =>
                            handleToggleChecklist(selectedRoom, item.label)
                          }
                          className="h-4 w-4 rounded"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              onClick={() => setDetailsDialogOpen(false)}
              variant="outline"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Check-in Dialog */}
      <Dialog open={checkinDialogOpen} onOpenChange={setCheckinDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-green-600" />
              Check-in Guest
            </DialogTitle>
            <DialogDescription>
              Check in a guest to Room {selectedRoomForAction?.roomNumber}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Guest Name</label>
                <Input
                  value={checkinForm.guestName}
                  onChange={(e) =>
                    setCheckinForm({
                      ...checkinForm,
                      guestName: e.target.value,
                    })
                  }
                  placeholder="Enter guest name"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Phone Number</label>
                <Input
                  value={checkinForm.guestPhone}
                  onChange={(e) =>
                    setCheckinForm({
                      ...checkinForm,
                      guestPhone: e.target.value,
                    })
                  }
                  placeholder="Enter phone number"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Check-in Date</label>
                <Input
                  type="date"
                  value={checkinForm.checkinDate}
                  onChange={(e) =>
                    setCheckinForm({
                      ...checkinForm,
                      checkinDate: e.target.value,
                    })
                  }
                />
              </div>
              <div>
                <label className="text-sm font-medium">Check-in Time</label>
                <Input
                  type="time"
                  value={checkinForm.checkinTime}
                  onChange={(e) =>
                    setCheckinForm({
                      ...checkinForm,
                      checkinTime: e.target.value,
                    })
                  }
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">
                Expected Check-out Date
              </label>
              <Input
                type="date"
                value={checkinForm.expectedCheckout}
                onChange={(e) =>
                  setCheckinForm({
                    ...checkinForm,
                    expectedCheckout: e.target.value,
                  })
                }
              />
            </div>
            <div>
              <label className="text-sm font-medium">Notes</label>
              <Input
                value={checkinForm.notes}
                onChange={(e) =>
                  setCheckinForm({ ...checkinForm, notes: e.target.value })
                }
                placeholder="Any special requirements or notes"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={() => setCheckinDialogOpen(false)}
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCheckin}
              className="bg-green-600 hover:bg-green-700"
            >
              Check-in Guest
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Check-out Dialog */}
      <Dialog open={checkoutDialogOpen} onOpenChange={setCheckoutDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-blue-600" />
              Check-out Guest
            </DialogTitle>
            <DialogDescription>
              Check out guest from Room {selectedRoomForAction?.roomNumber}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Check-out Date</label>
                <Input
                  type="date"
                  value={checkoutForm.checkoutDate}
                  onChange={(e) =>
                    setCheckoutForm({
                      ...checkoutForm,
                      checkoutDate: e.target.value,
                    })
                  }
                />
              </div>
              <div>
                <label className="text-sm font-medium">Check-out Time</label>
                <Input
                  type="time"
                  value={checkoutForm.checkoutTime}
                  onChange={(e) =>
                    setCheckoutForm({
                      ...checkoutForm,
                      checkoutTime: e.target.value,
                    })
                  }
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">Room Condition</label>
              <Select
                value={checkoutForm.roomCondition}
                onValueChange={(value) =>
                  setCheckoutForm({ ...checkoutForm, roomCondition: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EXCELLENT">Excellent</SelectItem>
                  <SelectItem value="GOOD">Good</SelectItem>
                  <SelectItem value="FAIR">Fair</SelectItem>
                  <SelectItem value="POOR">Poor</SelectItem>
                  <SelectItem value="DAMAGED">Damaged</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">Final Notes</label>
              <Input
                value={checkoutForm.finalNotes}
                onChange={(e) =>
                  setCheckoutForm({
                    ...checkoutForm,
                    finalNotes: e.target.value,
                  })
                }
                placeholder="Any final notes or observations"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={() => setCheckoutDialogOpen(false)}
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCheckout}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Check-out Guest
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={deleteConfirmDialogOpen}
        onOpenChange={setDeleteConfirmDialogOpen}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertCircle className="h-5 w-5" />
              Confirm Delete Room
            </DialogTitle>
            <DialogDescription className="mt-2 text-sm text-gray-500">
              Are you sure you want to delete Room{" "}
              <strong>{roomToDelete?.roomNumber}</strong>?
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-2">
            <p className="text-sm font-medium text-red-700 bg-red-50 p-3 rounded-lg border border-red-200">
              <strong>Warning:</strong> This room has historical checked-out or
              cancelled bookings. Deleting this room will also{" "}
              <strong>permanently delete</strong> all its associated bookings,
              orders, and service requests from the database. This action cannot
              be undone.
            </p>
          </div>
          <DialogFooter>
            <Button
              onClick={() => setDeleteConfirmDialogOpen(false)}
              variant="outline"
            >
              Cancel
            </Button>
            <Button onClick={handleConfirmDeleteRoom} variant="destructive">
              Yes, Delete Everything
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
