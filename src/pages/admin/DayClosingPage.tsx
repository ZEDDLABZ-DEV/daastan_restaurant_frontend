import { useState, useEffect, useRef } from "react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { ordersApi } from "../../lib/api/orders";
import { toast } from "sonner";
import {
  Calendar,
  DollarSign,
  Receipt,
  CreditCard,
  Wallet,
  TrendingUp,
  FileText,
  Printer,
  Download,
  BedDouble,
  Table as TableIcon,
  IndianRupee,
  Percent,
  Package,
  Loader2
} from "lucide-react";
import { format } from "date-fns";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";

interface DayClosingSummary {
  date: string;
  summary: {
    totalRevenue: number;
    orderRevenue: number;
    roomBookingRevenue: number;
    totalOrders: number;
    tableOrders: number;
    roomOrders: number;
    totalRoomBookings: number;
    totalRoomsOccupied: number;
    totalItemsSold: number;
    subtotal: number;
    totalGst: number;
    totalDiscounts: number;
    netRevenue: number;
  };
  paymentBreakdown: {
    cash: { count: number; amount: number };
    card: { count: number; amount: number };
  };
  orders: Array<{
    id: number;
    billNumber: string | null;
    tableNumber?: number;
    roomNumber?: string;
    total: number;
    paymentMethod: string;
    createdAt: string;
    updatedAt: string;
  }>;
  roomBookings: Array<{
    id: number;
    roomNumber: string;
    roomType: string;
    totalAmount: number;
    checkInTime: string;
    checkOutTime: string;
  }>;
}

