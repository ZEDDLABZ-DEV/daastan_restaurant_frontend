import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Filter, CheckCircle, XCircle, Plus, Edit, Trash2, Move, FileText, ChefHat } from "lucide-react";
import { MenuItem, menuItemsApi } from "../../lib/api/menuItems";
import { Category, categoriesApi } from "../../lib/api/categories";
import { kotApi, KOT, KOTItem } from "../../lib/api/kot";
import { toast } from "sonner";

// Components
import { Input } from "../../components/ui/input";
import { Switch } from "../../components/ui/switch";
import { Button } from "../../components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Label } from "../../components/ui/label";
import { Badge } from "../../components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../../components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Textarea } from "../../components/ui/textarea";



// Form schemas
const kotFormSchema = z.object({
  customerName: z.string().optional(),
  customerPhone: z.string().optional(),
  kotNotes: z.string().optional(),
  tableId: z.string().optional(),
  roomId: z.string().optional(),
  items: z.array(z.object({
    itemId: z.number(),
    quantity: z.number().min(1),
    isHalfPortion: z.boolean(),
    modifiers: z.any().optional()
  })).min(1, "At least one item is required")
});

const editKOTFormSchema = z.object({
  customerName: z.string().optional(),
  customerPhone: z.string().optional(),
  kotNotes: z.string().optional(),
  items: z.array(z.object({
    itemId: z.number(),
    quantity: z.number().min(1),
    isHalfPortion: z.boolean(),
    modifiers: z.any().optional()
  })).min(1, "At least one item is required")
});

const shiftKOTFormSchema = z.object({
  newTableId: z.string().optional(),
  newRoomId: z.string().optional(),
  reason: z.string().optional()
});

type KOTFormValues = z.infer<typeof kotFormSchema>;
type EditKOTFormValues = z.infer<typeof editKOTFormSchema>;
type ShiftKOTFormValues = z.infer<typeof shiftKOTFormSchema>;

