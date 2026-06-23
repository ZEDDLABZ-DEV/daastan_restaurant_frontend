import { useState, useEffect, useCallback } from "react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { DeliveredOrdersList } from "../../components/pos/DeliveredOrdersList";
import { OrderDetails } from "../../components/pos/OrderDetails";
import { ReceiptGenerator } from "../../components/pos/ReceiptGenerator";
import { Button } from "../../components/ui/button";
import { HelpCircle, Loader2, BedDouble, Table as TableIcon, Receipt } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "../../components/ui/dialog";
import { ordersApi, PaymentDetails, WaiterOrder } from "../../lib/api/orders";
import { useSocket } from "../../lib/SocketContext";
import { toast } from "sonner";
import { useAuth, Role } from "../../lib/AuthContext";
import { useNavigate } from "react-router-dom";
import { tablesApi } from '../../lib/api/tables';
import { roomsApi } from '../../lib/api/rooms';
import CartComponent from '../../components/cart/CartComponent';
import OrderMenuModal from '../../components/pos/OrderMenuModal';

export default function PosPage() {
  const { userRole } = useAuth();
  const navigate = useNavigate();
  const { socket, isConnected } = useSocket();
  
  const [deliveredOrders, setDeliveredOrders] = useState<WaiterOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<WaiterOrder | null>(null);
  const [completedOrder, setCompletedOrder] = useState<WaiterOrder | null>(null);
  const [receiptMode, setReceiptMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [printRequested, setPrintRequested] = useState(false);
  const [newOrderDialogOpen, setNewOrderDialogOpen] = useState(false);
  const [tables, setTables] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [orderType, setOrderType] = useState<'table' | 'room'>('table');
  const [selectedTable, setSelectedTable] = useState<string>('');
  const [selectedRoom, setSelectedRoom] = useState<string>('');
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [activeTableId, _setActiveTableId] = useState<number | null>(null);
  const [activeRoomId, _setActiveRoomId] = useState<number | null>(null);
  const [orderTypeFilter, setOrderTypeFilter] = useState<'all' | 'room' | 'table'>('all');
  const [orderMenuModalOpen, setOrderMenuModalOpen] = useState(false);
  const [orderMenuModalProps, setOrderMenuModalProps] = useState<{tableId?: number, roomId?: number, menuId?: string}>({});
  
  // Only admin and POS roles should access this page
  useEffect(() => {
    if (
      userRole !== Role.ADMIN &&
      userRole !== Role.POS_ADMIN &&
      userRole !== Role.POS_CASHIER &&
      userRole !== Role.POS_SUPERVISOR &&
      userRole !== Role.POS_MANAGER
    ) {
      toast.error("You don't have permission to access the POS system");
      navigate('/');
    }
  }, [userRole, navigate]);
  
  // Memoized fetchDeliveredOrders function
  const fetchDeliveredOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const orders = await ordersApi.getDeliveredOrders();
      setDeliveredOrders(orders);
    } catch (err) {
      console.error("Error fetching delivered orders:", err);
      setError("Failed to load orders. Please try again.");
      toast.error("Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, []);
  
  // Handle order updates from socket
  const handleOrderUpdate = useCallback((updatedOrder: WaiterOrder) => {
    try {
      if (updatedOrder.status === "DELIVERED") {
        // Check if the order is already in our list
        setDeliveredOrders(prevOrders => {
          if (!prevOrders.some(order => order.id === updatedOrder.id)) {
            toast.info(`New order #${updatedOrder.id} ready for payment!`);
            return [updatedOrder, ...prevOrders];
          }
          return prevOrders;
        });
      } else if (updatedOrder.status === "COMPLETED") {
        // Remove from delivered orders if it exists
        setDeliveredOrders(prevOrders => {
          const orderExists = prevOrders.some(order => order.id === updatedOrder.id);
          
          if (orderExists) {
            // If the currently selected order was completed, clear selection
            if (selectedOrder?.id === updatedOrder.id && !receiptMode) {
              setSelectedOrder(null);
            }
            return prevOrders.filter(order => order.id !== updatedOrder.id);
          }
          return prevOrders;
        });
      }
    } catch (error) {
      console.error("Error handling order update:", error);
    }
  }, [selectedOrder, receiptMode]);
  
  // Listen for socket events for real-time updates
  useEffect(() => {
    // Listen for order status changes
    socket.on("order:status-change", handleOrderUpdate);

    return () => {
      socket.off("order:status-change", handleOrderUpdate);
    };
  }, [socket, handleOrderUpdate]);
  
  // Initial data fetch and refresh interval
  useEffect(() => {
    fetchDeliveredOrders();
    
    // Refresh orders every 2 minutes as a backup to real-time updates
    const interval = setInterval(fetchDeliveredOrders, 120000);
    return () => clearInterval(interval);
  }, [fetchDeliveredOrders]);

  // Fetch tables and rooms for new order dialog
  useEffect(() => {
    if (newOrderDialogOpen) {
      tablesApi.getAll().then(setTables);
      roomsApi.getRooms().then(setRooms);
    }
  }, [newOrderDialogOpen]);
  
  // Log connection status changes
  useEffect(() => {
    if (isConnected) {
      console.log("PosPage: Socket is connected");
    } else {
      console.log("PosPage: Socket is disconnected");
      toast.error("Real-time connection lost. Some updates may be delayed.", {
        id: "pos-socket-disconnection",
        duration: 3000
      });
    }
  }, [isConnected]);

  const handleCompleteOrder = async (orderId: number, paymentDetails: PaymentDetails) => {
    try {
      const response = await ordersApi.completeOrder(orderId, paymentDetails);
      setCompletedOrder(response.order);
      setReceiptMode(true);
      setPrintRequested(true);
      
      // Remove the completed order from the list
      setDeliveredOrders(prevOrders => prevOrders.filter(o => o.id !== orderId));
      
      // Emit status change over socket to notify other clients
      socket.emit("order:status-change", {
        ...response.order,
        status: "COMPLETED"
      });
      
      toast.success(`Order #${orderId} completed successfully`);
      return Promise.resolve();
    } catch (error) {
      console.error("Error completing order:", error);
      toast.error("Failed to complete order. Please try again.");
      return Promise.reject(error);
    }
  };
  
  // Print after receipt is rendered and printRequested is true
  useEffect(() => {
    if (receiptMode && printRequested) {
      // Wait for DOM update
      setTimeout(() => {
        window.print();
        setPrintRequested(false); // Reset
      }, 100);
    }
  }, [receiptMode, printRequested]);
  
  // The printing is now handled directly in the ReceiptGenerator component
  const handlePrintReceipt = () => {
    // This function is kept for backwards compatibility
    // but actual printing is handled by the ReceiptGenerator
  };
  
  const handleNewTransaction = () => {
    setReceiptMode(false);
    setSelectedOrder(null);
    setCompletedOrder(null);
  };

  const handleCreateOrder = async () => {
    setCreatingOrder(true);
    try {
      let order;
      if (orderType === 'table') {
        order = await ordersApi.create({ tableId: selectedTable });
      } else {
        order = await ordersApi.create({ roomId: selectedRoom });
      }
      toast.success('Order created!');
      setNewOrderDialogOpen(false);
      // Optionally, select the new order or refresh order list
      fetchDeliveredOrders();
    } catch {
      toast.error('Failed to create order');
    } finally {
      setCreatingOrder(false);
    }
  };

  const handleNewOrder = () => {
    if (orderType === 'table' && selectedTable) {
      const table = tables.find(t => t.id === Number(selectedTable));
      setOrderMenuModalProps({ tableId: Number(selectedTable), menuId: table?.menuId?.toString() });
      setOrderMenuModalOpen(true);
      setNewOrderDialogOpen(false);
    } else if (orderType === 'room' && selectedRoom) {
      // For rooms, you may want to fetch a menuId based on room type or assign a default
      setOrderMenuModalProps({ roomId: Number(selectedRoom) });
      setOrderMenuModalOpen(true);
      setNewOrderDialogOpen(false);
    }
  };
  
  // Global help shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Show help with F1 or ?
      if (e.key === 'F1' || (e.shiftKey && e.key === '?')) {
        e.preventDefault();
        const helpButton = document.getElementById('pos-help-button');
        if (helpButton) {
          helpButton.click();
        }
      }
      
      // Refresh with F5
      if (e.key === 'F5') {
        e.preventDefault();
        fetchDeliveredOrders();
      }
      
      // Alt+N to start a new transaction
      if (e.altKey && (e.key === 'n' || e.key === 'N')) {
        e.preventDefault();
        handleNewTransaction();
      }
      
      // Escape to reset if in receipt mode
      if (e.key === 'Escape' && receiptMode) {
        handleNewTransaction();
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [fetchDeliveredOrders, receiptMode]);
  
  // Show the most recent order in receipt mode
  const orderToDisplay = receiptMode ? (completedOrder || selectedOrder) : selectedOrder;
  
  const filteredOrders = deliveredOrders.filter(order => {
    if (orderTypeFilter === 'all') return true;
    if (orderTypeFilter === 'room') return !!order.roomId;
    if (orderTypeFilter === 'table') return !!order.tableId;
    return true;
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">POS System</h1>
            <p className="text-muted-foreground">Manage payments and generate receipts</p>
          </div>
          
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={() => navigate("/admin/day-closing")}
            >
              <Receipt className="mr-2 h-4 w-4" />
              Day Closing
            </Button>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" size="icon" id="pos-help-button">
                  <HelpCircle className="h-5 w-5" />
                  <span className="sr-only">Keyboard shortcuts</span>
                </Button>
              </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>POS Keyboard Shortcuts</DialogTitle>
                <DialogDescription>
                  Use these keyboard shortcuts to speed up your workflow
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 items-center gap-4">
                  <div className="text-sm font-medium">Order Selection</div>
                  <div className="text-sm text-muted-foreground">Press <kbd className="px-1.5 py-0.5 text-xs rounded-md bg-muted border">1</kbd> - <kbd className="px-1.5 py-0.5 text-xs rounded-md bg-muted border">9</kbd> to select orders</div>
                </div>
                <div className="grid grid-cols-2 items-center gap-4">
                  <div className="text-sm font-medium">Navigate Orders</div>
                  <div className="text-sm text-muted-foreground">Press <kbd className="px-1.5 py-0.5 text-xs rounded-md bg-muted border">↑</kbd> and <kbd className="px-1.5 py-0.5 text-xs rounded-md bg-muted border">↓</kbd> arrow keys to navigate between orders</div>
                </div>
                <div className="grid grid-cols-2 items-center gap-4">
                  <div className="text-sm font-medium">Payment Methods</div>
                  <div className="text-sm text-muted-foreground">Press <kbd className="px-1.5 py-0.5 text-xs rounded-md bg-muted border">C</kbd> for Cash, <kbd className="px-1.5 py-0.5 text-xs rounded-md bg-muted border">D</kbd> for Card</div>
                </div>
                <div className="grid grid-cols-2 items-center gap-4">
                  <div className="text-sm font-medium">Complete Payment</div>
                  <div className="text-sm text-muted-foreground">Press <kbd className="px-1.5 py-0.5 text-xs rounded-md bg-muted border">Alt</kbd> + <kbd className="px-1.5 py-0.5 text-xs rounded-md bg-muted border">P</kbd></div>
                </div>
                <div className="grid grid-cols-2 items-center gap-4">
                  <div className="text-sm font-medium">Print Receipt</div>
                  <div className="text-sm text-muted-foreground">Press <kbd className="px-1.5 py-0.5 text-xs rounded-md bg-muted border">Alt</kbd> + <kbd className="px-1.5 py-0.5 text-xs rounded-md bg-muted border">P</kbd></div>
                </div>
                <div className="grid grid-cols-2 items-center gap-4">
                  <div className="text-sm font-medium">New Transaction</div>
                  <div className="text-sm text-muted-foreground">Press <kbd className="px-1.5 py-0.5 text-xs rounded-md bg-muted border">Alt</kbd> + <kbd className="px-1.5 py-0.5 text-xs rounded-md bg-muted border">N</kbd> or <kbd className="px-1.5 py-0.5 text-xs rounded-md bg-muted border">Escape</kbd></div>
                </div>
                <div className="grid grid-cols-2 items-center gap-4">
                  <div className="text-sm font-medium">Refresh Orders</div>
                  <div className="text-sm text-muted-foreground">Press <kbd className="px-1.5 py-0.5 text-xs rounded-md bg-muted border">F5</kbd></div>
                </div>
                <div className="grid grid-cols-2 items-center gap-4">
                  <div className="text-sm font-medium">Help</div>
                  <div className="text-sm text-muted-foreground">Press <kbd className="px-1.5 py-0.5 text-xs rounded-md bg-muted border">F1</kbd> or <kbd className="px-1.5 py-0.5 text-xs rounded-md bg-muted border">Shift</kbd> + <kbd className="px-1.5 py-0.5 text-xs rounded-md bg-muted border">?</kbd></div>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          </div>
        </div>
        
        {loading && deliveredOrders.length === 0 ? (
          <div className="flex items-center justify-center h-[calc(100vh-150px)]">
            <div className="text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
              <p className="text-muted-foreground">Loading POS system...</p>
            </div>
          </div>
        ) : error ? (
          <div className="border rounded-lg p-8 flex items-center justify-center h-[calc(100vh-150px)]">
            <div className="text-center">
              <p className="text-muted-foreground mb-4">{error}</p>
              <Button onClick={fetchDeliveredOrders}>Retry</Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Left Panel: Delivered Orders List */}
            <div className="md:col-span-1">
              {/* Filter tabs */}
              <div className="flex gap-2 mb-2">
                <button className={`px-3 py-1 rounded ${orderTypeFilter === 'all' ? 'bg-primary text-white' : 'bg-muted'}`} onClick={() => setOrderTypeFilter('all')}>All</button>
                <button className={`px-3 py-1 rounded ${orderTypeFilter === 'room' ? 'bg-pink-600 text-white' : 'bg-muted'}`} onClick={() => setOrderTypeFilter('room')}><BedDouble className="inline h-4 w-4 mr-1" />Room Orders</button>
                <button className={`px-3 py-1 rounded ${orderTypeFilter === 'table' ? 'bg-blue-600 text-white' : 'bg-muted'}`} onClick={() => setOrderTypeFilter('table')}><TableIcon className="inline h-4 w-4 mr-1" />Table Orders</button>
              </div>
              <DeliveredOrdersList 
                orders={filteredOrders}
                loading={loading}
                onOrderSelect={setSelectedOrder}
                selectedOrderId={selectedOrder?.id || null}
                onOrdersUpdate={setDeliveredOrders}
              />
            </div>
            
            {/* Right Panel: Order Details or Receipt */}
            <div className="md:col-span-2">
              {orderToDisplay && !receiptMode && (
                <OrderDetails 
                  order={orderToDisplay}
                  onCompleteOrder={handleCompleteOrder}
                />
              )}
              
              {orderToDisplay && receiptMode && (
                <ReceiptGenerator 
                  order={orderToDisplay}
                  onPrint={handlePrintReceipt}
                  onNewTransaction={handleNewTransaction}
                />
              )}
              
              {!orderToDisplay && (
                <div className="border rounded-lg p-8 flex items-center justify-center h-full">
                  <div className="text-center">
                    <p className="text-muted-foreground mb-2">Select an order to process payment</p>
                    <p className="text-xs text-muted-foreground">Use number keys 1-9 for quick selection</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Add a button to open the New Order dialog */}
        <Button onClick={() => setNewOrderDialogOpen(true)} className="mb-4">New Order</Button>
        <Dialog open={newOrderDialogOpen} onOpenChange={setNewOrderDialogOpen}>
          <DialogContent>
            <DialogHeader><DialogTitle>New Order</DialogTitle></DialogHeader>
            <div className="flex flex-col gap-4">
              <div className="flex gap-4">
                <Button variant={orderType === 'table' ? 'default' : 'outline'} onClick={() => setOrderType('table')}>Table Order</Button>
                <Button variant={orderType === 'room' ? 'default' : 'outline'} onClick={() => setOrderType('room')}>Room Order</Button>
              </div>
              {orderType === 'table' ? (
                <select className="border rounded p-2" value={selectedTable} onChange={e => setSelectedTable(e.target.value)}>
                  <option value="">Select Table</option>
                  {tables.map((t: any) => (
                    <option key={t.id} value={t.id}>Table {t.tableNumber}</option>
                  ))}
                </select>
              ) : (
                <select className="border rounded p-2" value={selectedRoom} onChange={e => setSelectedRoom(e.target.value)}>
                  <option value="">Select Room</option>
                  {rooms.map((r: any) => (
                    <option key={r.id} value={r.id}>Room {r.roomNumber} - {r.type?.name}</option>
                  ))}
                </select>
              )}
            </div>
            <DialogFooter>
              <Button onClick={() => setNewOrderDialogOpen(false)} variant="outline">Cancel</Button>
              <Button onClick={handleNewOrder} disabled={creatingOrder || (orderType === 'table' ? !selectedTable : !selectedRoom)}>
                {creatingOrder ? 'Creating...' : 'Create Order'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        {cartOpen && (
          <CartComponent
            tableId={activeTableId || undefined}
            roomId={activeRoomId || undefined}
            isOpen={cartOpen}
            onClose={() => setCartOpen(false)}
            onCartUpdate={() => fetchDeliveredOrders()}
          />
        )}
        <OrderMenuModal
          open={orderMenuModalOpen}
          onOpenChange={setOrderMenuModalOpen}
          tableId={orderMenuModalProps.tableId}
          roomId={orderMenuModalProps.roomId}
          menuId={orderMenuModalProps.menuId}
          onOrderPlaced={() => {
            setOrderMenuModalOpen(false);
            fetchDeliveredOrders();
          }}
        />
      </div>
    </DashboardLayout>
  );
} 