export default function DayClosingPage() {
  const [summary, setSummary] = useState<DayClosingSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>(
    format(new Date(), "yyyy-MM-dd")
  );
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchDayClosing();
  }, []);

  const fetchDayClosing = async () => {
    try {
      setLoading(true);
      const data = await ordersApi.getDayClosingSummary(selectedDate);
      setSummary(data);
    } catch (error: any) {
      console.error("Error fetching day closing:", error);
      toast.error(error.response?.data?.error || "Failed to load day closing summary");
    } finally {
      setLoading(false);
    }
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedDate(e.target.value);
  };

  const handlePrint = () => {
    if (!printRef.current) return;
    
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Please allow popups to print");
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Day Closing Report - ${selectedDate}</title>
          <style>
            @page { size: A4; margin: 1cm; }
            body { font-family: Arial, sans-serif; margin: 0; padding: 20px; }
            .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #000; padding-bottom: 20px; }
            .header h1 { margin: 0; font-size: 24px; }
            .header p { margin: 5px 0; }
            .summary-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin: 20px 0; }
            .summary-card { border: 1px solid #ddd; padding: 15px; border-radius: 5px; }
            .summary-card h3 { margin: 0 0 10px 0; font-size: 14px; color: #666; }
            .summary-card .value { font-size: 20px; font-weight: bold; }
            .table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            .table th, .table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            .table th { background-color: #f5f5f5; font-weight: bold; }
            .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #000; text-align: center; }
          </style>
        </head>
        <body>
          ${printRef.current.innerHTML}
        </body>
      </html>
    `);
    printWindow.document.close();
    
    setTimeout(() => {
      printWindow.print();
    }, 250);
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(price);
  };

  if (loading && !summary) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6" ref={printRef}>
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Day Closing Report</h1>
            <p className="text-muted-foreground">Total sales and revenue summary</p>
          </div>
          <div className="flex gap-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="date">Date:</Label>
              <Input
                id="date"
                type="date"
                value={selectedDate}
                onChange={handleDateChange}
                className="w-40"
              />
            </div>
            <Button onClick={fetchDayClosing} disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Loading...
                </>
              ) : (
                <>
                  <Calendar className="mr-2 h-4 w-4" />
                  Load Report
                </>
              )}
            </Button>
            {summary && (
              <>
                <Button variant="outline" onClick={handlePrint}>
                  <Printer className="mr-2 h-4 w-4" />
                  Print
                </Button>
              </>
            )}
          </div>
        </div>

        {summary && (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatPrice(summary.summary.totalRevenue)}</div>
                  <p className="text-xs text-muted-foreground">
                    Net: {formatPrice(summary.summary.netRevenue)}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
                  <Receipt className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{summary.summary.totalOrders}</div>
                  <p className="text-xs text-muted-foreground">
                    Table: {summary.summary.tableOrders} • Room: {summary.summary.roomOrders}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Room Bookings</CardTitle>
                  <BedDouble className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{summary.summary.totalRoomBookings}</div>
                  <p className="text-xs text-muted-foreground">
                    Revenue: {formatPrice(summary.summary.roomBookingRevenue)}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Items Sold</CardTitle>
                  <Package className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{summary.summary.totalItemsSold}</div>
                  <p className="text-xs text-muted-foreground">Total quantity</p>
                </CardContent>
              </Card>
            </div>

            {/* Revenue Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium">Order Revenue</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatPrice(summary.summary.orderRevenue)}</div>
                  <div className="mt-2 space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Subtotal:</span>
                      <span>{formatPrice(summary.summary.subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">GST:</span>
                      <span>{formatPrice(summary.summary.totalGst)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Discounts:</span>
                      <span className="text-red-600">-{formatPrice(summary.summary.totalDiscounts)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium">Payment Methods</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm flex items-center gap-2">
                          <Wallet className="h-4 w-4" />
                          Cash
                        </span>
                        <span className="font-bold">{formatPrice(summary.paymentBreakdown.cash.amount)}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {summary.paymentBreakdown.cash.count} transactions
                      </p>
                    </div>
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm flex items-center gap-2">
                          <CreditCard className="h-4 w-4" />
                          Card
                        </span>
                        <span className="font-bold">{formatPrice(summary.paymentBreakdown.card.amount)}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {summary.paymentBreakdown.card.count} transactions
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium">Room Revenue</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatPrice(summary.summary.roomBookingRevenue)}</div>
                  <p className="text-xs text-muted-foreground mt-2">
                    {summary.summary.totalRoomsOccupied} rooms occupied
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Orders Table */}
            <Card>
              <CardHeader>
                <CardTitle>Order Details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Order ID</TableHead>
                        <TableHead>Bill #</TableHead>
                        <TableHead>Table/Room</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Payment</TableHead>
                        <TableHead>Time</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {summary.orders.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center text-muted-foreground">
                            No orders found for this date
                          </TableCell>
                        </TableRow>
                      ) : (
                        summary.orders.map((order) => (
                          <TableRow key={order.id}>
                            <TableCell className="font-medium">#{order.id}</TableCell>
                            <TableCell>{order.billNumber || "N/A"}</TableCell>
                            <TableCell>
                              {order.tableNumber ? (
                                <span className="flex items-center gap-1">
                                  <TableIcon className="h-3 w-3" />
                                  Table {order.tableNumber}
                                </span>
                              ) : order.roomNumber ? (
                                <span className="flex items-center gap-1">
                                  <BedDouble className="h-3 w-3" />
                                  Room {order.roomNumber}
                                </span>
                              ) : (
                                "N/A"
                              )}
                            </TableCell>
                            <TableCell>{formatPrice(order.total)}</TableCell>
                            <TableCell>
                              <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs ${
                                order.paymentMethod === 'cash' 
                                  ? 'bg-green-100 text-green-700' 
                                  : 'bg-blue-100 text-blue-700'
                              }`}>
                                {order.paymentMethod === 'cash' ? (
                                  <Wallet className="h-3 w-3" />
                                ) : (
                                  <CreditCard className="h-3 w-3" />
                                )}
                                {order.paymentMethod.toUpperCase()}
                              </span>
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {format(new Date(order.updatedAt), "HH:mm:ss")}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

            {/* Room Bookings Table */}
            {summary.roomBookings.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Room Booking Details</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Room</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Check-in</TableHead>
                          <TableHead>Check-out</TableHead>
                          <TableHead>Amount</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {summary.roomBookings.map((booking) => (
                          <TableRow key={booking.id}>
                            <TableCell className="font-medium">Room {booking.roomNumber}</TableCell>
                            <TableCell>{booking.roomType}</TableCell>
                            <TableCell>{format(new Date(booking.checkInTime), "dd/MM/yyyy HH:mm")}</TableCell>
                            <TableCell>{format(new Date(booking.checkOutTime), "dd/MM/yyyy HH:mm")}</TableCell>
                            <TableCell>{formatPrice(booking.totalAmount)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Footer Summary */}
            <Card className="bg-muted">
              <CardContent className="pt-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Revenue</p>
                    <p className="text-xl font-bold">{formatPrice(summary.summary.totalRevenue)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Discounts</p>
                    <p className="text-xl font-bold text-red-600">-{formatPrice(summary.summary.totalDiscounts)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">GST Collected</p>
                    <p className="text-xl font-bold">{formatPrice(summary.summary.totalGst)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Net Revenue</p>
                    <p className="text-xl font-bold text-green-600">{formatPrice(summary.summary.netRevenue)}</p>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t text-center text-sm text-muted-foreground">
                  Report generated on {format(new Date(), "dd/MM/yyyy HH:mm:ss")}
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {!summary && !loading && (
          <Card>
            <CardContent className="py-12 text-center">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Select a date and click "Load Report" to view day closing summary</p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
