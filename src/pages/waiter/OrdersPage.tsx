import { useState, useEffect } from "react";
import { WaiterLayout } from "../../components/layout/WaiterLayout";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";

import {
  CheckCircle,
  MoreVertical,
  Clock,
  XCircle,
  Search,
  Filter,
  ArrowRight,
  Eye,
  BedDouble,
  Table as TableIcon,
  X,
  Copy,
  Receipt,
} from "lucide-react";
import { Input } from "../../components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { ordersApi, WaiterOrder } from "../../lib/api/orders";
import { toast } from "sonner";
import { ReceiptGenerator } from "../../components/pos/ReceiptGenerator";
import { useSocket } from "../../lib/SocketContext";
import { getUserFromToken } from "../../lib/AuthHelpers";

// Define interface to represent an order with table name for easy display
interface DisplayOrder extends WaiterOrder {
  tableName: string;
}

function OrdersPage() {
  const [orders, setOrders] = useState<DisplayOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<DisplayOrder | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [orderTypeFilter, setOrderTypeFilter] = useState<'all' | 'room' | 'table'>('all');
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancellingOrder, setCancellingOrder] = useState<DisplayOrder | null>(null);
  const [cancellationReason, setCancellationReason] = useState("");
  const [cancelledByName, setCancelledByName] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [duplicateBillDialogOpen, setDuplicateBillDialogOpen] = useState(false);
  const [duplicateBillOrder, setDuplicateBillOrder] = useState<DisplayOrder | null>(null);
  const [duplicateReason, setDuplicateReason] = useState("");
  const [generatingDuplicate, setGeneratingDuplicate] = useState(false);
  const [receiptViewOpen, setReceiptViewOpen] = useState(false);
  const [receiptOrder, setReceiptOrder] = useState<DisplayOrder | null>(null);
  const { socket } = useSocket();

  // Set up socket listeners for real-time updates
  useEffect(() => {
    // Listen for new orders being created
    socket.on("order:status-change", (updatedOrder) => {
      // Transform for display with table name
      const displayOrder = {
        ...updatedOrder,
        tableName: updatedOrder.table
          ? `Table ${updatedOrder.table.number}`
          : `Table ID: ${updatedOrder.tableId}`,
      };

      setOrders((prevOrders) => {
        // Check if the order already exists in our list
        const orderExists = prevOrders.some(
          (order) => order.id === updatedOrder.id
        );

        if (!orderExists) {
          // It's a new order
          toast.info(`New order #${updatedOrder.id} received!`);
          return [displayOrder, ...prevOrders];
        } else {
          // It's an update to an existing order
          toast.info(
            `Order #${updatedOrder.id} status updated to ${updatedOrder.status}!`
          );
          return prevOrders.map((order) =>
            order.id === updatedOrder.id ? displayOrder : order
          );
        }
      });
    });

    // If we get a specific preparing status event
    socket.on("order:status-preparing", (updatedOrder) => {
      // Transform for display with table name
      const displayOrder = {
        ...updatedOrder,
        tableName: updatedOrder.table
          ? `Table ${updatedOrder.table.number}`
          : `Table ID: ${updatedOrder.tableId}`,
      };

      setOrders((prevOrders) => {
        // Check if the order already exists in our list
        const orderExists = prevOrders.some(
          (order) => order.id === updatedOrder.id
        );

        if (!orderExists) {
          toast.info(`New order #${updatedOrder.id} is being prepared!`);
          return [displayOrder, ...prevOrders];
        } else {
          toast.info(`Order #${updatedOrder.id} is now being prepared!`);
          return prevOrders.map((order) =>
            order.id === updatedOrder.id ? displayOrder : order
          );
        }
      });
    });

    socket.on("order:new-order", (newOrder) => {
      // Transform for display with table name
      console.log("newOrder", newOrder);
      const displayOrder = {
        ...newOrder,
        tableName: newOrder.table
          ? `Table ${newOrder.table.number}`
          : `Table ID: ${newOrder.tableId}`,
      };

      toast.success(`New order #${newOrder.id} received!`, {
        description: `From ${displayOrder.tableName}`,
      });

      setOrders((prevOrders) => [displayOrder, ...prevOrders]);
    });

    // Clean up listeners when component unmounts
    return () => {
      socket.off("order:status-change");
      socket.off("order:status-preparing");
      socket.off("order:new-order");
    };
  }, [socket]);

  // Fetch orders on component mount
  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const data = await ordersApi.getAll();

      // Transform orders for display, ensuring table name is available
      const displayOrders = data.map((order) => ({
        ...order,
        tableName: order.table
          ? `Table ${order.table.tableNumber}`
          : `Table ID: ${order.tableId}`,
      }));

      setOrders(displayOrders);
    } catch (error) {
      console.error("Error fetching orders:", error);
      toast.error("Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  // Filter orders based on search and status
  const filtered = orders.filter((order) => {
    const matchesSearch =
      searchQuery === "" ||
      order.tableName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.id.toString().includes(searchQuery) ||
      (order.billNumber && order.billNumber.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus =
      statusFilter === "all" || order.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Apply order type filter to the already filtered (by search and status) orders
  const filteredOrders = filtered.filter(order => {
    if (orderTypeFilter === 'all') return true;
    if (orderTypeFilter === 'room') return !!order.roomId;
    if (orderTypeFilter === 'table') return !!order.tableId;
    return true;
  });

  // Handle status update
  const handleUpdateStatus = async (
    orderId: number,
    newStatus: WaiterOrder["status"]
  ) => {
    try {
      await ordersApi.updateStatus(orderId, newStatus);

      // Update local state
      setOrders((prevOrders) =>
        prevOrders.map((order) =>
          order.id === orderId ? { ...order, status: newStatus } : order
        )
      );

      toast.success(`Order #${orderId} status updated`);

      // If we were viewing this order's details, update the selected order too
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder({
          ...selectedOrder,
          status: newStatus,
        });
      }
    } catch (error) {
      console.error(`Error updating order ${orderId} status:`, error);
      toast.error("Failed to update order status");
    }
  };

  // Handle cancel order
  const handleCancelOrder = (order: DisplayOrder) => {
    const userPayload = getUserFromToken();
    const defaultName = userPayload?.name || (userPayload?.email ? userPayload.email.split('@')[0] : 'Staff');
    setCancellingOrder(order);
    setCancelledByName(defaultName);
    setCancellationReason("");
    setCancelDialogOpen(true);
  };

  const confirmCancelOrder = async () => {
    if (!cancellingOrder || !cancellationReason.trim() || cancellationReason.trim().length < 3) {
      toast.error("Please provide a cancellation reason (at least 3 characters)");
      return;
    }

    try {
      setCancelling(true);
      await ordersApi.cancelOrder(
        cancellingOrder.id, 
        cancellationReason.trim(),
        cancelledByName.trim() || undefined
      );

      const formattedReason = cancelledByName.trim() 
        ? `[Cancelled by ${cancelledByName.trim()}] ${cancellationReason.trim()}` 
        : cancellationReason.trim();

      // Update local state
      setOrders((prevOrders) =>
        prevOrders.map((order) =>
          order.id === cancellingOrder.id 
            ? { ...order, status: "CANCELLED", cancellationReason: formattedReason } 
            : order
        )
      );

      toast.success(`Order #${cancellingOrder.id} cancelled successfully`);
      setCancelDialogOpen(false);
      setCancellingOrder(null);
      setCancellationReason("");
      setCancelledByName("");

      // If we were viewing this order's details, update the selected order too
      if (selectedOrder && selectedOrder.id === cancellingOrder.id) {
        setSelectedOrder({
          ...selectedOrder,
          status: "CANCELLED",
          cancellationReason: formattedReason,
        });
      }
    } catch (error: any) {
      console.error(`Error cancelling order ${cancellingOrder.id}:`, error);
      toast.error(error.response?.data?.error || "Failed to cancel order");
    } finally {
      setCancelling(false);
    }
  };

  // Handle generate duplicate bill
  const handleGenerateDuplicateBill = (order: DisplayOrder) => {
    setDuplicateBillOrder(order);
    setDuplicateReason("");
    setDuplicateBillDialogOpen(true);
  };

  const confirmGenerateDuplicateBill = async () => {
    if (!duplicateBillOrder || !duplicateReason.trim() || duplicateReason.trim().length < 3) {
      toast.error("Please provide a reason for duplicate bill (minimum 3 characters)");
      return;
    }

    try {
      setGeneratingDuplicate(true);
      const response = await ordersApi.generateDuplicateBill(duplicateBillOrder.id, duplicateReason.trim());
      
      toast.success(`Duplicate bill generated successfully! New Order #${response.order.id}`);
      setDuplicateBillDialogOpen(false);
      setDuplicateBillOrder(null);
      setDuplicateReason("");
      
      // Refresh orders list
      fetchOrders();
    } catch (error: any) {
      console.error(`Error generating duplicate bill for order ${duplicateBillOrder.id}:`, error);
      toast.error(error.response?.data?.error || "Failed to generate duplicate bill");
    } finally {
      setGeneratingDuplicate(false);
    }
  };

  // Format time elapsed since order was created
  const formatTimeElapsed = (timestamp: string) => {
    const orderTime = new Date(timestamp);
    const now = new Date();
    const diffInMinutes = Math.floor(
      (now.getTime() - orderTime.getTime()) / (1000 * 60)
    );

    if (diffInMinutes < 1) return "Just now";
    if (diffInMinutes === 1) return "1 minute ago";
    if (diffInMinutes < 60) return `${diffInMinutes} minutes ago`;

    const hours = Math.floor(diffInMinutes / 60);
    if (hours === 1) return "1 hour ago";
    return `${hours} hours ago`;
  };

  // Format price to currency
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(price);
  };

  // Get appropriate badge for order status
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return (
          <Badge className="bg-primary">
            <Clock className="h-3 w-3 mr-1" />
            Pending
          </Badge>
        );
      case "PREPARING":
        return (
          <Badge variant="outline" className="border-amber-500 text-amber-500">
            <Clock className="h-3 w-3 mr-1" />
            Preparing
          </Badge>
        );
      case "READY":
        return (
          <Badge className="bg-green-500">
            <CheckCircle className="h-3 w-3 mr-1" />
            Ready
          </Badge>
        );
      case "DELIVERED":
        return (
          <Badge variant="outline" className="border-gray-500 text-gray-500">
            <CheckCircle className="h-3 w-3 mr-1" />
            Delivered
          </Badge>
        );
      case "COMPLETED":
        return (
          <Badge variant="outline" className="border-green-500 text-green-500">
            <CheckCircle className="h-3 w-3 mr-1" />
            Completed
          </Badge>
        );
      case "CANCELLED":
        return (
          <Badge variant="destructive">
            <XCircle className="h-3 w-3 mr-1" />
            Cancelled
          </Badge>
        );
      default:
        return <Badge>{status}</Badge>;
    }
  };

  return (
    <WaiterLayout>
      <header className="mb-8">
        <h1 className="text-3xl font-bold">Order Status</h1>
        <p className="text-muted-foreground">Track and manage all orders</p>
      </header>

      {/* Filters and search */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by table, order ID, or bill number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="min-w-[180px]">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <div className="flex items-center">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter by status" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Orders</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="PREPARING">Preparing</SelectItem>
              <SelectItem value="READY">Ready</SelectItem>
              <SelectItem value="DELIVERED">Delivered</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={fetchOrders} variant="outline">
          Refresh
        </Button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-2">
        <button className={`px-3 py-1 rounded ${orderTypeFilter === 'all' ? 'bg-primary text-white' : 'bg-muted'}`} onClick={() => setOrderTypeFilter('all')}>All</button>
        <button className={`px-3 py-1 rounded ${orderTypeFilter === 'room' ? 'bg-pink-600 text-white' : 'bg-muted'}`} onClick={() => setOrderTypeFilter('room')}><BedDouble className="inline h-4 w-4 mr-1" />Room Orders</button>
        <button className={`px-3 py-1 rounded ${orderTypeFilter === 'table' ? 'bg-blue-600 text-white' : 'bg-muted'}`} onClick={() => setOrderTypeFilter('table')}><TableIcon className="inline h-4 w-4 mr-1" />Table Orders</button>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin h-8 w-8 border-t-2 border-b-2 border-primary rounded-full"></div>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-muted/20 border rounded-lg p-8 text-center">
          <XCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium">No orders found</h3>
          <p className="text-muted-foreground">
            Try changing your search or filter criteria
          </p>
        </div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order ID</TableHead>
                <TableHead>Table</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">#{order.id}</TableCell>
                    <TableCell>
                      {/* In each order row, show badge and info */}
                      <div className="flex items-center gap-2">
                        {order.roomId ? (
                          <span className="inline-flex items-center px-2 py-0.5 bg-pink-100 text-pink-700 rounded text-xs font-semibold"><BedDouble className="h-4 w-4 mr-1" />Room {order.room?.roomNumber || order.roomId}{order.room?.type ? ` - ${order.room.type.name}` : ''}</span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs font-semibold"><TableIcon className="h-4 w-4 mr-1" />Table {order.table?.tableNumber || order.tableId}</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{getStatusBadge(order.status)}</TableCell>
                    <TableCell>{order.orderItems.length} items</TableCell>
                    <TableCell>{formatPrice(order.total)}</TableCell>
                    <TableCell>{formatTimeElapsed(order.createdAt)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setSelectedOrder(order);
                            setIsDetailsOpen(true);
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {order.status === "PENDING" && (
                              <>
                                <DropdownMenuItem
                                  onClick={() =>
                                    handleUpdateStatus(order.id, "PREPARING")
                                  }
                                >
                                  <Clock className="h-4 w-4 mr-2" />
                                  Mark as Preparing
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleCancelOrder(order)}
                                  className="text-red-600"
                                >
                                  <X className="h-4 w-4 mr-2" />
                                  Cancel Order
                                </DropdownMenuItem>
                              </>
                            )}
                            {order.status === "PREPARING" && (
                              <>
                                <DropdownMenuItem disabled>
                                  Only chef can mark as ready
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleCancelOrder(order)}
                                  className="text-red-600"
                                >
                                  <X className="h-4 w-4 mr-2" />
                                  Cancel Order
                                </DropdownMenuItem>
                              </>
                            )}
                            {order.status === "READY" && (
                              <>
                                <DropdownMenuItem
                                  onClick={() =>
                                    handleUpdateStatus(order.id, "DELIVERED")
                                  }
                                >
                                  <ArrowRight className="h-4 w-4 mr-2" />
                                  Mark as Delivered
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleCancelOrder(order)}
                                  className="text-red-600"
                                >
                                  <X className="h-4 w-4 mr-2" />
                                  Cancel Order
                                </DropdownMenuItem>
                              </>
                            )}
                            {order.status === "DELIVERED" && (
                              <DropdownMenuItem
                                onClick={() =>
                                  handleUpdateStatus(order.id, "COMPLETED")
                                }
                              >
                                <CheckCircle className="h-4 w-4 mr-2" />
                                Mark as Completed
                              </DropdownMenuItem>
                            )}
                            {order.status === "COMPLETED" && (
                              <>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setReceiptOrder(order);
                                    setReceiptViewOpen(true);
                                  }}
                                >
                                  <Receipt className="h-4 w-4 mr-2" />
                                  View Receipt/Bill
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setSelectedOrder(order);
                                    setIsDetailsOpen(true);
                                  }}
                                >
                                  <Eye className="h-4 w-4 mr-2" />
                                  View Order Details
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleGenerateDuplicateBill(order)}
                                >
                                  <Copy className="h-4 w-4 mr-2" />
                                  Generate Duplicate Bill
                                </DropdownMenuItem>
                              </>
                            )}
                            {order.status === "CANCELLED" && (
                              <DropdownMenuItem disabled>
                                <XCircle className="h-4 w-4 mr-2" />
                                Order Cancelled
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Order Details Dialog */}
      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Order Details</DialogTitle>
            <DialogDescription>
              {selectedOrder &&
                `Order #${selectedOrder.id} from ${selectedOrder.tableName}`}
            </DialogDescription>
          </DialogHeader>
          {selectedOrder && (
            <>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Status</span>
                  {getStatusBadge(selectedOrder.status)}
                </div>
                <div className="border rounded-lg divide-y">
                  {selectedOrder.orderItems.map((item) => {
                    const isComplimentary = item.isComplimentary || false;
                    const hasDiscount = Number(item.discountAmount) > 0 && !isComplimentary;
                    const itemTotal = Number(item.price) * item.quantity;
                    const discountAmount = Number(item.discountAmount) || 0;
                    const finalPrice = isComplimentary ? 0 : (itemTotal - discountAmount);
                    
                    return (
                      <div key={item.id} className="p-3 flex justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium">
                              {item.item?.name || `Item #${item.itemId}`}
                            </span>
                            {isComplimentary && (
                              <Badge className="bg-green-100 text-green-700 border-green-300 text-xs">
                                COMPLIMENTARY
                              </Badge>
                            )}
                            {hasDiscount && (
                              <Badge className="bg-blue-100 text-blue-700 border-blue-300 text-xs">
                                DISCOUNTED
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            Quantity: {item.quantity}
                          </p>
                          {isComplimentary && item.complimentaryCustomerName && (
                            <p className="text-xs text-green-600 mt-1">
                              Customer: {item.complimentaryCustomerName} ({item.complimentaryCustomerPhone})
                            </p>
                          )}
                          {hasDiscount && item.discountPercentage && (
                            <p className="text-xs text-blue-600 mt-1">
                              Discount: {Number(item.discountPercentage).toFixed(1)}% (₹{discountAmount.toFixed(2)})
                              {item.discountReason && ` - ${item.discountReason}`}
                            </p>
                          )}
                        </div>
                        <div className="text-right ml-4">
                          {isComplimentary ? (
                            <>
                              <span className="text-green-600 font-semibold">₹0.00</span>
                              <p className="text-xs text-muted-foreground line-through">
                                {formatPrice(item.price)} each
                              </p>
                            </>
                          ) : hasDiscount ? (
                            <>
                              <span className="text-blue-600 font-semibold">{formatPrice(finalPrice)}</span>
                              <p className="text-xs text-muted-foreground line-through">
                                {formatPrice(itemTotal)}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {formatPrice(item.price)} each
                              </p>
                            </>
                          ) : (
                            <>
                              <span>{formatPrice(itemTotal)}</span>
                              <p className="text-xs text-muted-foreground">
                                {formatPrice(item.price)} each
                              </p>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between font-medium text-lg">
                  <span>Total</span>
                  <span>{formatPrice(selectedOrder.total)}</span>
                </div>
                <div className="text-sm text-muted-foreground">
                  Order placed {formatTimeElapsed(selectedOrder.createdAt)}
                </div>
              </div>
              <DialogFooter className="sm:justify-between">
                <Button
                  variant="outline"
                  onClick={() => setIsDetailsOpen(false)}
                >
                  Close
                </Button>
                {selectedOrder.status === "PENDING" && (
                  <>
                    <Button
                      onClick={() => {
                        handleUpdateStatus(selectedOrder.id, "PREPARING");
                        setIsDetailsOpen(false);
                      }}
                    >
                      <Clock className="h-4 w-4 mr-2" />
                      Mark as Preparing
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={() => {
                        setIsDetailsOpen(false);
                        handleCancelOrder(selectedOrder);
                      }}
                    >
                      <X className="h-4 w-4 mr-2" />
                      Cancel Order
                    </Button>
                  </>
                )}
                {selectedOrder.status === "PREPARING" && (
                  <Button
                    variant="destructive"
                    onClick={() => {
                      setIsDetailsOpen(false);
                      handleCancelOrder(selectedOrder);
                    }}
                  >
                    <X className="h-4 w-4 mr-2" />
                    Cancel Order
                  </Button>
                )}
                {selectedOrder.status === "READY" && (
                  <>
                    <Button
                      className="bg-green-500 hover:bg-green-600"
                      onClick={() => {
                        handleUpdateStatus(selectedOrder.id, "DELIVERED");
                        setIsDetailsOpen(false);
                      }}
                    >
                      <ArrowRight className="h-4 w-4 mr-2" />
                      Mark as Delivered
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={() => {
                        setIsDetailsOpen(false);
                        handleCancelOrder(selectedOrder);
                      }}
                    >
                      <X className="h-4 w-4 mr-2" />
                      Cancel Order
                    </Button>
                  </>
                )}
                {selectedOrder.status === "DELIVERED" && (
                  <Button
                    className="bg-green-500 hover:bg-green-600"
                    onClick={() => {
                      handleUpdateStatus(selectedOrder.id, "COMPLETED");
                      setIsDetailsOpen(false);
                    }}
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Mark as Completed
                  </Button>
                )}
                {selectedOrder.status === "CANCELLED" && selectedOrder.cancellationReason && (
                  <div className="w-full p-3 bg-red-50 border border-red-200 rounded-md">
                    <p className="text-sm font-medium text-red-800">Cancelled</p>
                    <p className="text-xs text-red-600 mt-1">Reason: {selectedOrder.cancellationReason}</p>
                  </div>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Cancel Order Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Order</DialogTitle>
            <DialogDescription>
              {cancellingOrder && `Record cancellation details for Order #${cancellingOrder.id}`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-700">Cancelled By (Staff / User) *</label>
              <Input
                value={cancelledByName}
                onChange={(e) => setCancelledByName(e.target.value)}
                placeholder="Enter staff name or ID..."
                className="h-9"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-700">Quick Reasons</label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Guest Changed Mind",
                  "Kitchen Delayed / Busy",
                  "Wrong Item Ordered",
                  "Item Out of Stock",
                  "Customer Left Table",
                  "Duplicate Order",
                ].map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setCancellationReason(reason)}
                    className="text-xs px-2.5 py-1 bg-gray-100 hover:bg-red-50 hover:text-red-700 hover:border-red-200 border rounded-full transition-colors font-medium text-gray-700"
                  >
                    + {reason}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-700">Cancellation Reason *</label>
              <textarea
                className="w-full min-h-[90px] p-2 text-xs border rounded-md resize-none focus:ring-1 focus:ring-red-500 focus:outline-none"
                value={cancellationReason}
                onChange={(e) => setCancellationReason(e.target.value)}
                placeholder="Enter detailed reason for cancellation..."
                maxLength={500}
              />
              <p className="text-[11px] text-muted-foreground text-right">
                {cancellationReason.length}/500 chars (min 3)
              </p>
            </div>

            {cancellingOrder && (
              <div className="p-2.5 bg-red-50/60 border border-red-100 rounded-lg text-xs text-red-900">
                <span className="font-semibold block">Order Summary:</span>
                Order #{cancellingOrder.id} • {cancellingOrder.tableName} • ₹{formatPrice(cancellingOrder.total)}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setCancelDialogOpen(false);
                setCancellingOrder(null);
                setCancellationReason("");
                setCancelledByName("");
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={confirmCancelOrder}
              disabled={cancelling || !cancellationReason.trim() || cancellationReason.trim().length < 3 || !cancelledByName.trim()}
              variant="destructive"
            >
              {cancelling ? "Cancelling..." : "Confirm Cancellation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Generate Duplicate Bill Dialog */}
      <Dialog open={duplicateBillDialogOpen} onOpenChange={setDuplicateBillDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Generate Duplicate Bill</DialogTitle>
            <DialogDescription>
              {duplicateBillOrder && `Create a duplicate bill for Order #${duplicateBillOrder.id}?`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Reason for Duplicate Bill *</label>
              <textarea
                className="w-full min-h-[100px] p-2 border rounded-md resize-none"
                value={duplicateReason}
                onChange={(e) => setDuplicateReason(e.target.value)}
                placeholder="e.g., Customer requested reprint, Lost original bill"
                maxLength={500}
              />
              <p className="text-xs text-muted-foreground">
                {duplicateReason.length}/500 characters (minimum 3 required)
              </p>
            </div>
            {duplicateBillOrder && (
              <div className="p-3 bg-muted rounded-md">
                <p className="text-sm font-medium mb-1">Original Order Details:</p>
                <p className="text-sm text-muted-foreground">
                  Order #{duplicateBillOrder.id} • {duplicateBillOrder.tableName} • ₹{formatPrice(duplicateBillOrder.total)}
                </p>
                {duplicateBillOrder.billNumber && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Bill #: {duplicateBillOrder.billNumber}
                  </p>
                )}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setDuplicateBillDialogOpen(false);
              setDuplicateBillOrder(null);
              setDuplicateReason("");
            }}>
              Cancel
            </Button>
            <Button
              onClick={confirmGenerateDuplicateBill}
              disabled={generatingDuplicate || !duplicateReason.trim() || duplicateReason.trim().length < 3}
              className="bg-orange-600 hover:bg-orange-700"
            >
              {generatingDuplicate ? "Generating..." : "Generate Duplicate Bill"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Receipt/Bill View Dialog */}
      <Dialog open={receiptViewOpen} onOpenChange={setReceiptViewOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Bill/Receipt - Order #{receiptOrder?.id}</DialogTitle>
            <DialogDescription>
              {receiptOrder && (
                <>
                  {receiptOrder.billNumber && `Bill #: ${receiptOrder.billNumber} • `}
                  {receiptOrder.tableName} • {formatPrice(receiptOrder.total)}
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          {receiptOrder && (
            <div className="mt-4">
              <ReceiptGenerator
                order={receiptOrder}
                onPrint={() => {
                  // Print is handled by ReceiptGenerator component
                }}
                onNewTransaction={() => {
                  setReceiptViewOpen(false);
                  setReceiptOrder(null);
                }}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </WaiterLayout>
  );
}

export default OrdersPage;
