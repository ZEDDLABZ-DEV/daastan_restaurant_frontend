import { useEffect, useRef } from "react";
import { Card, CardContent } from "../ui/card";
import { Button } from "../ui/button";
import { Printer, RotateCcw } from "lucide-react";
import { WaiterOrder } from "../../lib/api/orders";
import { format } from "date-fns";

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

  // Get tax amount
  const getTaxAmount = () => {
    const subtotal = calculateSubtotal();
    const total = Number(order.total);
    
    // If we have payment details with tax information
    if (order.paymentDetails?.taxAmount) {
      return Number(order.paymentDetails.taxAmount);
    }
    
    // If total > subtotal, assume difference is tax
    if (total > subtotal) {
      return total - subtotal;
    }
    
    // Default to 0 if no tax info
    return 0;
  };

  // Get tax percentage
  const getTaxPercentage = () => {
    // If we have payment details with tax percentage
    if (order.paymentDetails?.taxPercentage) {
      return Number(order.paymentDetails.taxPercentage);
    }
    
    // Try to calculate it from amounts
    const taxAmount = getTaxAmount();
    const subtotal = calculateSubtotal();
    
    if (subtotal > 0 && taxAmount > 0) {
      return Math.round((taxAmount / subtotal) * 100 * 10) / 10; // Round to 1 decimal place
    }
    
    // Default
    return 0;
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
        (item) => `
      <tr>
        <td>${item.item?.name}</td>
        <td>${item.quantity}</td>
        <td>₹${Number(item.price).toFixed(2)}</td>
        <td>₹${(Number(item.price) * item.quantity).toFixed(2)}</td>
      </tr>
    `
      )
      .join("");

    const subtotal = calculateSubtotal();
    const taxAmount = getTaxAmount();
    const taxPercentage = getTaxPercentage();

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
              <p>${format(new Date(order.updatedAt), "dd/MM/yyyy HH:mm:ss")}</p>
              <p>Order: #${order.id} • Table: ${
      order.table?.tableNumber || "Unknown"
    }</p>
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
                taxAmount > 0
                  ? `<div class="total-line">
                      <span>Tax (${taxPercentage}%):</span>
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
  const taxAmount = getTaxAmount();
  const taxPercentage = getTaxPercentage();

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
            <div className="text-xs mt-1">
              <p>{format(new Date(order.updatedAt), "dd/MM/yyyy HH:mm:ss")}</p>
              <p>
                Order: #{order.id} • Table:{" "}
                {order.table?.tableNumber || "Unknown"}
              </p>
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
                {order.orderItems.map((item) => (
                  <tr key={item.id} className="border-b border-dotted">
                    <td className="py-1 text-left">{item.item?.name}</td>
                    <td className="py-1 text-center">{item.quantity}</td>
                    <td className="py-1 text-right">
                      ₹{Number(item.price).toFixed(2)}
                    </td>
                    <td className="py-1 text-right">
                      ₹{(Number(item.price) * item.quantity).toFixed(2)}
                    </td>
                  </tr>
                ))}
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
            {taxAmount > 0 && (
              <div className="flex justify-between py-1">
                <div>Tax ({taxPercentage}%):</div>
                <div>₹{taxAmount.toFixed(2)}</div>
              </div>
            )}
            <div className="flex justify-between py-1 font-bold">
              <div>Total:</div>
              <div>₹{Number(order.total).toFixed(2)}</div>
            </div>
          </div>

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

      <div className="flex gap-4 print:hidden">
        <Button variant="outline" className="flex-1" onClick={onNewTransaction}>
          <RotateCcw className="mr-2 h-4 w-4" />
          New Transaction (Alt+N)
        </Button>
        <Button className="flex-1" onClick={printThermalReceipt}>
          <Printer className="mr-2 h-4 w-4" />
          Print Receipt (Alt+P)
        </Button>
      </div>
    </div>
  );
}

// Room Booking Receipt Generator
export const generateRoomBookingReceipt = (booking: any) => {
  const printWindow = window.open("", "_blank", "width=400,height=600");
  if (!printWindow) return;
  
  const checkInTime = new Date(booking.checkInTime).toLocaleString('en-IN');
  const checkOutTime = booking.checkOutTime ? new Date(booking.checkOutTime).toLocaleString('en-IN') : 'Not checked out';
  
  printWindow.document.write(`
    <html>
      <head>
        <title>Room Booking Receipt #${booking.id}</title>
        <style>
          @page {
            size: A4;
            margin: 1cm;
          }
          body {
            font-family: 'Arial', sans-serif;
            margin: 0;
            padding: 20px;
            font-size: 14px;
            line-height: 1.4;
          }
          .header {
            text-align: center;
            border-bottom: 2px solid #333;
            padding-bottom: 20px;
            margin-bottom: 30px;
          }
          .hotel-name {
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 5px;
          }
          .receipt-title {
            font-size: 18px;
            color: #666;
          }
          .section {
            margin-bottom: 25px;
          }
          .section-title {
            font-weight: bold;
            font-size: 16px;
            border-bottom: 1px solid #ccc;
            padding-bottom: 5px;
            margin-bottom: 15px;
          }
          .row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 8px;
          }
          .label {
            font-weight: 500;
            color: #555;
          }
          .value {
            font-weight: 600;
          }
          .total-row {
            border-top: 2px solid #333;
            padding-top: 15px;
            margin-top: 15px;
            font-size: 18px;
            font-weight: bold;
          }
          .footer {
            text-align: center;
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #ccc;
            color: #666;
            font-size: 12px;
          }
          .corporate-info {
            background-color: #f5f5f5;
            padding: 15px;
            border-radius: 5px;
            margin: 15px 0;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="hotel-name">DASTAN RESTAURANT</div>
          <div class="receipt-title">Room Booking Receipt</div>
          <div>Receipt #${booking.id}</div>
          <div>Date: ${new Date().toLocaleDateString('en-IN')}</div>
        </div>

        <div class="section">
          <div class="section-title">Room Details</div>
          <div class="row">
            <span class="label">Room Number:</span>
            <span class="value">${booking.room.roomNumber}</span>
          </div>
          <div class="row">
            <span class="label">Room Type:</span>
            <span class="value">${booking.room.type.name}</span>
          </div>
          <div class="row">
            <span class="label">Booking Type:</span>
            <span class="value">${booking.bookingType}</span>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Customer Information</div>
          <div class="row">
            <span class="label">Name:</span>
            <span class="value">${booking.customerName}</span>
          </div>
          <div class="row">
            <span class="label">Phone:</span>
            <span class="value">${booking.customerPhone}</span>
          </div>
          ${booking.customerEmail ? `
          <div class="row">
            <span class="label">Email:</span>
            <span class="value">${booking.customerEmail}</span>
          </div>
          ` : ''}
          <div class="row">
            <span class="label">Occupancy:</span>
            <span class="value">${booking.occupancy} people</span>
          </div>
        </div>

        ${booking.bookingType === 'CORPORATE' ? `
        <div class="corporate-info">
          <div class="section-title">Corporate Information</div>
          <div class="row">
            <span class="label">Company Name:</span>
            <span class="value">${booking.companyName || 'N/A'}</span>
          </div>
          <div class="row">
            <span class="label">Company GST:</span>
            <span class="value">${booking.companyGST || 'N/A'}</span>
          </div>
          <div class="row">
            <span class="label">Company Number:</span>
            <span class="value">${booking.companyNumber || 'N/A'}</span>
          </div>
        </div>
        ` : ''}

        <div class="section">
          <div class="section-title">Booking Details</div>
          <div class="row">
            <span class="label">Check-in Time:</span>
            <span class="value">${checkInTime}</span>
          </div>
          <div class="row">
            <span class="label">Check-out Time:</span>
            <span class="value">${checkOutTime}</span>
          </div>
          <div class="row">
            <span class="label">Status:</span>
            <span class="value">${booking.status}</span>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Pricing</div>
          <div class="row total-row">
            <span class="label">Total Amount:</span>
            <span class="value">₹${booking.totalAmount.toFixed(2)}</span>
          </div>
        </div>

        ${booking.notes ? `
        <div class="section">
          <div class="section-title">Notes</div>
          <div>${booking.notes}</div>
        </div>
        ` : ''}

        <div class="footer">
          <div>Thank you for choosing DASTAN RESTAURANT!</div>
          <div>For any queries, please contact us</div>
          <div>Generated on: ${new Date().toLocaleString('en-IN')}</div>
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
