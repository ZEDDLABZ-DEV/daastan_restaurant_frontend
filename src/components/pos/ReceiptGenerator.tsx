import { useEffect, useRef, useState } from "react";
import { Card, CardContent } from "../ui/card";
import { Button } from "../ui/button";
import { Printer, RotateCcw, Copy, AlertCircle } from "lucide-react";
import { WaiterOrder, ordersApi } from "../../lib/api/orders";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { toast } from "sonner";
import { Badge } from "../ui/badge";

interface ReceiptGeneratorProps {
  order: WaiterOrder;
  onPrint: () => void;
  onNewTransaction: () => void;
}

export function ReceiptGenerator({
  order,
  onPrint,
  onNewTransaction,
}: ReceiptGeneratorProps) {
  const receiptRef = useRef<HTMLDivElement>(null);
  const [duplicateDialogOpen, setDuplicateDialogOpen] = useState(false);
  const [duplicateReason, setDuplicateReason] = useState("");
  const [generatingDuplicate, setGeneratingDuplicate] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Print with Alt+P
      if (e.altKey && (e.key === "p" || e.key === "P")) {
        printThermalReceipt();
      }

      // New transaction with Alt+N
      if (e.altKey && (e.key === "n" || e.key === "N")) {
        onNewTransaction();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onPrint, onNewTransaction]);

  // Calculate subtotal
  const calculateSubtotal = () => {
    return order.orderItems.reduce(
      (sum, item) => sum + Number(item.price) * item.quantity,
      0
    );
  };

  // Get CGST amount
  const getCgstAmount = () => {
    if (order.paymentDetails?.cgstAmount) {
      return Number(order.paymentDetails.cgstAmount);
    }
    
    return order.orderItems.reduce(
      (sum, orderItem) => {
        if (orderItem.isComplimentary) {
          return sum;
        }
        const isGstApplicable = orderItem.item?.isGstApplicable || false;
        if (isGstApplicable) {
          const cgstRate = Number(orderItem.item?.cgst) || 9;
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

  // Get SGST amount
  const getSgstAmount = () => {
    if (order.paymentDetails?.sgstAmount) {
      return Number(order.paymentDetails.sgstAmount);
    }
    
    return order.orderItems.reduce(
      (sum, orderItem) => {
        if (orderItem.isComplimentary) {
          return sum;
        }
        const isGstApplicable = orderItem.item?.isGstApplicable || false;
        if (isGstApplicable) {
          const sgstRate = Number(orderItem.item?.sgst) || 9;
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

  // Get total tax amount
  const getTaxAmount = () => {
    if (order.paymentDetails?.taxAmount) {
      return Number(order.paymentDetails.taxAmount);
    }
    return getCgstAmount() + getSgstAmount();
  };

  // Specialized function for thermal receipt printing
  const printThermalReceipt = () => {
    if (!receiptRef.current) return;

    // Create a new window for printing
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert("Please allow popups to print receipts");
      return;
    }

    // Prepare receipt content
    const items = order.orderItems
      .map(
        (item: any) => {
          const isComplimentary = item.isComplimentary || false;
          const itemTotal = isComplimentary ? 0 : (Number(item.price) * item.quantity);
          return `
      <tr>
        <td>
          ${item.item?.name}${isComplimentary ? ' <span style="color: #16a34a; font-weight: bold;">(COMPLIMENTARY)</span>' : ''}
          ${isComplimentary && item.complimentaryCustomerName ? `<br><small style="color: #666;">${item.complimentaryCustomerName} (${item.complimentaryCustomerPhone})</small>` : ''}
        </td>
        <td>${item.quantity}</td>
        <td>${isComplimentary ? `<span style="text-decoration: line-through; color: #999;">₹${Number(item.price).toFixed(2)}</span>` : `₹${Number(item.price).toFixed(2)}`}</td>
        <td>${isComplimentary ? `<span style="color: #16a34a; font-weight: bold;">₹0.00</span>` : `₹${itemTotal.toFixed(2)}`}</td>
      </tr>
    `;
        }
      )
      .join("");

    const subtotal = calculateSubtotal();
    const cgstAmount = getCgstAmount();
    const sgstAmount = getSgstAmount();
    const taxAmount = getTaxAmount();

    // Write the print document
    printWindow.document.open();
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Receipt #${order.id}</title>
          <style>
            @page {
              margin: 0;
              size: 80mm auto;
            }
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            html, body {
              font-family: 'Courier New', monospace;
              font-size: 10px;
              width: 80mm;
              background-color: white;
              color: black;
              margin: 0;
              padding: 0;
            }
            .receipt-container {
              padding: 4mm;
              width: 80mm;
            }
            .receipt-header {
              text-align: center;
              margin-bottom: 5mm;
            }
            .receipt-header h1 {
              font-size: 14px;
              margin: 0;
              padding: 0;
              font-weight: bold;
            }
            .receipt-header p {
              font-size: 10px;
              margin: 1mm 0;
            }
            .divider {
              border-top: 1px dashed #000;
              margin: 2mm 0;
              width: 100%;
            }
            table {
              width: 100%;
              border-collapse: collapse;
            }
            th, td {
              text-align: left;
              padding: 1mm 0;
              font-size: 10px;
            }
            th:nth-child(2), td:nth-child(2) {
              text-align: center;
              width: 8mm;
            }
            th:nth-child(3), td:nth-child(3),
            th:nth-child(4), td:nth-child(4) {
              text-align: right;
              width: 14mm;
            }
            .totals {
              text-align: right;
              margin: 2mm 0;
            }
            .total-line {
              display: flex;
              justify-content: space-between;
            }
            .total-line.bold {
              font-weight: bold;
            }
            .thank-you {
              text-align: center;
              margin-top: 5mm;
            }
            @media print {
              html, body {
                width: 80mm;
                height: auto;
                margin: 0;
                padding: 0;
              }
              .receipt-container {
                width: 80mm;
                margin: 0;
                padding: 4mm;
              }
            }
          </style>
        </head>
        <body>
          <div class="receipt-container">
            <div class="receipt-header">
              <h1>Hotel Dastan</h1>
              <p>Faridkot-Kotkapura Road, NH-15, Highway, Faridkot, Punjab 151203</p>
              <p>Mobile- 9876543210</p>
              <p>GSTIN- 03ANPPC7864G1ZV</p>
              <p>Receipt</p>
              ${order.isDuplicate ? `<p style="color: #ea580c; font-weight: bold; margin: 4px 0;">DUPLICATE BILL</p>` : ''}
              ${order.billNumber ? `<p style="font-weight: bold; margin: 2px 0;">Bill #: ${order.billNumber}</p>` : ''}
              <p>${format(new Date(order.updatedAt), "dd/MM/yyyy HH:mm:ss")}</p>
              <p>Order: #${order.id} • ${order.table ? `Table: ${order.table.tableNumber}` : order.room ? `Room: ${order.room.roomNumber}` : "Unknown"}</p>
              ${order.isDuplicate && order.originalOrderId ? `<p style="color: #ea580c; margin-top: 4px;">Original Order: #${order.originalOrderId}</p>` : ''}
            </div>
            
            <div class="divider"></div>
            
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Qty</th>
                  <th>Price</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                ${items}
              </tbody>
            </table>
            
            <div class="divider"></div>
            
            <div class="totals">
              <div class="total-line">
                <span>Subtotal:</span>
                <span>₹${subtotal.toFixed(2)}</span>
              </div>
              ${
                cgstAmount > 0
                  ? `<div class="total-line">
                      <span>CGST:</span>
                      <span>₹${cgstAmount.toFixed(2)}</span>
                    </div>`
                  : ""
              }
              ${
                sgstAmount > 0
                  ? `<div class="total-line">
                      <span>SGST:</span>
                      <span>₹${sgstAmount.toFixed(2)}</span>
                    </div>`
                  : ""
              }
              ${
                taxAmount > 0
                  ? `<div class="total-line" style="font-size: 9px; color: #666;">
                      <span>Total GST:</span>
                      <span>₹${taxAmount.toFixed(2)}</span>
                    </div>`
                  : ""
              }
              <div class="total-line bold">
                <span>Total:</span>
                <span>₹${Number(order.total).toFixed(2)}</span>
              </div>
            </div>
            
            <div class="divider"></div>
            
            ${order.paymentDetails?.paymentMethod ? `
            <div class="totals">
              <div class="total-line">
                <span>Payment Method:</span>
                <span style="font-weight: bold; text-transform: uppercase; ${order.paymentDetails.paymentMethod === 'complimentary' ? 'color: #16a34a;' : ''}">${order.paymentDetails.paymentMethod === 'complimentary' ? 'COMPLIMENTARY' : order.paymentDetails.paymentMethod.toUpperCase()}</span>
              </div>
              ${order.paymentDetails.paymentMethod === 'complimentary' ? `
                ${order.paymentDetails.complimentaryCustomerName ? `
                <div class="total-line">
                  <span>Customer Name:</span>
                  <span>${order.paymentDetails.complimentaryCustomerName}</span>
                </div>
                ` : ''}
                ${order.paymentDetails.complimentaryCustomerPhone ? `
                <div class="total-line">
                  <span>Phone Number:</span>
                  <span>${order.paymentDetails.complimentaryCustomerPhone}</span>
                </div>
                ` : ''}
              ` : `
                <div class="total-line">
                  <span>Amount Paid:</span>
                  <span>₹${Number(order.paymentDetails.amountPaid || 0).toFixed(2)}</span>
                </div>
              `}
            </div>
            <div class="divider"></div>
            ` : ''}
            
            <div class="thank-you">
              <p>Thank you for your visit!</p>
              <p>Please come again.</p>
              <p>* * * * * * * * * * * * * * * * * * *</p>
            </div>
          </div>
          <script>
            document.addEventListener('DOMContentLoaded', function() {
              window.print();
              window.onafterprint = function() {
                window.close();
              };
            });
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const subtotal = calculateSubtotal();
  const cgstAmount = getCgstAmount();
  const sgstAmount = getSgstAmount();
  const taxAmount = getTaxAmount();

  return (
    <div className="space-y-4">
      <Card className="print:shadow-none print:border-none receipt-content">
        <CardContent className="p-8 thermal-receipt" ref={receiptRef}>
          {/* Receipt Header */}
          <div className="text-center mb-4">
            <h2 className="text-xl font-bold">Hotel Dastan</h2>
            <p>DC Complex,4th Floor, Royal City, Chahal Road, Faridkot, Punjab</p>
            <p>Mobile- 9876543210</p>
            <p>GSTIN- 03ANPPC7864G1ZV</p>
            <p className="text-xs text-muted-foreground">Receipt</p>
            {order.isDuplicate && (
              <Badge variant="outline" className="mt-2 mb-2 border-orange-500 text-orange-600">
                <AlertCircle className="h-3 w-3 mr-1" />
                DUPLICATE BILL
              </Badge>
            )}
            {order.billNumber && (
              <p className="text-xs font-semibold mt-1">Bill #: {order.billNumber}</p>
            )}
            <div className="text-xs mt-1">
              <p>{format(new Date(order.updatedAt), "dd/MM/yyyy HH:mm:ss")}</p>
              <p>
                Order: #{order.id} • {order.table ? `Table: ${order.table.tableNumber}` : order.room ? `Room: ${order.room.roomNumber}` : "Unknown"}
              </p>
              {order.isDuplicate && order.originalOrderId && (
                <p className="text-orange-600 mt-1">Original Order: #{order.originalOrderId}</p>
              )}
            </div>
          </div>

          {/* Line separator */}
          <div className="border-t border-dashed my-2"></div>

          {/* Order Items */}
          <div className="my-2">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b">
                  <th className="text-left">Item</th>
                  <th className="text-center w-8">Qty</th>
                  <th className="text-right w-16">Price</th>
                  <th className="text-right w-16">Total</th>
                </tr>
              </thead>
              <tbody>
                {order.orderItems.map((item) => {
                  const isComplimentary = item.isComplimentary || false;
                  const itemTotal = isComplimentary ? 0 : (Number(item.price) * item.quantity);
                  return (
                    <tr key={item.id} className="border-b border-dotted">
                      <td className="py-1 text-left">
                        <div>
                          {item.item?.name}
                          {isComplimentary && (
                            <span className="text-xs text-green-600 font-semibold ml-2">(COMPLIMENTARY)</span>
                          )}
                        </div>
                        {isComplimentary && item.complimentaryCustomerName && (
                          <div className="text-xs text-muted-foreground">
                            {item.complimentaryCustomerName} ({item.complimentaryCustomerPhone})
                          </div>
                        )}
                      </td>
                      <td className="py-1 text-center">{item.quantity}</td>
                      <td className="py-1 text-right">
                        {isComplimentary ? (
                          <span className="line-through text-muted-foreground">₹{Number(item.price).toFixed(2)}</span>
                        ) : (
                          `₹${Number(item.price).toFixed(2)}`
                        )}
                      </td>
                      <td className="py-1 text-right">
                        {isComplimentary ? (
                          <span className="text-green-600 font-semibold">₹0.00</span>
                        ) : (
                          `₹${itemTotal.toFixed(2)}`
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Line separator */}
          <div className="border-t border-dashed my-2"></div>

          {/* Totals */}
          <div className="text-right text-xs">
            <div className="flex justify-between py-1">
              <div>Subtotal:</div>
              <div>₹{subtotal.toFixed(2)}</div>
            </div>
            {cgstAmount > 0 && (
              <div className="flex justify-between py-1">
                <div>CGST:</div>
                <div>₹{cgstAmount.toFixed(2)}</div>
              </div>
            )}
            {sgstAmount > 0 && (
              <div className="flex justify-between py-1">
                <div>SGST:</div>
                <div>₹{sgstAmount.toFixed(2)}</div>
              </div>
            )}
            {taxAmount > 0 && (
              <div className="flex justify-between py-1 text-muted-foreground">
                <div>Total GST:</div>
                <div>₹{taxAmount.toFixed(2)}</div>
              </div>
            )}
            <div className="flex justify-between py-1 font-bold">
              <div>Total:</div>
              <div>₹{Number(order.total).toFixed(2)}</div>
            </div>
          </div>

          {/* Payment Method */}
          {order.paymentDetails?.paymentMethod && (
            <>
              <div className="border-t border-dashed my-2"></div>
              <div className="text-xs my-2">
                <div className="flex justify-between py-1">
                  <div className="font-semibold">Payment Method:</div>
                  <div className="font-semibold uppercase">
                    {order.paymentDetails.paymentMethod === 'complimentary' ? (
                      <span className="text-green-600">COMPLIMENTARY</span>
                    ) : (
                      order.paymentDetails.paymentMethod.toUpperCase()
                    )}
                  </div>
                </div>
                {order.paymentDetails.paymentMethod === 'complimentary' && (
                  <>
                    {order.paymentDetails.complimentaryCustomerName && (
                      <div className="flex justify-between py-1">
                        <div>Customer Name:</div>
                        <div>{order.paymentDetails.complimentaryCustomerName}</div>
                      </div>
                    )}
                    {order.paymentDetails.complimentaryCustomerPhone && (
                      <div className="flex justify-between py-1">
                        <div>Phone Number:</div>
                        <div>{order.paymentDetails.complimentaryCustomerPhone}</div>
                      </div>
                    )}
                  </>
                )}
                {order.paymentDetails.paymentMethod !== 'complimentary' && (
                  <div className="flex justify-between py-1">
                    <div>Amount Paid:</div>
                    <div>₹{Number(order.paymentDetails.amountPaid || 0).toFixed(2)}</div>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Line separator */}
          <div className="border-t border-dashed my-2"></div>

          {/* Thank you note */}
          <div className="mt-4 text-center text-xs">
            <p>Thank you for your visit!</p>
            <p>Please come again.</p>
            <p className="mt-2">* * * * * * * * * * * * * * * * * * *</p>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4 print:hidden">
        <div className="flex gap-4">
          <Button variant="outline" className="flex-1" onClick={onNewTransaction}>
            <RotateCcw className="mr-2 h-4 w-4" />
            New Transaction (Alt+N)
          </Button>
          <Button className="flex-1" onClick={printThermalReceipt}>
            <Printer className="mr-2 h-4 w-4" />
            Print Receipt (Alt+P)
          </Button>
        </div>
        {order.status === 'COMPLETED' && (
          <Button 
            variant="outline" 
            className="w-full border-orange-500 text-orange-600 hover:bg-orange-50"
            onClick={() => setDuplicateDialogOpen(true)}
          >
            <Copy className="mr-2 h-4 w-4" />
            Generate Duplicate Bill
          </Button>
        )}
      </div>

      {/* Duplicate Bill Dialog */}
      <Dialog open={duplicateDialogOpen} onOpenChange={setDuplicateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Generate Duplicate Bill</DialogTitle>
            <DialogDescription>
              Create a duplicate bill for Order #{order.id}. This will generate a new bill with a new bill number.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="p-3 bg-muted rounded-md">
              <p className="text-sm font-medium mb-1">Original Order Details:</p>
              <p className="text-sm text-muted-foreground">
                Order #{order.id} • Bill #{order.billNumber || 'N/A'} • ₹{Number(order.total).toFixed(2)}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="duplicate-reason">Reason for Duplicate Bill *</Label>
              <Input
                id="duplicate-reason"
                value={duplicateReason}
                onChange={(e) => setDuplicateReason(e.target.value)}
                placeholder="e.g., Customer requested reprint, Lost original bill"
                maxLength={500}
              />
              <p className="text-xs text-muted-foreground">
                {duplicateReason.length}/500 characters (minimum 3 required)
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                setDuplicateDialogOpen(false);
                setDuplicateReason("");
              }}
            >
              Cancel
            </Button>
            <Button 
              onClick={async () => {
                if (!duplicateReason.trim() || duplicateReason.trim().length < 3) {
                  toast.error("Please provide a reason (minimum 3 characters)");
                  return;
                }
                
                try {
                  setGeneratingDuplicate(true);
                  const response = await ordersApi.generateDuplicateBill(order.id, duplicateReason.trim());
                  toast.success(`Duplicate bill generated successfully! New Order #${response.order.id}`);
                  setDuplicateDialogOpen(false);
                  setDuplicateReason("");
                  // Optionally refresh or navigate to the new order
                } catch (error: any) {
                  console.error('Error generating duplicate bill:', error);
                  toast.error(error.response?.data?.error || "Failed to generate duplicate bill");
                } finally {
                  setGeneratingDuplicate(false);
                }
              }}
              disabled={generatingDuplicate || !duplicateReason.trim() || duplicateReason.trim().length < 3}
            >
              {generatingDuplicate ? "Generating..." : "Generate Duplicate Bill"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Room Booking Receipt Generator
export const generateRoomBookingReceipt = (
  booking: any,
  bookingPrefix = "DN-",
  corporateBookingPrefix = "CORP-",
  billType: 'COMBINED' | 'ROOM_ONLY' | 'FOOD_ONLY' = 'COMBINED',
  gstRate: number = 18
) => {
  const printWindow = window.open("", "_blank", "width=800,height=900");
  if (!printWindow) return;

  const logoUrl = `${window.location.origin}/logo.png`;
  const formattedId = booking.id.toString().padStart(5, '0');
  const bookingNumber = booking.bookingType === 'CORPORATE'
    ? `${corporateBookingPrefix}${formattedId}`
    : `${bookingPrefix}${formattedId}`;

  if (booking.status !== 'COMPLETED') {
    // Print Check-in Registration Card (as shown in the user's uploaded image)
    const checkInDateStr = new Date(booking.checkInTime).toLocaleString('en-IN');
    const checkIn = new Date(booking.checkInTime);
    const checkOut = new Date(booking.checkOutTime || (Date.now() + 24 * 60 * 60 * 1000));
    const checkOutDateStr = checkOut.toLocaleString('en-IN');
    const diffTime = Math.abs(checkOut.getTime() - checkIn.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;
    
    const secondGuest = booking.guestDetails && booking.guestDetails[0] ? booking.guestDetails[0] : null;
    const isBreakfastIncluded = booking.mealsIncluded && booking.includedMeals?.some((m: string) => m.toLowerCase() === 'breakfast');

    printWindow.document.write(`
      <html>
        <head>
          <title>Check-in Registration Card - ${bookingNumber}</title>
          <style>
            @page {
              size: A4;
              margin: 1.2cm 1.5cm 1.2cm 1.5cm;
            }
            body {
              font-family: Arial, sans-serif;
              margin: 0;
              padding: 0;
              font-size: 13px;
              line-height: 1.4;
              color: #000;
            }
            .logo-container {
              text-align: center;
              margin-bottom: 5px;
            }
            .logo-container img {
              max-height: 70px;
            }
            .datetime-container {
              text-align: right;
              font-weight: bold;
              font-size: 13px;
              margin-bottom: 15px;
            }
            .box {
              border: 1.5px solid #000;
              padding: 12px;
              margin-bottom: 15px;
              border-radius: 4px;
            }
            .box-title {
              font-weight: bold;
              font-size: 13px;
              margin-bottom: 10px;
              text-transform: uppercase;
            }
            .form-table {
              width: 100%;
              border-collapse: collapse;
            }
            .form-table td {
              padding: 6px 0;
              vertical-align: bottom;
            }
            .underline-field {
              border-bottom: 1px solid #000;
              display: inline-block;
              font-weight: bold;
              padding-left: 5px;
            }
            .policies-container {
              margin-top: 15px;
            }
            .policies-title {
              font-weight: bold;
              font-size: 13px;
              margin-bottom: 8px;
            }
            .policies-list {
              margin: 0 0 15px 0;
              padding-left: 20px;
              font-size: 11.5px;
              line-height: 1.5;
            }
            .policies-list li {
              margin-bottom: 5px;
              text-align: justify;
            }
            .signature-section {
              margin-top: 25px;
              font-size: 12px;
            }
            .signature-line {
              margin-top: 15px;
              font-weight: bold;
            }
          </style>
        </head>
        <body>
          <div class="logo-container">
            <img src="${logoUrl}" alt="Dastan Hotel Logo" />
          </div>
          
          <div class="datetime-container">
            Date & Time: ${checkInDateStr}
          </div>

          <div class="box">
            <div class="box-title">PRIMARY GUEST</div>
            <table class="form-table">
              <tr>
                <td style="width: 55%;">
                  PRIMARY GUEST: <span class="underline-field" style="width: calc(100% - 130px);">${booking.customerName}</span>
                </td>
                <td style="width: 45%;">
                  SECOND GUEST: <span class="underline-field" style="width: calc(100% - 120px);">${secondGuest?.name || ''}</span>
                </td>
              </tr>
              <tr>
                <td>
                  CONTACT NO: <span class="underline-field" style="width: calc(100% - 110px);">${booking.customerPhone}</span>
                </td>
                <td>
                  CONTACT NO: <span class="underline-field" style="width: calc(100% - 110px);">${secondGuest?.phone || ''}</span>
                </td>
              </tr>
              <tr>
                <td>
                  ADDRESS: <span class="underline-field" style="width: calc(100% - 90px);">&nbsp;</span>
                </td>
                <td>
                  ADDRESS: <span class="underline-field" style="width: calc(100% - 90px);">&nbsp;</span>
                </td>
              </tr>
            </table>
          </div>

          <div class="box">
            <table class="form-table">
              <tr>
                <td style="width: 55%;">
                  COMING FROM: <span class="underline-field" style="width: calc(100% - 120px);">&nbsp;</span>
                </td>
                <td style="width: 45%;">
                  GOING TO: <span class="underline-field" style="width: calc(100% - 90px);">&nbsp;</span>
                </td>
              </tr>
              <tr>
                <td>
                  NUMBER OF NIGHTS FOR STAY: <span class="underline-field" style="width: calc(100% - 220px);">${diffDays}</span>
                </td>
                <td>
                  PURPOSE OF STAY: <span class="underline-field" style="width: calc(100% - 140px);">&nbsp;</span>
                </td>
              </tr>
            </table>
          </div>

          <div class="box">
            <div class="box-title">IN CASE FOR EXTRA BEDDING</div>
            <table class="form-table">
              <tr>
                <td style="width: 55%;">
                  GUEST NAME: <span class="underline-field" style="width: calc(100% - 110px);">${booking.hasExtraBedding && booking.extraBeddingCount ? 'Yes (' + booking.extraBeddingCount + ' bed(s))' : ''}</span>
                </td>
                <td style="width: 45%;">
                  PHONE NUMBER: <span class="underline-field" style="width: calc(100% - 130px);">&nbsp;</span>
                </td>
              </tr>
            </table>
          </div>

          <div class="policies-container">
            <div class="policies-title">HOTEL POLICIES</div>
            <ol class="policies-list">
              <li>I am checking in to the hotel as a guest, and all the information provided above is true and correct to the best of my knowledge.</li>
              <li>I agree to abide by the hotel's rules and policies during my stay.</li>
              <li>I shall not engage in any illegal, disruptive, or unsafe activities on hotel premises.</li>
              <li>I understand that smoking, use of narcotic substances in prohibited in hotel premises.</li>
              <li>I will be responsible for any loss or damage to the hotel property caused by me or any of my accompanying guests.</li>
              <li>I understand that the hotel management is not liable for the loss of any valuables left unattended in the room or premises.</li>
              <li>I authorize the hotel to use my identification details for legal verification and record-keeping purposes.</li>
            </ol>
            
            <div style="font-size: 11px; font-weight: bold; margin-top: 10px;">
              The Information provided above is true and correct to the best of my personal knowledge.<br/>
              If the information is found to be false, I shall be liable for prosecution.
            </div>

            <div class="signature-section">
              <div class="signature-line">
                Signature . <span style="display:inline-block; border-bottom:1px solid #000; width:250px;">&nbsp;</span>
              </div>
            </div>
          </div>

          <div class="box" style="margin-top: 25px;">
            <div class="box-title">FOR OFFICE USE</div>
            <table class="form-table">
              <tr>
                <td style="width: 55%;">
                  ROOM NUMBER: <span class="underline-field" style="width: calc(100% - 130px);">${booking.room?.roomNumber || ''}</span>
                </td>
                <td style="width: 45%;">
                  NO. OF PERSONS: <span class="underline-field" style="width: calc(100% - 140px);">${booking.occupancy || ''}</span>
                </td>
              </tr>
    <html>
      <head>
        <title>Check-in Card - ${bookingNumber}</title>
        <style>
          @page { size: A4; margin: 1.5cm; }
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 20px; font-size: 13px; line-height: 1.5; color: #1e293b; }
          .header { text-align: center; border-bottom: 2px solid #1e1b4b; padding-bottom: 15px; margin-bottom: 20px; }
          .hotel-name { font-size: 22px; font-weight: 800; color: #1e1b4b; letter-spacing: 1px; }
          .hotel-sub { font-size: 11px; color: #64748b; margin-top: 2px; }
          .card-title { font-size: 16px; font-weight: 700; color: #4f46e5; text-transform: uppercase; margin-top: 10px; letter-spacing: 0.5px; }
          .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 15px; }
          .box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 12px; }
          .box-title { font-weight: 700; font-size: 12px; color: #1e1b4b; text-transform: uppercase; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-bottom: 8px; }
          .row { display: flex; justify-content: space-between; margin-bottom: 6px; }
          .row:last-child { margin-bottom: 0; }
          .label { color: #64748b; font-weight: 500; }
          .val { font-weight: 600; color: #0f172a; }
          .terms { font-size: 10px; color: #64748b; border: 1px solid #e2e8f0; padding: 10px; border-radius: 6px; margin-top: 20px; background: #fff; }
          .signatures { display: flex; justify-content: space-between; margin-top: 40px; padding-top: 10px; }
          .sig-line { border-top: 1px dashed #64748b; width: 40%; text-align: center; font-size: 11px; font-weight: 600; color: #334155; padding-top: 5px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="hotel-name">DASTAN HOTEL & RESTAURANT</div>
          <div class="hotel-sub">NH-58, Delhi-Dehradun Highway, Meerut | Contact: +91 9876543210</div>
          <div class="card-title">GUEST CHECK-IN REGISTRATION CARD</div>
          <div style="font-size: 12px; font-weight: bold; margin-top: 4px;">Booking Reference: ${bookingNumber}</div>
        </div>

        <div class="grid-2">
          <div class="box">
            <div class="box-title">Guest Profile</div>
            <div class="row"><span class="label">Guest Name:</span><span class="val">${booking.customerName}</span></div>
            <div class="row"><span class="label">Contact Phone:</span><span class="val">${booking.customerPhone}</span></div>
            <div class="row"><span class="label">Email Address:</span><span class="val">${booking.customerEmail || 'N/A'}</span></div>
            <div class="row"><span class="label">ID Type & Number:</span><span class="val">${booking.idProofType ? `${booking.idProofType}: ${booking.idProofNumber}` : 'Verified'}</span></div>
            <div class="row"><span class="label">Total Guests:</span><span class="val">${booking.occupancy} Adult(s)</span></div>
          </div>
          <div class="box">
            <div class="box-title">Stay & Room Details</div>
            <div class="row"><span class="label">Room Assigned:</span><span class="val" style="color: #4f46e5; font-weight: 700;">Room ${booking.room?.roomNumber || 'N/A'}</span></div>
            <div class="row"><span class="label">Category:</span><span class="val">${booking.room?.type?.name || 'Standard'}</span></div>
            <div class="row"><span class="label">Check-in Time:</span><span class="val">${checkInDateStr}</span></div>
            <div class="row"><span class="label">Expected Check-out:</span><span class="val">${checkOutDateStr}</span></div>
            <div class="row"><span class="label">Booking Type:</span><span class="val">${booking.bookingType}</span></div>
          </div>
        </div>

        ${booking.bookingType === 'CORPORATE' ? `
        <div class="box" style="margin-bottom: 15px; background: #eef2ff;">
          <div class="box-title" style="color: #312e81;">Corporate Billing Information</div>
          <div class="grid-2" style="margin-bottom: 0;">
            <div>
              <div class="row"><span class="label">Company Name:</span><span class="val">${booking.companyName || 'N/A'}</span></div>
              <div class="row"><span class="label">GST Number:</span><span class="val">${booking.companyGST || 'N/A'}</span></div>
            </div>
            <div>
              <div class="row"><span class="label">Company Phone:</span><span class="val">${booking.companyNumber || 'N/A'}</span></div>
              <div class="row"><span class="label">Billing Mode:</span><span class="val">Corporate Direct</span></div>
            </div>
          </div>
        </div>
        ` : ''}

        <div class="box" style="margin-bottom: 15px;">
          <div class="box-title">Financial Summary at Check-in</div>
          <div class="row"><span class="label">Room Rate per Night:</span><span class="val">₹${Number(booking.totalAmount || 0).toFixed(2)}</span></div>
          ${booking.hasExtraBedding ? `<div class="row"><span class="label">Extra Bedding (${booking.extraBeddingCount}x):</span><span class="val">₹${(Number(booking.extraBeddingCount || 0) * 500).toFixed(2)}</span></div>` : ''}
          <div class="row"><span class="label">Advance Deposit Received:</span><span class="val" style="color: #16a34a;">₹${Number(booking.advanceAmount || 0).toFixed(2)} (${booking.paymentMethod || 'CASH'})</span></div>
        </div>

        <div class="terms">
          <strong>Hotel Rules & Policies:</strong><br/>
          1. Standard check-out time is 12:00 PM. Extension subject to room availability.<br/>
          2. Visitors are not allowed in guest rooms after 10:00 PM without prior registration.<br/>
          3. Hazardous goods, illegal substances, and smoking inside non-smoking rooms are strictly prohibited.<br/>
          4. Management is not responsible for loss of cash or valuables left unattended in the room.
        </div>

        <div class="signatures">
          <div class="sig-line">Guest Signature</div>
          <div class="sig-line">Front Desk Receptionist</div>
        </div>

        <script>
          window.onload = function() { setTimeout(function() { window.print(); }, 500); };
        </script>
      </body>
    </html>
    `);
    printWindow.document.close();
    return;
  }

  const checkInTime = new Date(booking.checkInTime).toLocaleString('en-IN');
  const checkOutTime = booking.checkOutTime ? new Date(booking.checkOutTime).toLocaleString('en-IN') : 'Not checked out';
  const extraBeddingCost = 500;
  const extraBedding = booking.hasExtraBedding ? Number(booking.extraBeddingCount || 0) * extraBeddingCost : 0;
  const roomSubtotal = Number(booking.totalAmount || 0);
  const roomBase = Math.max(0, roomSubtotal - extraBedding);
  const effectiveGstRate = Number(booking.gstPercentage || gstRate || 18);
  const gst = booking.isGstApplicable ? (roomBase * effectiveGstRate) / (100 + effectiveGstRate) : 0;
  const roomBaseExclGst = roomBase - gst;
  const foodOrdersTotal = booking.foodOrders
    ? booking.foodOrders.reduce((sum: number, order: any) => sum + Number(order.total), 0)
    : 0;

  const complimentaryFoodItems: Array<{
    name: string;
    quantity: number;
    originalPrice: number;
    guestName?: string;
  }> = [];

  if (booking.foodOrders) {
    booking.foodOrders.forEach((order: any) => {
      const isOrderComplimentary = order.paymentDetails?.paymentMethod === 'complimentary';
      order.orderItems?.forEach((item: any) => {
        if (item.isComplimentary || isOrderComplimentary || Number(item.discountPercentage) === 100) {
          complimentaryFoodItems.push({
            name: item.item?.name || 'Food Item',
            quantity: item.quantity,
            originalPrice: Number(item.price) * item.quantity,
            guestName: item.complimentaryCustomerName || order.paymentDetails?.complimentaryCustomerName,
          });
        }
      });
    });
  }

  const complimentaryFoodValue = complimentaryFoodItems.reduce(
    (sum, item) => sum + item.originalPrice,
    0
  );

  let invoiceTitle = 'Checkout Invoice (Combined)';
  if (billType === 'ROOM_ONLY') invoiceTitle = 'Room Stay Invoice';
  else if (billType === 'FOOD_ONLY') invoiceTitle = 'Food & Beverages Invoice';

  const showRoomSection = billType === 'COMBINED' || billType === 'ROOM_ONLY';
  const showFoodSection = billType === 'COMBINED' || billType === 'FOOD_ONLY';

  const totalInvoice = (showRoomSection ? roomSubtotal : 0) + (showFoodSection ? foodOrdersTotal : 0);
  const advanceDeduction = showRoomSection ? Number(booking.advanceAmount || 0) : 0;
  const netOutstanding = Math.max(0, totalInvoice - advanceDeduction);

  printWindow.document.write(`
    <html>
      <head>
        <title>${invoiceTitle} - ${bookingNumber}</title>
        <style>
          @page { size: A4; margin: 1.5cm; }
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 20px; font-size: 14px; line-height: 1.5; color: #333; }
          .logo-container { text-align: center; margin-bottom: 15px; }
          .logo-container img { max-height: 70px; }
          .header { text-align: center; border-bottom: 3px double #1e1b4b; padding-bottom: 20px; margin-bottom: 30px; }
          .hotel-details { font-size: 12px; color: #4b5563; margin-bottom: 15px; }
          .receipt-title { font-size: 20px; font-weight: 700; color: #4f46e5; text-transform: uppercase; letter-spacing: 1px; margin-top: 10px; }
          .booking-id { font-size: 15px; font-weight: bold; color: #1f2937; margin-top: 5px; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 25px; }
          .section { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; }
          .section-title { font-weight: 700; font-size: 14px; color: #1e1b4b; text-transform: uppercase; border-bottom: 2px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 12px; letter-spacing: 0.5px; }
          .row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px; }
          .label { color: #64748b; font-weight: 500; }
          .value { font-weight: 600; color: #0f172a; }
          table { width: 100%; border-collapse: collapse; font-size: 13px; }
          th { background-color: #1e1b4b; color: white; text-align: left; padding: 10px; font-weight: 600; }
          td { padding: 10px; border-bottom: 1px solid #e2e8f0; }
          .totals-section { margin-top: 20px; border-top: 2px solid #0f172a; padding-top: 15px; width: 50%; margin-left: auto; }
          .total-row { font-size: 15px; font-weight: 750; color: #0f172a; padding: 6px 0; }
          .grand-total { font-size: 18px; font-weight: 850; color: #4f46e5; border-top: 2px double #4f46e5; margin-top: 5px; padding-top: 8px; }
          .footer { text-align: center; margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="logo-container">
          <img src="${logoUrl}" alt="Dastan Hotel Logo" />
        </div>
        <div class="header">
          <div class="hotel-details">NH-58, Delhi-Dehradun Highway, Meerut, Uttar Pradesh - 250001<br>
            Phone: +91 9876543210 | Email: contact@dastan.com | GSTIN: 09AAACD1234F1Z0
          </div>
          <div class="receipt-title">${invoiceTitle}</div>
          <div class="booking-id">Booking ID: ${bookingNumber}</div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Date: ${new Date().toLocaleDateString('en-IN')}</div>
        </div>

        <div class="grid">
          <div class="section">
            <div class="section-title">Guest Details</div>
            <div class="row"><span class="label">Name:</span><span class="value">${booking.customerName}</span></div>
            <div class="row"><span class="label">Phone:</span><span class="value">${booking.customerPhone}</span></div>
          </div>
          <div class="section">
            <div class="section-title">Stay Details</div>
            <div class="row"><span class="label">Room Number:</span><span class="value">Room ${booking.room?.roomNumber || 'N/A'}</span></div>
            <div class="row"><span class="label">Check-in:</span><span class="value">${checkInTime}</span></div>
            <div class="row"><span class="label">Check-out:</span><span class="value">${checkOutTime}</span></div>
          </div>
        </div>

        ${showRoomSection ? `
        <div class="table-container">
          <div class="section-title">Room Charges Breakdown</div>
          <table>
            <thead><tr><th>Description</th><th style="text-align: right;">Amount</th></tr></thead>
            <tbody>
              <tr><td>Room Rent / Stay Charges (Excl. GST)</td><td style="text-align: right;">₹${roomBaseExclGst.toFixed(2)}</td></tr>
              ${booking.hasExtraBedding ? `<tr><td>Extra Bedding Charge (${booking.extraBeddingCount}x)</td><td style="text-align: right;">₹${extraBedding.toFixed(2)}</td></tr>` : ''}
              ${booking.isGstApplicable ? `<tr><td>Goods & Services Tax (GST ${effectiveGstRate}%)</td><td style="text-align: right;">₹${gst.toFixed(2)}</td></tr>` : ''}
            </tbody>
          </table>
        </div>` : ''}

        ${showFoodSection ? `
        <div class="table-container food-orders" style="margin-top: 25px;">
          <div class="section-title">Food & Beverages Bills</div>
          <table>
            <thead><tr><th>Order / Item Details</th><th style="text-align: center;">Qty</th><th style="text-align: right;">Price</th><th style="text-align: right;">Total</th></tr></thead>
            <tbody>
              ${booking.foodOrders && booking.foodOrders.length > 0 ? booking.foodOrders.map((order: any) => `
                <tr style="background-color: #f1f5f9;"><td colspan="4" style="font-weight: bold; color: #4f46e5;">Order #${order.id} - ₹${Number(order.total).toFixed(2)}</td></tr>
                ${order.orderItems.map((item: any) => `
                  <tr>
                    <td style="padding-left: 20px;">${item.item?.name}</td>
                    <td style="text-align: center;">${item.quantity}</td>
                    <td style="text-align: right;">₹${Number(item.price).toFixed(2)}</td>
                    <td style="text-align: right; font-weight: 600;">₹${(Number(item.price) * item.quantity).toFixed(2)}</td>
                  </tr>`).join('')}
              `).join('') : `<tr><td colspan="4" style="text-align: center; color: #64748b;">No food orders.</td></tr>`}
            </tbody>
          </table>
        </div>` : ''}

        ${showFoodSection && complimentaryFoodItems.length > 0 ? `
        <div class="table-container food-complimentary" style="margin-top: 20px;">
          <div class="section-title" style="color: #16a34a; border-bottom-color: #bbf7d0;">Complimentary Food & Beverages</div>
          <table style="border: 1px solid #bbf7d0; background: #f0fdf4;">
            <thead>
              <tr style="background-color: #16a34a;">
                <th style="color: white;">Item Description</th>
                <th style="text-align: center; color: white;">Qty</th>
                <th style="text-align: right; color: white;">Original Rate</th>
                <th style="text-align: right; color: white;">Amount Charged</th>
              </tr>
            </thead>
            <tbody>
              ${complimentaryFoodItems.map((cItem: any) => `
                <tr style="border-bottom: 1px solid #dcfce7;">
                  <td style="padding: 8px 10px;">
                    <strong>${cItem.name}</strong>
                    ${cItem.guestName ? `<br/><span style="font-size: 11px; color: #15803d;">Recipient: ${cItem.guestName}</span>` : ''}
                  </td>
                  <td style="text-align: center; padding: 8px 10px;">${cItem.quantity}</td>
                  <td style="text-align: right; padding: 8px 10px; text-decoration: line-through; color: #64748b;">₹${cItem.originalPrice.toFixed(2)}</td>
                  <td style="text-align: right; padding: 8px 10px; font-weight: bold; color: #16a34a;">₹0.00 (COMPLIMENTARY)</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div style="font-size: 11px; font-weight: bold; color: #15803d; text-align: right; margin-top: 6px;">
            Total Complimentary Food Benefit Offered: ₹${complimentaryFoodValue.toFixed(2)} (FREE)
          </div>
        </div>` : ''}

        <div class="totals-section">
          <div class="row total-row">
            <span class="label">Subtotal:</span>
            <span class="value">₹${totalInvoice.toFixed(2)}</span>
          </div>
          ${advanceDeduction > 0 ? `
          <div class="row total-row" style="color: #16a34a;">
            <span class="label" style="color: #16a34a;">Advance Paid (${booking.paymentMethod || 'CASH'}):</span>
            <span class="value">-₹${advanceDeduction.toFixed(2)}</span>
          </div>
          ` : ''}
          <div class="row total-row grand-total">
            <span class="label" style="color: #4f46e5;">Net Payable:</span>
            <span class="value">₹${netOutstanding.toFixed(2)}</span>
          </div>
          ${booking.notes && booking.notes.includes('Split Payments:') ? `
          <div style="font-size: 11px; margin-top: 8px; color: #3730a3; background: #eef2ff; padding: 6px 8px; border-radius: 6px; border: 1px solid #c7d2fe;">
            <strong>Payment Method Breakdown:</strong><br/>
            ${booking.notes.split('Split Payments:')[1].split('|')[0].trim()}
          </div>
          ` : `
          <div style="font-size: 11px; margin-top: 6px; color: #475569;">
            <strong>Payment Method:</strong> ${(booking.paymentMethod || 'CASH').replace('_', ' ')}
          </div>
          `}
        </div>

        <div class="footer">
          <div style="font-weight: bold; margin-bottom: 5px;">Thank you for staying at DASTAN HOTEL & RESTAURANT!</div>
          <div>Please visit us again. For any assistance, reach us at contact@dastan.com.</div>
          <div style="font-size: 10px; margin-top: 15px;">Generated at: ${new Date().toLocaleString('en-IN')}</div>
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 500);
          }
        </script>
      </body>
    </html>
  `);
  printWindow.document.close();
};
