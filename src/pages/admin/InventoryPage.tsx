import { useState, useEffect } from "react";
import { toast } from "sonner";
import {
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  XCircle,
  RefreshCw,
  AlertTriangle,
  Plus,
  Minus,
  Edit,
  Package,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { AdminLayout } from "../../components/layout/AdminLayout";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Separator } from "../../components/ui/separator";
import { Skeleton } from "../../components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { inventoryApi, InventoryItem, CreateInventoryItemRequest, StockTransaction } from "../../lib/api/inventory";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { Label } from "../../components/ui/label";
import { AnimatePresence, motion } from "framer-motion";

export default function InventoryPage() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filtering states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);

  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [stockDialogOpen, setStockDialogOpen] = useState(false);
  const [minStockDialogOpen, setMinStockDialogOpen] = useState(false);
  const [transactionsDialogOpen, setTransactionsDialogOpen] = useState(false);
  const [currentItem, setCurrentItem] = useState<InventoryItem | null>(null);
  const [stockQuantity, setStockQuantity] = useState("");
  const [stockOperation, setStockOperation] = useState<"add" | "remove" | "set">("add");
  const [minStockValue, setMinStockValue] = useState("");
  const [updating, setUpdating] = useState(false);
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [loadingTransactions, setLoadingTransactions] = useState(false);

  // Form states for create/edit
  const [formData, setFormData] = useState<CreateInventoryItemRequest>({
    name: "",
    description: "",
    unit: "unit",
    quantityInStock: 0,
    minimumStock: 0,
    costPrice: undefined,
    supplier: "",
    location: "",
    category: "",
  });

  // Get unique categories from inventory items
  const uniqueCategories = Array.from(
    new Set(inventory.map(item => item.category).filter(Boolean) as string[])
  ).sort();


  // Fetch inventory
  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const inventoryData = await inventoryApi.getAll({
        search: searchQuery || undefined,
        category: selectedCategory !== "all" ? selectedCategory : undefined,
        lowStockOnly: lowStockOnly || undefined,
      });

      setInventory(inventoryData);
    } catch (err) {
      console.error("Error fetching data:", err);
      setError("Failed to load inventory. Please try again.");
      toast.error("Failed to load inventory");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [searchQuery, selectedCategory, lowStockOnly]);

  const handleUpdateStock = async () => {
    if (!currentItem || !stockQuantity || parseInt(stockQuantity) <= 0) {
      toast.error("Please enter a valid quantity");
      return;
    }

    try {
      setUpdating(true);
      const result = await inventoryApi.updateStock(currentItem.id, {
        quantity: parseInt(stockQuantity),
        operation: stockOperation,
      });

      toast.success(result.message);
      setStockDialogOpen(false);
      setStockQuantity("");
      setCurrentItem(null);
      fetchData();
    } catch (error: any) {
      console.error("Error updating stock:", error);
      toast.error(error.response?.data?.message || "Failed to update stock");
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateMinimumStock = async () => {
    if (!currentItem || !minStockValue || parseInt(minStockValue) < 0) {
      toast.error("Please enter a valid minimum stock level");
      return;
    }

    try {
      setUpdating(true);
      const result = await inventoryApi.updateMinimumStock(
        currentItem.id,
        parseInt(minStockValue)
      );

      toast.success(result.message);
      setMinStockDialogOpen(false);
      setMinStockValue("");
      setCurrentItem(null);
      fetchData();
    } catch (error: any) {
      console.error("Error updating minimum stock:", error);
      toast.error(error.response?.data?.message || "Failed to update minimum stock");
    } finally {
      setUpdating(false);
    }
  };

  const openStockDialog = (item: InventoryItem, operation: "add" | "remove" | "set") => {
    setCurrentItem(item);
    setStockOperation(operation);
    setStockQuantity("");
    setStockDialogOpen(true);
  };

  const openMinStockDialog = (item: InventoryItem) => {
    setCurrentItem(item);
    setMinStockValue(item.minimumStock.toString());
    setMinStockDialogOpen(true);
  };

  const openCreateDialog = () => {
    setFormData({
      name: "",
      description: "",
      unit: "unit",
      quantityInStock: 0,
      minimumStock: 0,
      costPrice: undefined,
      supplier: "",
      location: "",
      category: "",
    });
    setCreateDialogOpen(true);
  };

  const openEditDialog = (item: InventoryItem) => {
    setCurrentItem(item);
    setFormData({
      name: item.name,
      description: item.description || "",
      unit: item.unit,
      minimumStock: item.minimumStock,
      costPrice: item.costPrice,
      supplier: item.supplier || "",
      location: item.location || "",
      category: item.category || "",
      imageUrl: item.imageUrl,
    });
    setEditDialogOpen(true);
  };

  const handleCreateInventory = async () => {
    if (!formData.name.trim()) {
      toast.error("Please enter item name");
      return;
    }

    try {
      setUpdating(true);
      await inventoryApi.create(formData);
      toast.success("Inventory item created successfully");
      setCreateDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error: any) {
      console.error("Error creating inventory item:", error);
      toast.error(error.response?.data?.message || "Failed to create inventory item");
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateInventory = async () => {
    if (!currentItem || !formData.name.trim()) {
      toast.error("Please enter item name");
      return;
    }

    try {
      setUpdating(true);
      await inventoryApi.update(currentItem.id, formData);
      toast.success("Inventory item updated successfully");
      setEditDialogOpen(false);
      setCurrentItem(null);
      resetForm();
      fetchData();
    } catch (error: any) {
      console.error("Error updating inventory item:", error);
      toast.error(error.response?.data?.message || "Failed to update inventory item");
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteInventory = async (item: InventoryItem) => {
    if (!confirm(`Are you sure you want to delete "${item.name}"?`)) {
      return;
    }

    try {
      await inventoryApi.delete(item.id);
      toast.success("Inventory item deleted successfully");
      fetchData();
    } catch (error: any) {
      console.error("Error deleting inventory item:", error);
      toast.error(error.response?.data?.message || "Failed to delete inventory item");
    }
  };


  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      unit: "unit",
      quantityInStock: 0,
      minimumStock: 0,
      costPrice: undefined,
      supplier: "",
      location: "",
      category: "",
    });
  };

  const fetchTransactions = async (itemId: number) => {
    setLoadingTransactions(true);
    try {
      const response = await inventoryApi.getTransactions(itemId, { limit: 50 });
      setTransactions(response.transactions);
    } catch (error) {
      console.error("Error fetching transactions:", error);
      toast.error("Failed to load transaction history");
    } finally {
      setLoadingTransactions(false);
    }
  };

  const getTransactionTypeColor = (type: string) => {
    switch (type) {
      case "ADD":
      case "PURCHASE":
      case "RETURN":
        return "text-green-600 bg-green-50 border-green-200";
      case "REMOVE":
      case "SALE":
      case "WASTAGE":
        return "text-red-600 bg-red-50 border-red-200";
      case "SET":
      case "ADJUSTMENT":
        return "text-blue-600 bg-blue-50 border-blue-200";
      default:
        return "text-gray-600 bg-gray-50 border-gray-200";
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStockStatus = (item: InventoryItem) => {
    if (item.minimumStock === 0) return "normal";
    if (item.quantityInStock === 0) return "out";
    if (item.quantityInStock <= item.minimumStock) return "low";
    return "normal";
  };

  const getStockStatusColor = (status: string) => {
    switch (status) {
      case "out":
        return "bg-red-100 text-red-700 border-red-300";
      case "low":
        return "bg-yellow-100 text-yellow-700 border-yellow-300";
      default:
        return "bg-green-100 text-green-700 border-green-300";
    }
  };

  const getStockStatusText = (status: string) => {
    switch (status) {
      case "out":
        return "Out of Stock";
      case "low":
        return "Low Stock";
      default:
        return "In Stock";
    }
  };

  const lowStockCount = inventory.filter(
    (item) => item.minimumStock > 0 && item.quantityInStock <= item.minimumStock
  ).length;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Inventory Management</h1>
              <p className="text-muted-foreground">Track and manage stock levels</p>
            </div>
            <div className="flex items-center gap-3">
              {lowStockCount > 0 && (
                <Badge variant="destructive" className="text-sm px-3 py-1">
                  <AlertTriangle className="h-4 w-4 mr-1" />
                  {lowStockCount} Low Stock Item{lowStockCount !== 1 ? "s" : ""}
                </Badge>
              )}
              <Button onClick={openCreateDialog}>
                <Plus className="mr-2 h-4 w-4" />
                Add Inventory Item
              </Button>
            </div>
          </div>
        </motion.div>

        <Separator />

        <div className="space-y-4">
          <div className="bg-card rounded-lg border shadow-sm p-1">
            <div className="p-4 flex flex-col sm:flex-row gap-4 items-center">
              <div className="relative w-full max-w-md">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search inventory..."
                  className="pl-8"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    className="absolute right-2.5 top-2.5"
                    onClick={() => setSearchQuery("")}
                  >
                    <XCircle className="h-4 w-4 text-muted-foreground hover:text-foreground" />
                  </button>
                )}
              </div>

              <Button
                variant="outline"
                size="sm"
                className="h-9 ml-auto"
                onClick={() => setIsFilterExpanded(!isFilterExpanded)}
              >
                <Filter className="mr-2 h-4 w-4" />
                Filters
                {isFilterExpanded ? (
                  <ChevronUp className="ml-2 h-4 w-4" />
                ) : (
                  <ChevronDown className="ml-2 h-4 w-4" />
                )}
              </Button>
            </div>

            <AnimatePresence>
              {isFilterExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="overflow-hidden"
                >
                  <div className="border-t p-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="text-sm font-medium mb-1 block">Category</label>
                        <Select
                          value={selectedCategory}
                          onValueChange={setSelectedCategory}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="All Categories" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Categories</SelectItem>
                            {uniqueCategories.map((category) => (
                              <SelectItem key={category} value={category}>
                                {category}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex items-end">
                        <Button
                          variant={lowStockOnly ? "default" : "outline"}
                          onClick={() => setLowStockOnly(!lowStockOnly)}
                          className="w-full"
                        >
                          <AlertTriangle className="h-4 w-4 mr-2" />
                          Low Stock Only
                        </Button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              {[...Array(10)].map((_, i) => (
                <Card key={i} className="overflow-hidden">
                  <CardHeader>
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-1/2 mt-2" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-20 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : error ? (
            <div className="bg-destructive/10 p-4 rounded-lg flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              <p>{error}</p>
              <Button variant="outline" size="sm" className="ml-auto" onClick={fetchData}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Retry
              </Button>
            </div>
          ) : inventory.length === 0 ? (
            <div className="text-center py-10 bg-muted rounded-lg">
              <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">
                {searchQuery || selectedCategory !== "all" || lowStockOnly
                  ? "No items match your filters"
                  : "No inventory items found"}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              <AnimatePresence>
                {inventory.map((item) => {
                  const status = getStockStatus(item);
                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Card className="overflow-hidden hover:shadow-lg transition-shadow duration-200 h-full flex flex-col">
                        <CardHeader className="pb-3">
                          <div className="flex items-start justify-between">
                            <CardTitle className="text-lg font-bold line-clamp-2">
                              {item.name}
                            </CardTitle>
                          </div>
                          <div className="flex flex-wrap gap-2 mt-2">
                            {item.category && (
                              <Badge variant="outline" className="w-fit">
                                {item.category}
                              </Badge>
                            )}
                            <Badge
                              className={`w-fit ${getStockStatusColor(status)}`}
                            >
                              {getStockStatusText(status)}
                            </Badge>
                            {item.unit && (
                              <Badge variant="secondary" className="w-fit text-xs">
                                {item.unit}
                              </Badge>
                            )}
                          </div>
                        </CardHeader>
                        <CardContent className="pb-3 flex-1 flex flex-col">
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-sm text-muted-foreground">Current Stock:</span>
                              <span className="text-lg font-bold">{item.quantityInStock} {item.unit}</span>
                            </div>
                            {item.minimumStock > 0 && (
                              <div className="flex items-center justify-between">
                                <span className="text-sm text-muted-foreground">Min. Stock:</span>
                                <span className="text-sm font-medium">{item.minimumStock} {item.unit}</span>
                              </div>
                            )}
                            {item.costPrice && (
                              <div className="flex items-center justify-between">
                                <span className="text-sm text-muted-foreground">Cost Price:</span>
                                <span className="text-sm font-medium">₹{Number(item.costPrice).toFixed(2)}</span>
                              </div>
                            )}
                            {item.supplier && (
                              <div className="text-xs text-muted-foreground">
                                Supplier: {item.supplier}
                              </div>
                            )}
                            {item.location && (
                              <div className="text-xs text-muted-foreground">
                                Location: {item.location}
                              </div>
                            )}
                            {item.imageUrl && (
                              <div className="aspect-square max-h-32 mx-auto bg-muted rounded-lg p-2 flex items-center justify-center overflow-hidden">
                                <img
                                  src={item.imageUrl}
                                  alt={item.name}
                                  className="max-h-full max-w-full object-contain"
                                />
                              </div>
                            )}
                          </div>
                        </CardContent>
                        <div className="px-6 pb-4 pt-3 border-t space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openStockDialog(item, "add")}
                              className="text-green-600 hover:text-green-700"
                            >
                              <Plus className="h-3 w-3 mr-1" />
                              Add
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openStockDialog(item, "remove")}
                              className="text-red-600 hover:text-red-700"
                              disabled={item.quantityInStock === 0}
                            >
                              <Minus className="h-3 w-3 mr-1" />
                              Remove
                            </Button>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openStockDialog(item, "set")}
                            className="w-full"
                          >
                            <Edit className="h-3 w-3 mr-1" />
                            Set Quantity
                          </Button>
                          <div className="grid grid-cols-2 gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => openEditDialog(item)}
                              className="text-xs"
                            >
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => openMinStockDialog(item)}
                              className="text-xs"
                            >
                              Min. Stock
                            </Button>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setCurrentItem(item);
                              setTransactionsDialogOpen(true);
                              fetchTransactions(item.id);
                            }}
                            className="w-full text-xs"
                          >
                            View History
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeleteInventory(item)}
                            className="w-full text-xs"
                          >
                            Delete
                          </Button>
                        </div>
                      </Card>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Update Stock Dialog */}
        <Dialog open={stockDialogOpen} onOpenChange={setStockDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {stockOperation === "add"
                  ? "Add Stock"
                  : stockOperation === "remove"
                  ? "Remove Stock"
                  : "Set Stock Quantity"}
              </DialogTitle>
              <DialogDescription>
                {currentItem && (
                  <>
                    {currentItem.name}
                    <br />
                    Current Stock: <strong>{currentItem.quantityInStock}</strong>
                  </>
                )}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  value={stockQuantity}
                  onChange={(e) => setStockQuantity(e.target.value)}
                  placeholder="Enter quantity"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setStockDialogOpen(false);
                  setStockQuantity("");
                  setCurrentItem(null);
                }}
                disabled={updating}
              >
                Cancel
              </Button>
              <Button onClick={handleUpdateStock} disabled={updating}>
                {updating ? "Updating..." : "Update"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Update Minimum Stock Dialog */}
        <Dialog open={minStockDialogOpen} onOpenChange={setMinStockDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Set Minimum Stock Level</DialogTitle>
              <DialogDescription>
                {currentItem && (
                  <>
                    {currentItem.name}
                    <br />
                    Current Stock: <strong>{currentItem.quantityInStock}</strong>
                    <br />
                    Current Min. Stock: <strong>{currentItem.minimumStock}</strong>
                  </>
                )}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="minStock">Minimum Stock Level</Label>
                <Input
                  id="minStock"
                  type="number"
                  min="0"
                  value={minStockValue}
                  onChange={(e) => setMinStockValue(e.target.value)}
                  placeholder="Enter minimum stock level"
                />
                <p className="text-xs text-muted-foreground">
                  Set to 0 to disable low stock alerts for this item
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setMinStockDialogOpen(false);
                  setMinStockValue("");
                  setCurrentItem(null);
                }}
                disabled={updating}
              >
                Cancel
              </Button>
              <Button onClick={handleUpdateMinimumStock} disabled={updating}>
                {updating ? "Updating..." : "Update"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Create Inventory Item Dialog */}
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Inventory Item</DialogTitle>
              <DialogDescription>
                Add a new item to your inventory
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Item Name <span className="text-red-500">*</span></Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter item name"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="unit">Unit</Label>
                  <Select
                    value={formData.unit}
                    onValueChange={(value) => setFormData({ ...formData, unit: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select unit" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unit">Unit</SelectItem>
                      <SelectItem value="kg">Kilogram (kg)</SelectItem>
                      <SelectItem value="g">Gram (g)</SelectItem>
                      <SelectItem value="liters">Liters</SelectItem>
                      <SelectItem value="ml">Milliliters (ml)</SelectItem>
                      <SelectItem value="pieces">Pieces</SelectItem>
                      <SelectItem value="boxes">Boxes</SelectItem>
                      <SelectItem value="packets">Packets</SelectItem>
                      <SelectItem value="bottles">Bottles</SelectItem>
                      <SelectItem value="cans">Cans</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Enter description (optional)"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="quantityInStock">Initial Stock Quantity</Label>
                  <Input
                    id="quantityInStock"
                    type="number"
                    min="0"
                    value={formData.quantityInStock || ""}
                    onChange={(e) => setFormData({ ...formData, quantityInStock: parseInt(e.target.value) || 0 })}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="minimumStock">Minimum Stock Level</Label>
                  <Input
                    id="minimumStock"
                    type="number"
                    min="0"
                    value={formData.minimumStock || ""}
                    onChange={(e) => setFormData({ ...formData, minimumStock: parseInt(e.target.value) || 0 })}
                    placeholder="0"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="costPrice">Cost Price (₹)</Label>
                  <Input
                    id="costPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.costPrice || ""}
                    onChange={(e) => setFormData({ ...formData, costPrice: parseFloat(e.target.value) || undefined })}
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Input
                    id="category"
                    value={formData.category || ""}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    placeholder="e.g., Food, Beverages, Supplies"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="supplier">Supplier</Label>
                  <Input
                    id="supplier"
                    value={formData.supplier || ""}
                    onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                    placeholder="Supplier name (optional)"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location">Storage Location</Label>
                  <Input
                    id="location"
                    value={formData.location || ""}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="Storage location (optional)"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setCreateDialogOpen(false);
                  resetForm();
                }}
                disabled={updating}
              >
                Cancel
              </Button>
              <Button onClick={handleCreateInventory} disabled={updating}>
                {updating ? "Creating..." : "Create Item"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Inventory Item Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Inventory Item</DialogTitle>
              <DialogDescription>
                Update inventory item details
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-name">Item Name <span className="text-red-500">*</span></Label>
                  <Input
                    id="edit-name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter item name"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-unit">Unit</Label>
                  <Select
                    value={formData.unit}
                    onValueChange={(value) => setFormData({ ...formData, unit: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select unit" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unit">Unit</SelectItem>
                      <SelectItem value="kg">Kilogram (kg)</SelectItem>
                      <SelectItem value="g">Gram (g)</SelectItem>
                      <SelectItem value="liters">Liters</SelectItem>
                      <SelectItem value="ml">Milliliters (ml)</SelectItem>
                      <SelectItem value="pieces">Pieces</SelectItem>
                      <SelectItem value="boxes">Boxes</SelectItem>
                      <SelectItem value="packets">Packets</SelectItem>
                      <SelectItem value="bottles">Bottles</SelectItem>
                      <SelectItem value="cans">Cans</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-description">Description</Label>
                <Input
                  id="edit-description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Enter description (optional)"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-minimumStock">Minimum Stock Level</Label>
                <Input
                  id="edit-minimumStock"
                  type="number"
                  min="0"
                  value={formData.minimumStock || ""}
                  onChange={(e) => setFormData({ ...formData, minimumStock: parseInt(e.target.value) || 0 })}
                  placeholder="0"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-costPrice">Cost Price (₹)</Label>
                  <Input
                    id="edit-costPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.costPrice || ""}
                    onChange={(e) => setFormData({ ...formData, costPrice: parseFloat(e.target.value) || undefined })}
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-category">Category</Label>
                  <Input
                    id="edit-category"
                    value={formData.category || ""}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    placeholder="e.g., Food, Beverages, Supplies"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-supplier">Supplier</Label>
                  <Input
                    id="edit-supplier"
                    value={formData.supplier || ""}
                    onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                    placeholder="Supplier name (optional)"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-location">Storage Location</Label>
                  <Input
                    id="edit-location"
                    value={formData.location || ""}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="Storage location (optional)"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setEditDialogOpen(false);
                  setCurrentItem(null);
                  resetForm();
                }}
                disabled={updating}
              >
                Cancel
              </Button>
              <Button onClick={handleUpdateInventory} disabled={updating}>
                {updating ? "Updating..." : "Update Item"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Transaction History Dialog */}
        <Dialog open={transactionsDialogOpen} onOpenChange={setTransactionsDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Transaction History</DialogTitle>
              <DialogDescription>
                {currentItem && `Stock movements for ${currentItem.name}`}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              {loadingTransactions ? (
                <div className="text-center py-8">
                  <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto"></div>
                  <p className="mt-4 text-sm text-muted-foreground">Loading transactions...</p>
                </div>
              ) : transactions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No transactions found
                </div>
              ) : (
                <div className="space-y-2">
                  {transactions.map((transaction) => (
                    <div
                      key={transaction.id}
                      className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge
                              className={getTransactionTypeColor(transaction.transactionType)}
                            >
                              {transaction.transactionType}
                            </Badge>
                            <span className="text-sm font-medium">
                              {transaction.quantity > 0 ? "+" : ""}
                              {transaction.quantity} {currentItem?.unit || "units"}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm text-muted-foreground">
                            <div>
                              <span className="font-medium">Before:</span> {transaction.previousQuantity}
                            </div>
                            <div>
                              <span className="font-medium">After:</span> {transaction.newQuantity}
                            </div>
                            {transaction.costPerUnit && (
                              <div>
                                <span className="font-medium">Cost/Unit:</span> ₹
                                {Number(transaction.costPerUnit).toFixed(2)}
                              </div>
                            )}
                            {transaction.totalCost && (
                              <div>
                                <span className="font-medium">Total Cost:</span> ₹
                                {Number(transaction.totalCost).toFixed(2)}
                              </div>
                            )}
                          </div>
                          {transaction.reason && (
                            <div className="mt-2 text-sm">
                              <span className="font-medium">Reason:</span> {transaction.reason}
                            </div>
                          )}
                          {transaction.notes && (
                            <div className="mt-1 text-sm text-muted-foreground">
                              {transaction.notes}
                            </div>
                          )}
                          {transaction.referenceNumber && (
                            <div className="mt-1 text-xs text-muted-foreground">
                              Reference: {transaction.referenceNumber}
                            </div>
                          )}
                        </div>
                        <div className="text-right text-xs text-muted-foreground">
                          {formatDate(transaction.createdAt)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setTransactionsDialogOpen(false);
                  setCurrentItem(null);
                  setTransactions([]);
                }}
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

      </div>
    </AdminLayout>
  );
}
