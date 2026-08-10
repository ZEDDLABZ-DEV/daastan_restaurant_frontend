import { useState, useEffect, useRef } from "react";
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  CardFooter 
} from "../ui/card";
import { Button } from "../ui/button";
import { PaymentDetails, WaiterOrder } from "../../lib/api/orders";
import { useSocket } from "../../lib/SocketContext";
import { 
  CreditCard, 
  DollarSign, 
  Receipt, 
  Clipboard,
  CheckCircle2,
  Percent,
  BedDouble,
  Table as TableIcon
} from "lucide-react";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { ordersApi } from "../../lib/api/orders";
import { roomsApi } from "../../lib/api/rooms";
import { toast } from "sonner";
import { Percent as PercentIcon, X, Gift, Package, User, XCircle } from "lucide-react";
import { getUserFromToken } from "../../lib/AuthHelpers";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";

interface OrderDetailsProps {
  order: WaiterOrder;
  onCompleteOrder: (orderId: number, paymentDetails: PaymentDetails) => Promise<void>;
}

export function OrderDetails({ order, onCompleteOrder }: OrderDetailsProps) {
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'complimentary'>('cash');
  const [processing, setProcessing] = useState(false);
  const [activeKeyCommand, setActiveKeyCommand] = useState<string | null>(null);
  const [discountDialogOpen, setDiscountDialogOpen] = useState(false);
  const [complimentaryDialogOpen, setComplimentaryDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancellationReason, setCancellationReason] = useState("");
  const [cancelledByName, setCancelledByName] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [discountPercentage, setDiscountPercentage] = useState(0);
  const [discountReason, setDiscountReason] = useState("");
  const [updatingDiscount, setUpdatingDiscount] = useState(false);
  const [complimentaryName, setComplimentaryName] = useState("");
  const [complimentaryPhone, setComplimentaryPhone] = useState("");
  const [currentOrder, setCurrentOrder] = useState(order);
  const completeButtonRef = useRef<HTMLButtonElement>(null);
  const { socket } = useSocket();
  // Complimentary order fields (for whole order payment method)
  const [orderComplimentaryName, setOrderComplimentaryName] = useState("");
  const [orderComplimentaryPhone, setOrderComplimentaryPhone] = useState("");
  const [activeBooking, setActiveBooking] = useState<any>(null);
  
  // Fetch active room booking if it's a room order
  useEffect(() => {
    if (currentOrder.roomId) {
      roomsApi.getRoomBookings("ACTIVE")
        .then((bookings: any[]) => {
          const roomBooking = bookings.find(b => b.roomId === currentOrder.roomId);
          if (roomBooking) {
            setActiveBooking(roomBooking);
          } else {
            setActiveBooking(null);
          }
        })
        .catch(err => {
          console.error("Error fetching active room bookings:", err);
        });
    } else {
      setActiveBooking(null);
    }
  }, [currentOrder.roomId]);

  // Update current order when order prop changes
  useEffect(() => {
    setCurrentOrder(order);
  }, [order]);
  
  // Reset complimentary fields when payment method changes
  useEffect(() => {
    if (paymentMethod !== 'complimentary') {
      setOrderComplimentaryName("");
      setOrderComplimentaryPhone("");
    }
  }, [paymentMethod]);
  
  
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle keyboard shortcuts if not editing an input
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      
      // Payment method shortcuts
      if (e.key === 'c' || e.key === 'C') {
        setPaymentMethod('cash');
        setActiveKeyCommand('cash');
        setTimeout(() => setActiveKeyCommand(null), 200);
      } else if (e.key === 'd' || e.key === 'D') {
        setPaymentMethod('card');
        setActiveKeyCommand('card');
        setTimeout(() => setActiveKeyCommand(null), 200);
      } else if (e.key === 'o' || e.key === 'O') {
        setPaymentMethod('complimentary');
        setActiveKeyCommand('complimentary');
        setTimeout(() => setActiveKeyCommand(null), 200);
      }
      
      // Complete payment with Alt+P
      if (e.altKey && (e.key === 'p' || e.key === 'P')) {
        e.preventDefault();
        setActiveKeyCommand('complete');
        setTimeout(() => setActiveKeyCommand(null), 200);
        handleCompletePayment();
        
        // Focus the complete button for visual feedback
        if (completeButtonRef.current) {
          completeButtonRef.current.focus();
        }
      }
    };
    
    console.log("order", order);
    console.log("status", order.status);
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);

  }, [order, paymentMethod]);

  const calculateSubtotal = () => {
    return currentOrder.orderItems.reduce(
      (sum, item) => {
        // If item is complimentary, it contributes 0 to subtotal
        if (item.isComplimentary) {
          return sum;
        }
        const itemTotal = Number(item.price) * item.quantity;
        const discount = Number(item.discountAmount) || 0;
        return sum + itemTotal - discount;
      },
      0
    );
  };
  
  const getItemTotal = (item: any) => {
    const itemTotal = Number(item.price) * item.quantity;
    const discount = Number(item.discountAmount) || 0;
    return itemTotal - discount;
  };
  
  const openDiscountDialog = (item: any) => {
    setSelectedItem(item);
    setDiscountPercentage(Number(item.discountPercentage) || 0);
    setDiscountReason(item.discountReason || "");
    setDiscountDialogOpen(true);
  };
  
  const openComplimentaryDialog = (item: any) => {
    setSelectedItem(item);
    setComplimentaryName(item.complimentaryCustomerName || "");
    setComplimentaryPhone(item.complimentaryCustomerPhone || "");
    setComplimentaryDialogOpen(true);
  };
  
  const handleMarkComplimentary = async () => {
    if (!selectedItem) return;
    
    if (!complimentaryName.trim()) {
      alert('Please enter customer name for complimentary item');
      return;
    }
    if (!complimentaryPhone.trim()) {
      alert('Please enter customer phone number for complimentary item');
      return;
    }
    
    try {
      setUpdatingDiscount(true);
      const response = await ordersApi.updateItemDiscount(selectedItem.id, {
        isComplimentary: true,
        complimentaryCustomerName: complimentaryName.trim(),
        complimentaryCustomerPhone: complimentaryPhone.trim()
      });
      
      // Refresh order data
      const updatedOrder = await ordersApi.getById(currentOrder.id);
      setCurrentOrder(updatedOrder);
      
      toast.success("Item marked as complimentary successfully");
      setComplimentaryDialogOpen(false);
      setComplimentaryName("");
      setComplimentaryPhone("");
    } catch (error: any) {
      console.error('Error marking item as complimentary:', error);
      toast.error(error.response?.data?.error || "Failed to mark item as complimentary");
    } finally {
      setUpdatingDiscount(false);
    }
  };
  
  const handleRemoveComplimentary = async (item: any) => {
    try {
      setUpdatingDiscount(true);
      await ordersApi.updateItemDiscount(item.id, {
        isComplimentary: false
      });
      
      // Refresh order data
      const updatedOrder = await ordersApi.getById(currentOrder.id);
      setCurrentOrder(updatedOrder);
      
      toast.success("Complimentary status removed successfully");
    } catch (error: any) {
      console.error('Error removing complimentary status:', error);
      toast.error(error.response?.data?.error || "Failed to remove complimentary status");
    } finally {
      setUpdatingDiscount(false);
    }
  };
  
  const handleApplyDiscount = async () => {
    if (!selectedItem) return;
    
    try {
      setUpdatingDiscount(true);
      const response = await ordersApi.updateItemDiscount(selectedItem.id, {
        discountPercentage: discountPercentage,
        discountReason: discountReason || undefined
      });
      
      // Refresh order data
      const updatedOrder = await ordersApi.getById(currentOrder.id);
      setCurrentOrder(updatedOrder);
      
      toast.success("Discount applied successfully");
      setDiscountDialogOpen(false);
    } catch (error: any) {
      console.error('Error applying discount:', error);
      toast.error(error.response?.data?.error || "Failed to apply discount");
    } finally {
      setUpdatingDiscount(false);
    }
  };
  
  const handleRemoveDiscount = async (item: any) => {
    try {
      setUpdatingDiscount(true);
      await ordersApi.updateItemDiscount(item.id, {
        discountPercentage: 0,
        discountAmount: 0,
        discountReason: undefined
      });
      
      // Refresh order data
      const updatedOrder = await ordersApi.getById(currentOrder.id);
      setCurrentOrder(updatedOrder);
      
      toast.success("Discount removed successfully");
    } catch (error: any) {
      console.error('Error removing discount:', error);
      toast.error(error.response?.data?.error || "Failed to remove discount");
    } finally {
      setUpdatingDiscount(false);
    }
  };

  const calculateCgstAmount = () => {
    return currentOrder.orderItems.reduce(
      (sum, orderItem) => {
        if (orderItem.isComplimentary) {
          return sum;
        }
        const isGstApplicable = orderItem.item?.isGstApplicable || false;
        if (isGstApplicable) {
          const cgstRate = Number(orderItem.item?.cgst) || 9; // Default to 9%
          const itemTotal = Number(orderItem.price) * orderItem.quantity;
          const discount = Number(orderItem.discountAmount) || 0;
          const itemSubtotal = itemTotal - discount;
          const itemCgst = (itemSubtotal * cgstRate) / 100;
          return sum + itemCgst;
        }
        return sum;
      },
      0
    );
  };

  const calculateSgstAmount = () => {
    return currentOrder.orderItems.reduce(
      (sum, orderItem) => {
        if (orderItem.isComplimentary) {
          return sum;
        }
        const isGstApplicable = orderItem.item?.isGstApplicable || false;
        if (isGstApplicable) {
          const sgstRate = Number(orderItem.item?.sgst) || 9; // Default to 9%
          const itemTotal = Number(orderItem.price) * orderItem.quantity;
          const discount = Number(orderItem.discountAmount) || 0;
          const itemSubtotal = itemTotal - discount;
          const itemSgst = (itemSubtotal * sgstRate) / 100;
          return sum + itemSgst;
        }
        return sum;
      },
      0
    );
  };

  const calculateTaxAmount = () => {
    return calculateCgstAmount() + calculateSgstAmount();
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const taxAmount = calculateTaxAmount();
    return subtotal + taxAmount;
  };

  const handleCompletePayment = async () => {
    if (processing) return;
    
    // Validate complimentary order fields
    if (paymentMethod === 'complimentary') {
      if (!orderComplimentaryName.trim()) {
        alert('Please enter customer name for complimentary order');
        return;
      }
      if (!orderComplimentaryPhone.trim()) {
        alert('Please enter customer phone number for complimentary order');
        return;
      }
    }
    
    try {
      setProcessing(true);
      
      const paymentDetails: any = {
        paymentMethod,
        amountPaid: paymentMethod === 'complimentary' ? 0 : calculateTotal(),
        taxAmount: calculateTaxAmount(),
        cgstAmount: calculateCgstAmount(),
        sgstAmount: calculateSgstAmount(),
        subtotal: calculateSubtotal(),
        notes: paymentMethod === 'complimentary' 
          ? `Complimentary order for ${orderComplimentaryName} (${orderComplimentaryPhone})`
          : `Payment processed by POS admin for table ${currentOrder.table?.tableNumber || 'Unknown'}`
      };
      
      // Add complimentary customer info
      if (paymentMethod === 'complimentary') {
        paymentDetails.complimentaryCustomerName = orderComplimentaryName.trim();
        paymentDetails.complimentaryCustomerPhone = orderComplimentaryPhone.trim();
      }
      
      // Notify that payment is being processed
      socket.emit("order:payment-processing", {
        orderId: currentOrder.id,
        tableId: currentOrder.tableId,
        tableNumber: currentOrder.table?.tableNumber,
        roomId: currentOrder.room?.id,
        roomNumber: currentOrder.room?.roomNumber
      });
      
      await onCompleteOrder(currentOrder.id, paymentDetails);
      
    } catch (error: any) {
      if (error?.response?.data?.error) {
        console.error('Error completing payment:', error.response.data.error);
        alert('Error: ' + error.response.data.error);
      } else {
        console.error('Error completing payment:', error);
        alert('Error completing payment. Please try again.');
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleOpenCancelDialog = () => {
    const userPayload = getUserFromToken();
    const defaultName = userPayload?.name || (userPayload?.email ? userPayload.email.split('@')[0] : 'Staff');
    setCancelledByName(defaultName);
    setCancellationReason("");
    setCancelDialogOpen(true);
  };

  const confirmCancelOrder = async () => {
    if (!cancellationReason.trim() || cancellationReason.trim().length < 3) {
      toast.error("Please provide a cancellation reason (minimum 3 characters)");
      return;
    }

    try {
      setCancelling(true);
      const res = await ordersApi.cancelOrder(
        currentOrder.id,
        cancellationReason.trim(),
        cancelledByName.trim() || undefined
      );

      const updated = res.order || {
        ...currentOrder,
        status: "CANCELLED" as const,
        cancellationReason: cancelledByName.trim()
          ? `[Cancelled by ${cancelledByName.trim()}] ${cancellationReason.trim()}`
          : cancellationReason.trim(),
      };

      setCurrentOrder(updated);
      toast.success(`Order #${currentOrder.id} cancelled successfully`);
      setCancelDialogOpen(false);
      setCancellationReason("");
      setCancelledByName("");
    } catch (error: any) {
      console.error(`Error cancelling order ${currentOrder.id}:`, error);
      toast.error(error.response?.data?.error || "Failed to cancel order");
    } finally {
      setCancelling(false);
    }
  };

  return (
    <Card className="h-full">
      <CardHeader className="border-b">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <CardTitle>Order #{currentOrder.id} Details</CardTitle>
            {currentOrder.status === "CANCELLED" && (
              <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded font-bold">
                CANCELLED
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div className="text-sm text-muted-foreground">
              {currentOrder.room ? (
                <span className="inline-flex items-center px-2 py-0.5 bg-pink-100 text-pink-700 rounded text-xs font-semibold"><BedDouble className="h-4 w-4 mr-1" />Room {currentOrder.room.roomNumber || currentOrder.room.id}{currentOrder.room.type ? ` - ${currentOrder.room.type.name}` : ''}</span>
              ) : (
                <span className="inline-flex items-center px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs font-semibold"><TableIcon className="h-4 w-4 mr-1" />Table {currentOrder.table?.tableNumber || currentOrder.tableId}</span>
              )}
            </div>
            {currentOrder.status !== "COMPLETED" && currentOrder.status !== "CANCELLED" && (
              <Button
                variant="destructive"
                size="sm"
                className="h-8 text-xs font-medium"
                onClick={handleOpenCancelDialog}
              >
                <X className="h-3.5 w-3.5 mr-1" />
                Cancel Order
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-6 overflow-auto h-[calc(100vh-300px)]">
        <div className="space-y-6">
          <div>
            <h3 className="font-semibold mb-2 flex items-center">
              <Clipboard className="h-4 w-4 mr-2" />
              Order Items
            </h3>
            <div className="rounded-md border">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="text-left p-2 pl-3">Item</th>
                    <th className="text-center p-2">Qty</th>
                    <th className="text-right p-2">Price</th>
                    <th className="text-right p-2 pr-3">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {currentOrder.orderItems.map((item) => {
                    const itemTotal = getItemTotal(item);
                    const hasDiscount = Number(item.discountAmount) > 0;
                    const isComplimentary = item.isComplimentary || false;
                    return (
                      <tr key={item.id} className="border-b last:border-b-0">
                        <td className="p-2 pl-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="font-medium flex items-center gap-2">
                                {item.item?.name}
                                {isComplimentary && (
                                  <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded font-semibold">
                                    COMPLIMENTARY
                                  </span>
                                )}
                              </div>
                              {item.item?.description && (
                                <div className="text-xs text-muted-foreground mt-0.5">{item.item.description}</div>
                              )}
                              {isComplimentary && item.complimentaryCustomerName && (
                                <div className="text-xs text-green-600 mt-1">
                                  Customer: {item.complimentaryCustomerName} ({item.complimentaryCustomerPhone})
                                </div>
                              )}
                              {hasDiscount && !isComplimentary && (
                                <div className="text-xs text-green-600 mt-1">
                                  Discount: {Number(item.discountPercentage)?.toFixed(1)}% (₹{Number(item.discountAmount).toFixed(2)})
                                </div>
                              )}
                              {/* Show linked inventory items */}
                              {item.item?.itemInventories && item.item.itemInventories.length > 0 && !isComplimentary && (
                                <div className="text-xs text-blue-600 mt-1 space-y-0.5 border-l-2 border-blue-300 pl-2 bg-blue-50/50 rounded py-1">
                                  <div className="font-medium flex items-center gap-1">
                                    <Package className="h-3 w-3" />
                                    Inventory Required:
                                  </div>
                                  {item.item.itemInventories.map((itemInv) => {
                                    const invQuantity = typeof itemInv.quantity === 'string' 
                                      ? parseFloat(itemInv.quantity) 
                                      : Number(itemInv.quantity);
                                    const totalNeeded = invQuantity * item.quantity;
                                    const portionMultiplier = (item as any).isHalfPortion ? 0.5 : 1.0;
                                    const finalQuantity = totalNeeded * portionMultiplier;
                                    const isLowStock = itemInv.inventory.quantityInStock < finalQuantity;
                                    
                                    return (
                                      <div key={itemInv.id} className="ml-4 text-xs">
                                        • <span className="font-medium">{itemInv.inventory.name}</span>: {finalQuantity.toFixed(2)} {itemInv.inventory.unit}
                                        <span className={`ml-1 ${isLowStock ? 'text-red-600 font-semibold' : 'text-muted-foreground'}`}>
                                          (Stock: {itemInv.inventory.quantityInStock})
                                        </span>
                                        {isLowStock && (
                                          <span className="ml-1 text-red-600 font-semibold">⚠ Low Stock</span>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                            {currentOrder.status !== "COMPLETED" && (
                              <div className="flex gap-1 ml-2">
                                {isComplimentary ? (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleRemoveComplimentary(item)}
                                    disabled={updatingDiscount}
                                    className="h-6 w-6 p-0"
                                    title="Remove complimentary status"
                                  >
                                    <X className="h-3 w-3" />
                                  </Button>
                                ) : (
                                  <>
                                    {item.item?.canHaveDiscount !== false && (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => openDiscountDialog(item)}
                                        className="h-6 w-6 p-0"
                                        title="Apply discount"
                                      >
                                        <PercentIcon className="h-3 w-3" />
                                      </Button>
                                    )}
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => openComplimentaryDialog(item)}
                                      className="h-6 w-6 p-0"
                                      title="Mark as complimentary"
                                    >
                                      <Gift className="h-3 w-3" />
                                    </Button>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="text-center p-2">{item.quantity}</td>
                        <td className="text-right p-2">
                          <div>
                            <div>₹{Number(item.price).toFixed(2)}</div>
                            {hasDiscount && (
                              <div className="text-xs text-muted-foreground line-through">
                                ₹{(Number(item.price) * item.quantity).toFixed(2)}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="text-right p-2 pr-3">
                          <div className={hasDiscount || isComplimentary ? "text-green-600 font-medium" : ""}>
                            {isComplimentary ? (
                              <span className="text-green-600">₹0.00</span>
                            ) : (
                              `₹${itemTotal.toFixed(2)}`
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          
          <div className="border-t pt-4 space-y-3">
            <div className="flex justify-between items-center py-1">
              <div className="text-sm">Subtotal</div>
              <div className="text-sm">₹{calculateSubtotal().toFixed(2)}</div>
            </div>
            {calculateCgstAmount() > 0 && (
              <div className="flex justify-between items-center py-1">
                <div className="text-sm flex items-center gap-2">
                  <Percent className="h-4 w-4" />
                  CGST
                </div>
                <div className="text-sm">₹{calculateCgstAmount().toFixed(2)}</div>
              </div>
            )}
            {calculateSgstAmount() > 0 && (
              <div className="flex justify-between items-center py-1">
                <div className="text-sm flex items-center gap-2">
                  <Percent className="h-4 w-4" />
                  SGST
                </div>
                <div className="text-sm">₹{calculateSgstAmount().toFixed(2)}</div>
              </div>
            )}
            {calculateTaxAmount() > 0 && (
              <div className="flex justify-between items-center py-1 text-muted-foreground">
                <div className="text-xs">Total GST</div>
                <div className="text-xs">₹{calculateTaxAmount().toFixed(2)}</div>
              </div>
            )}
            <div className="flex justify-between items-center py-1 font-bold border-t pt-2">
              <div>Total</div>
              <div>₹{calculateTotal().toFixed(2)}</div>
            </div>
          </div>
          
          <div className="pt-4">
            <h3 className="font-semibold mb-3 flex items-center">
              <CreditCard className="h-4 w-4 mr-2" />
              Payment Method
            </h3>
            {order.status !== "COMPLETED" && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <Button 
                    variant={paymentMethod === "cash" ? "default" : "outline"}
                    onClick={() => setPaymentMethod("cash")}
                    className={`flex-1 ${activeKeyCommand === 'cash' ? 'ring-2 ring-primary animate-pulse' : ''}`}
                  >
                    <DollarSign className="mr-2 h-4 w-4" />
                    Cash (C)
                  </Button>
                  <Button 
                    variant={paymentMethod === "card" ? "default" : "outline"}
                    onClick={() => setPaymentMethod("card")}
                    className={`flex-1 ${activeKeyCommand === 'card' ? 'ring-2 ring-primary animate-pulse' : ''}`}
                  >
                    <CreditCard className="mr-2 h-4 w-4" />
                    Card (D)
                  </Button>
                  <Button 
                    variant={paymentMethod === "complimentary" ? "default" : "outline"}
                    onClick={() => setPaymentMethod("complimentary")}
                    className={`flex-1 ${activeKeyCommand === 'complimentary' ? 'ring-2 ring-primary animate-pulse' : ''}`}
                  >
                    <Receipt className="mr-2 h-4 w-4" />
                    Complimentary (O)
                  </Button>
                </div>
                
                {paymentMethod === "complimentary" && (
                  <div className="space-y-3 p-4 border rounded-md bg-muted/30">
                    {activeBooking && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full text-xs flex items-center justify-center gap-1.5 border-dashed border-teal-500 hover:border-teal-600 hover:bg-teal-50/50"
                        onClick={() => {
                          setOrderComplimentaryName(activeBooking.customerName);
                          setOrderComplimentaryPhone(activeBooking.customerPhone);
                          toast.success("Guest details loaded successfully");
                        }}
                      >
                        <User className="h-3.5 w-3.5" />
                        Use Room Guest: {activeBooking.customerName}
                      </Button>
                    )}
                    <div className="space-y-2">
                      <Label htmlFor="complimentary-name" className="text-sm font-medium">
                        Customer Name <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="complimentary-name"
                        type="text"
                        value={orderComplimentaryName}
                        onChange={(e) => setOrderComplimentaryName(e.target.value)}
                        placeholder="Enter customer name"
                        required
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="complimentary-phone" className="text-sm font-medium">
                        Phone Number <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="complimentary-phone"
                        type="tel"
                        value={orderComplimentaryPhone}
                        onChange={(e) => setOrderComplimentaryPhone(e.target.value)}
                        placeholder="Enter phone number"
                        required
                        className="w-full"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-2">
              Press <kbd className="px-1.5 py-0.5 text-xs rounded-md bg-muted border">C</kbd> for Cash, <kbd className="px-1.5 py-0.5 text-xs rounded-md bg-muted border">D</kbd> for Card, or <kbd className="px-1.5 py-0.5 text-xs rounded-md bg-muted border">O</kbd> for Complimentary
            </p>
          </div>
        </div>
      </CardContent>
      <CardFooter className="border-t bg-muted/50">
        <Button 
          className={`w-full ${activeKeyCommand === 'complete' ? 'ring-2 ring-primary animate-pulse' : ''}`}
          size="lg"
          onClick={handleCompletePayment}
          disabled={processing || !(currentOrder.status === 'DELIVERED' || currentOrder.status === 'READY' || currentOrder.status === 'PENDING' || currentOrder.status === 'PREPARING')}
          ref={completeButtonRef}
        >
          {processing ? (
            <>
              <CheckCircle2 className="mr-2 h-4 w-4 animate-pulse" />
              Processing...
            </>
          ) : (
            <>
              <Receipt className="mr-2 h-4 w-4" />
              Complete Payment & Generate Receipt (Alt+P)
            </>
          )}
        </Button>
      </CardFooter>
      
      {/* Discount Dialog */}
      <Dialog open={discountDialogOpen} onOpenChange={setDiscountDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apply Discount</DialogTitle>
            <DialogDescription>
              Apply discount to {selectedItem?.item?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="discount-percentage">Discount Percentage (%)</Label>
              <Input
                id="discount-percentage"
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={discountPercentage}
                onChange={(e) => setDiscountPercentage(Number(e.target.value))}
                placeholder="Enter discount percentage"
              />
              {selectedItem && (
                <p className="text-xs text-muted-foreground">
                  Original price: ₹{(Number(selectedItem.price) * selectedItem.quantity).toFixed(2)} | 
                  Discount amount: ₹{((Number(selectedItem.price) * selectedItem.quantity * discountPercentage) / 100).toFixed(2)}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="discount-reason">Reason (Optional)</Label>
              <Input
                id="discount-reason"
                value={discountReason}
                onChange={(e) => setDiscountReason(e.target.value)}
                placeholder="Enter reason for discount"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDiscountDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleApplyDiscount}
              disabled={updatingDiscount || discountPercentage <= 0 || discountPercentage > 100}
            >
              {updatingDiscount ? "Applying..." : "Apply Discount"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Complimentary Item Dialog */}
      <Dialog open={complimentaryDialogOpen} onOpenChange={setComplimentaryDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark Item as Complimentary</DialogTitle>
            <DialogDescription>
              Mark {selectedItem?.item?.name} as complimentary. Customer name and phone number are required.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {activeBooking && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full text-xs flex items-center justify-center gap-1.5 border-dashed border-teal-500 hover:border-teal-600 hover:bg-teal-50/50"
                onClick={() => {
                  setComplimentaryName(activeBooking.customerName);
                  setComplimentaryPhone(activeBooking.customerPhone);
                  toast.success("Guest details loaded successfully");
                }}
              >
                <User className="h-3.5 w-3.5" />
                Use Room Guest: {activeBooking.customerName}
              </Button>
            )}
            <div className="space-y-2">
              <Label htmlFor="complimentary-item-name" className="text-sm font-medium">
                Customer Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="complimentary-item-name"
                type="text"
                value={complimentaryName}
                onChange={(e) => setComplimentaryName(e.target.value)}
                placeholder="Enter customer name"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="complimentary-item-phone" className="text-sm font-medium">
                Phone Number <span className="text-red-500">*</span>
              </Label>
              <Input
                id="complimentary-item-phone"
                type="tel"
                value={complimentaryPhone}
                onChange={(e) => setComplimentaryPhone(e.target.value)}
                placeholder="Enter phone number"
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setComplimentaryDialogOpen(false);
              setComplimentaryName("");
              setComplimentaryPhone("");
            }}>
              Cancel
            </Button>
            <Button 
              onClick={handleMarkComplimentary}
              disabled={updatingDiscount || !complimentaryName.trim() || !complimentaryPhone.trim()}
            >
              {updatingDiscount ? "Processing..." : "Mark as Complimentary"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Order Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Order #{currentOrder.id}</DialogTitle>
            <DialogDescription>
              Record who cancelled this order and the reason.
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
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setCancelDialogOpen(false);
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
    </Card>
  );
} 