export default function KitchenManagementPage() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [kots, setKots] = useState<KOT[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [activeTab, setActiveTab] = useState<'menu' | 'kot'>('menu');

  // KOT states
  const [kotDialogOpen, setKotDialogOpen] = useState(false);
  const [editKOTDialogOpen, setEditKOTDialogOpen] = useState(false);
  const [shiftKOTDialogOpen, setShiftKOTDialogOpen] = useState(false);
  const [selectedKOT, setSelectedKOT] = useState<KOT | null>(null);
  const [selectedItems, setSelectedItems] = useState<KOTItem[]>([]);
  const [tables, setTables] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");
  const [kotStatusFilter, setKotStatusFilter] = useState("all");

  // Forms
  const kotForm = useForm<KOTFormValues>({
    resolver: zodResolver(kotFormSchema),
    defaultValues: {
      customerName: "",
      customerPhone: "",
      kotNotes: "",
      items: []
    }
  });

  const editKOTForm = useForm<EditKOTFormValues>({
    resolver: zodResolver(editKOTFormSchema),
    defaultValues: {
      customerName: "",
      customerPhone: "",
      kotNotes: "",
      items: []
    }
  });

  const shiftKOTForm = useForm<ShiftKOTFormValues>({
    resolver: zodResolver(shiftKOTFormSchema),
    defaultValues: {
      newTableId: "",
      newRoomId: "",
      reason: ""
    }
  });

  useEffect(() => {
    async function fetchData() {
      try {
        setIsLoading(true);
        const [itemsData, categoriesData, tablesData, roomsData] = await Promise.all([
          menuItemsApi.getAll(),
          categoriesApi.getAll(),
          fetch('/api/tables').then(res => res.json()).then(data => data.tables || []),
          fetch('/api/rooms').then(res => res.json()).then(data => data.rooms || [])
        ]);

        setItems(itemsData);
        setCategories(categoriesData);
        setTables(tablesData);
        setRooms(roomsData);
      } catch (error) {
        console.error("Error fetching data:", error);
        toast.error("Failed to load data");
      } finally {
        setIsLoading(false);
      }
    }

    fetchData();
  }, []);

  // Fetch KOTs
  useEffect(() => {
    if (activeTab === 'kot') {
      fetchKOTs();
    }
  }, [activeTab]);

  const fetchKOTs = async () => {
    try {
      const data = await kotApi.getAll();
      setKots(data.kots || []);
    } catch (error) {
      console.error("Error fetching KOTs:", error);
      toast.error("Failed to load KOTs");
    }
  };

  // Filter items based on search and filters
  const filteredItems = items.filter((item) => {
    const matchesSearch =
      searchQuery === "" ||
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.description?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);

    const matchesCategory =
      categoryFilter === "all" || item.categoryId.toString() === categoryFilter;

    const matchesAvailability =
      availabilityFilter === "all" ||
      (availabilityFilter === "available" && item.isAvailable) ||
      (availabilityFilter === "unavailable" && !item.isAvailable);

    return matchesSearch && matchesCategory && matchesAvailability;
  });

  // Filter KOTs
  const filteredKOTs = kots.filter((kot) => {
    if (kotStatusFilter === "all") return true;
    return kot.status === kotStatusFilter;
  });

  const handleToggleAvailability = async (item: MenuItem) => {
    try {
      setItems((prevItems) =>
        prevItems.map((i) =>
          i.id === item.id ? { ...i, isAvailable: !i.isAvailable } : i
        )
      );

      await menuItemsApi.update(item.id, { isAvailable: !item.isAvailable });

      toast.success(
        `${item.name} is now ${!item.isAvailable ? "available" : "unavailable"}`
      );
    } catch (error) {
      toast.error("Failed to update item availability");
      // Revert the state change if the API call fails
      setItems((prevItems) =>
        prevItems.map((i) =>
          i.id === item.id ? { ...i, isAvailable: !i.isAvailable } : i
        )
      );
    }
  };

  // KOT Functions
  const handleCreateKOT = async (data: KOTFormValues) => {
    try {
      const kotData = {
        ...data,
        items: selectedItems
      };
      await kotApi.create(kotData);
      toast.success("KOT created successfully");
      setKotDialogOpen(false);
      kotForm.reset();
      setSelectedItems([]);
      fetchKOTs();
    } catch (error) {
      toast.error("Failed to create KOT");
    }
  };

  const handleEditKOT = async (data: EditKOTFormValues) => {
    if (!selectedKOT) return;

    try {
      await kotApi.edit(selectedKOT.id, data);
      toast.success("KOT updated successfully");
      setEditKOTDialogOpen(false);
      setSelectedKOT(null);
      editKOTForm.reset();
      fetchKOTs();
    } catch (error) {
      toast.error("Failed to update KOT");
    }
  };

  const handleShiftKOT = async (data: ShiftKOTFormValues) => {
    if (!selectedKOT) return;

    try {
      await kotApi.shift(selectedKOT.id, data);
      toast.success("KOT shifted successfully");
      setShiftKOTDialogOpen(false);
      setSelectedKOT(null);
      shiftKOTForm.reset();
      fetchKOTs();
    } catch (error) {
      toast.error("Failed to shift KOT");
    }
  };

  const handleDeleteKOT = async (kotId: number) => {
    if (!confirm("Are you sure you want to delete this KOT?")) return;

    try {
      await kotApi.delete(kotId);
      toast.success("KOT deleted successfully");
      fetchKOTs();
    } catch (error) {
      toast.error("Failed to delete KOT");
    }
  };

  const addItemToKOT = (item: MenuItem) => {
    setSelectedItems(prev => {
      const existing = prev.find(i => i.itemId === item.id);
      if (existing) {
        return prev.map(i => 
          i.itemId === item.id 
            ? { ...i, quantity: i.quantity + 1 }
            : i
        );
      }
      return [...prev, { itemId: item.id, quantity: 1, isHalfPortion: false }];
    });
  };

  const removeItemFromKOT = (itemId: number) => {
    setSelectedItems(prev => prev.filter(i => i.itemId !== itemId));
  };

  const updateKOTItemQuantity = (itemId: number, quantity: number) => {
    if (quantity <= 0) {
      removeItemFromKOT(itemId);
      return;
    }
    setSelectedItems(prev => 
      prev.map(i => i.itemId === itemId ? { ...i, quantity } : i)
    );
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      PENDING: "bg-yellow-100 text-yellow-800 border-yellow-200",
      PREPARING: "bg-blue-100 text-blue-800 border-blue-200",
      READY: "bg-green-100 text-green-800 border-green-200",
      DELIVERED: "bg-gray-100 text-gray-800 border-gray-200"
    };
    
    return (
      <Badge className={statusConfig[status as keyof typeof statusConfig] || "bg-gray-100 text-gray-800 border-gray-200"}>
        {status}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <ChefHat className="h-8 w-8 text-orange-600" />
          <h1 className="text-3xl font-bold text-gray-900">Kitchen Management</h1>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter className="h-4 w-4 mr-2" />
            Filters
          </Button>
          {activeTab === 'kot' && (
            <Button onClick={() => setKotDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create KOT
            </Button>
          )}
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg mb-6">
        <button
          onClick={() => setActiveTab('menu')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'menu'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Menu Items
        </button>
        <button
          onClick={() => setActiveTab('kot')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'kot'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Kitchen Orders (KOT)
        </button>
      </div>

      {activeTab === 'menu' ? (
        // Menu Items Tab
        <>
          {/* Filters */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="bg-white p-4 rounded-lg shadow-sm border mb-6 overflow-hidden"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="search">Search Items</Label>
                    <Input
                      id="search"
                      placeholder="Search by name or description..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="category">Category</Label>
                    <Select
                      value={categoryFilter}
                      onValueChange={setCategoryFilter}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        {categories.map((category) => (
                          <SelectItem key={category.id} value={category.id.toString()}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="availability">Availability</Label>
                    <Select
                      value={availabilityFilter}
                      onValueChange={setAvailabilityFilter}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select availability" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Items</SelectItem>
                        <SelectItem value="available">Available Only</SelectItem>
                        <SelectItem value="unavailable">Unavailable Only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Menu Items Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredItems.map((item) => (
              <Card key={item.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{item.name}</CardTitle>
                      <CardDescription className="text-sm text-gray-600">
                        {item.description}
                      </CardDescription>
                    </div>
                    <Switch
                      checked={item.isAvailable}
                      onCheckedChange={() => handleToggleAvailability(item)}
                    />
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Full Price:</span>
                      <span className="font-medium">₹{item.fullPrice}</span>
                    </div>
                    {item.halfPrice && (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Half Price:</span>
                        <span className="font-medium">₹{item.halfPrice}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Prep Time:</span>
                      <span className="font-medium">{item.preparationTime} min</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Stock:</span>
                      <span className="font-medium">{item.quantityInStock}</span>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="pt-0">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => addItemToKOT(item)}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add to KOT
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </>
      ) : (
        // KOT Tab
        <>
          {/* KOT Filters */}
          <div className="bg-white p-4 rounded-lg shadow-sm border mb-6">
            <div className="flex gap-4">
              <div>
                <Label htmlFor="kotStatus">Status Filter</Label>
                <Select
                  value={kotStatusFilter}
                  onValueChange={setKotStatusFilter}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="All Statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="PENDING">Pending</SelectItem>
                    <SelectItem value="PREPARING">Preparing</SelectItem>
                    <SelectItem value="READY">Ready</SelectItem>
                    <SelectItem value="DELIVERED">Delivered</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* KOT List */}
          <div className="space-y-4">
            {filteredKOTs.map((kot) => (
              <Card key={kot.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg">{kot.kotNumber}</CardTitle>
                      <CardDescription>
                        {kot.customerName && `Customer: ${kot.customerName}`}
                        {kot.table && ` | Table: ${kot.table.tableNumber}`}
                        {kot.room && ` | Room: ${kot.room.roomNumber}`}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusBadge(kot.status)}
                      <div className="text-right">
                        <div className="text-lg font-bold">₹{kot.total}</div>
                        <div className="text-sm text-gray-500">
                          {new Date(kot.createdAt).toLocaleTimeString()}
                        </div>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {kot.items.map((item, index) => (
                      <div key={index} className="flex justify-between items-center py-1 border-b border-gray-100">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{item.quantity}x</span>
                          <span>{item.name}</span>
                          {item.isHalfPortion && (
                            <Badge variant="secondary">Half</Badge>
                          )}
                        </div>
                        <span className="text-gray-600">₹{item.price}</span>
                      </div>
                    ))}
                    {kot.kotNotes && (
                      <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded">
                        <span className="text-sm font-medium text-yellow-800">Notes: </span>
                        <span className="text-sm text-yellow-700">{kot.kotNotes}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
                <CardFooter className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedKOT(kot);
                      editKOTForm.reset({
                        customerName: kot.customerName || "",
                        customerPhone: kot.customerPhone || "",
                        kotNotes: kot.kotNotes || "",
                        items: kot.items
                      });
                      setEditKOTDialogOpen(true);
                    }}
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedKOT(kot);
                      setShiftKOTDialogOpen(true);
                    }}
                  >
                    <Move className="h-4 w-4 mr-2" />
                    Shift
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDeleteKOT(kot.id)}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </>
      )}

      {/* Create KOT Dialog */}
      <Dialog open={kotDialogOpen} onOpenChange={setKotDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create New KOT</DialogTitle>
            <DialogDescription>
              Create a new Kitchen Order Ticket with selected items
            </DialogDescription>
          </DialogHeader>
          <Form {...kotForm}>
            <form onSubmit={kotForm.handleSubmit(handleCreateKOT)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={kotForm.control}
                  name="customerName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Customer Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Customer name (optional)" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={kotForm.control}
                  name="customerPhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Customer Phone</FormLabel>
                      <FormControl>
                        <Input placeholder="Phone number (optional)" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={kotForm.control}
                  name="tableId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Table</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select table (optional)" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {tables.map((table) => (
                            <SelectItem key={table.id} value={table.id.toString()}>
                              Table {table.tableNumber}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={kotForm.control}
                  name="roomId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Room</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select room (optional)" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {rooms.map((room) => (
                            <SelectItem key={room.id} value={room.id.toString()}>
                              Room {room.roomNumber}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={kotForm.control}
                name="kotNotes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Kitchen Notes</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Special instructions for kitchen..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {/* Selected Items */}
              <div>
                <FormLabel>Selected Items</FormLabel>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {selectedItems.map((item, index) => {
                    const menuItem = items.find(i => i.id === item.itemId);
                    if (!menuItem) return null;
                    
                    return (
                      <div key={index} className="flex items-center gap-2 p-2 border rounded">
                        <div className="flex-1">
                          <div className="font-medium">{menuItem.name}</div>
                          <div className="text-sm text-gray-500">
                            ₹{item.isHalfPortion ? (menuItem.halfPrice || menuItem.fullPrice) : menuItem.fullPrice} x {item.quantity}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => updateKOTItemQuantity(item.itemId, parseInt(e.target.value))}
                            className="w-16"
                          />
                          <Switch
                            checked={item.isHalfPortion}
                            onCheckedChange={(checked) => 
                              setSelectedItems(prev => 
                                prev.map(i => i.itemId === item.itemId ? { ...i, isHalfPortion: checked } : i)
                              )
                            }
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => removeItemFromKOT(item.itemId)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {selectedItems.length === 0 && (
                  <div className="text-center py-4 text-gray-500">
                    No items selected. Add items from the menu above.
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setKotDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={selectedItems.length === 0}>
                  Create KOT
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit KOT Dialog */}
      <Dialog open={editKOTDialogOpen} onOpenChange={setEditKOTDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit KOT</DialogTitle>
            <DialogDescription>
              Modify the Kitchen Order Ticket
            </DialogDescription>
          </DialogHeader>
          <Form {...editKOTForm}>
            <form onSubmit={editKOTForm.handleSubmit(handleEditKOT)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={editKOTForm.control}
                  name="customerName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Customer Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Customer name (optional)" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editKOTForm.control}
                  name="customerPhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Customer Phone</FormLabel>
                      <FormControl>
                        <Input placeholder="Phone number (optional)" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={editKOTForm.control}
                name="kotNotes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Kitchen Notes</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Special instructions for kitchen..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {/* Items will be pre-populated from selectedKOT */}
              
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditKOTDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  Update KOT
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Shift KOT Dialog */}
      <Dialog open={shiftKOTDialogOpen} onOpenChange={setShiftKOTDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Shift KOT</DialogTitle>
            <DialogDescription>
              Move this KOT to a different table or room
            </DialogDescription>
          </DialogHeader>
          <Form {...shiftKOTForm}>
            <form onSubmit={shiftKOTForm.handleSubmit(handleShiftKOT)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={shiftKOTForm.control}
                  name="newTableId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>New Table</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select table (optional)" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {tables.map((table) => (
                            <SelectItem key={table.id} value={table.id.toString()}>
                              Table {table.tableNumber}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={shiftKOTForm.control}
                  name="newRoomId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>New Room</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select room (optional)" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {rooms.map((room) => (
                            <SelectItem key={room.id} value={room.id.toString()}>
                              Room {room.roomNumber}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={shiftKOTForm.control}
                name="reason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reason for Shift</FormLabel>
                    <FormControl>
                      <Input placeholder="Reason for moving the KOT..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setShiftKOTDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  Shift KOT
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
