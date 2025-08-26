import React, { useState, useEffect } from 'react';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../components/ui/dialog';
import { Textarea } from '../../components/ui/textarea';
import { toast } from 'sonner';
import { roomsApi } from '../../lib/api/rooms';
import { generateRoomBookingReceipt } from '../../components/pos/ReceiptGenerator';
import { 
  Plus, 
  Edit, 
  Trash, 
  CheckCircle, 
  XCircle, 
  Loader2, 
  Search, 
  Filter, 
  Grid3X3, 
  List, 
  BedDouble,
  Users,
  Building,
  Calendar,
  Clock,
  Phone,
  Mail,
  User,
  CreditCard,
  Receipt,
  Edit3,
  Eye
} from 'lucide-react';

interface RoomType {
  id: number;
  name: string;
  description?: string;
}

interface Room {
  id: number;
  roomNumber: string;
  status: string;
  type: RoomType;
  images: string[];
}

interface RoomPricing {
  id: number;
  roomType: RoomType;
  category: string;
  basePrice: number;
  pricePerHour: number;
  pricePerDay: number;
  isActive: boolean;
}

interface RoomBooking {
  id: number;
  room: Room;
  bookingType: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  companyName?: string;
  companyGST?: string;
  companyNumber?: string;
  checkInTime: string;
  checkOutTime?: string;
  occupancy: number;
  totalAmount: number;
  status: string;
  notes?: string;
  createdAt: string;
}

export default function RoomBookingPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [roomPricing, setRoomPricing] = useState<RoomPricing[]>([]);
  const [bookings, setBookings] = useState<RoomBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedRoomType, setSelectedRoomType] = useState<string>('');
  const [selectedRoom, setSelectedRoom] = useState<string>('');
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [pricingDialogOpen, setPricingDialogOpen] = useState(false);
  const [editPricingDialogOpen, setEditPricingDialogOpen] = useState(false);
  const [currentPricing, setCurrentPricing] = useState<RoomPricing | null>(null);
  const [viewBookingDialogOpen, setViewBookingDialogOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<RoomBooking | null>(null);
  const [editBookingDialogOpen, setEditBookingDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('bookings');

  // Form states
  const [bookingForm, setBookingForm] = useState({
    bookingType: 'INDIVIDUAL' as 'INDIVIDUAL' | 'CORPORATE',
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    companyName: '',
    companyGST: '',
    companyNumber: '',
    occupancy: 1,
    notes: '',
  });

  const [pricingForm, setPricingForm] = useState({
    roomTypeId: '',
    category: 'INDIVIDUAL',
    basePrice: '',
    pricePerHour: '',
    pricePerDay: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [roomsData, roomTypesData, pricingData, bookingsData] = await Promise.all([
        roomsApi.getRooms(),
        roomsApi.getRoomTypes(),
        roomsApi.getRoomPricing(),
        roomsApi.getRoomBookings(),
      ]);
      
      setRooms(roomsData);
      setRoomTypes(roomTypesData);
      setRoomPricing(pricingData);
      setBookings(bookingsData);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBooking = async () => {
    try {
      if (!selectedRoom) {
        toast.error('Please select a room');
        return;
      }

      const bookingData = {
        roomId: parseInt(selectedRoom),
        checkInTime: new Date().toISOString(),
        ...bookingForm,
        occupancy: parseInt(bookingForm.occupancy.toString()),
      };

      await roomsApi.createRoomBooking(bookingData);
      toast.success('Room booked successfully!');
      setBookingDialogOpen(false);
      resetBookingForm();
      fetchData();
    } catch (error) {
      console.error('Error creating booking:', error);
      toast.error('Failed to create booking');
    }
  };

  const handleCreatePricing = async () => {
    try {
      const pricingData = {
        roomTypeId: parseInt(pricingForm.roomTypeId),
        category: pricingForm.category,
        basePrice: parseFloat(pricingForm.basePrice),
        pricePerHour: parseFloat(pricingForm.pricePerHour),
        pricePerDay: parseFloat(pricingForm.pricePerDay),
      };

      await roomsApi.createRoomPricing(pricingData);
      toast.success('Room pricing created successfully!');
      setPricingDialogOpen(false);
      resetPricingForm();
      fetchData();
    } catch (error) {
      console.error('Error creating pricing:', error);
      toast.error('Failed to create pricing');
    }
  };

  const handleUpdatePricing = async () => {
    try {
      if (!currentPricing) return;

      const pricingData = {
        basePrice: parseFloat(pricingForm.basePrice),
        pricePerHour: parseFloat(pricingForm.pricePerHour),
        pricePerDay: parseFloat(pricingForm.pricePerDay),
      };

      await roomsApi.updateRoomPricing(currentPricing.id, pricingData);
      toast.success('Room pricing updated successfully!');
      setEditPricingDialogOpen(false);
      setCurrentPricing(null);
      resetPricingForm();
      fetchData();
    } catch (error) {
      console.error('Error updating pricing:', error);
      toast.error('Failed to update pricing');
    }
  };

  const handleCheckout = async (bookingId: number) => {
    try {
      await roomsApi.checkoutRoomBooking(bookingId, {
        checkOutTime: new Date().toISOString(),
      });
      toast.success('Room checked out successfully!');
      fetchData();
    } catch (error) {
      console.error('Error checking out room:', error);
      toast.error('Failed to checkout room');
    }
  };

  const handleCancelBooking = async (bookingId: number) => {
    try {
      await roomsApi.cancelRoomBooking(bookingId, { notes: 'Cancelled by admin' });
      toast.success('Booking cancelled successfully!');
      fetchData();
    } catch (error) {
      console.error('Error cancelling booking:', error);
      toast.error('Failed to cancel booking');
    }
  };

  const resetBookingForm = () => {
    setBookingForm({
      bookingType: 'INDIVIDUAL',
      customerName: '',
      customerPhone: '',
      customerEmail: '',
      companyName: '',
      companyGST: '',
      companyNumber: '',
      occupancy: 1,
      notes: '',
    });
    setSelectedCategory('');
    setSelectedRoomType('');
    setSelectedRoom('');
  };

  const resetPricingForm = () => {
    setPricingForm({
      roomTypeId: '',
      category: 'INDIVIDUAL',
      basePrice: '',
      pricePerHour: '',
      pricePerDay: '',
    });
  };

  const openEditPricing = (pricing: RoomPricing) => {
    setCurrentPricing(pricing);
    setPricingForm({
      roomTypeId: pricing.roomType.id.toString(),
      category: pricing.category,
      basePrice: pricing.basePrice.toString(),
      pricePerHour: pricing.pricePerHour.toString(),
      pricePerDay: pricing.pricePerDay.toString(),
    });
    setEditPricingDialogOpen(true);
  };

  const openViewBooking = (booking: RoomBooking) => {
    setSelectedBooking(booking);
    setViewBookingDialogOpen(true);
  };

  const openEditBooking = (booking: RoomBooking) => {
    setSelectedBooking(booking);
    setEditBookingDialogOpen(true);
  };

  const filteredRooms = rooms.filter(room => {
    if (selectedCategory && room.type.name !== selectedCategory) return false;
    if (selectedRoomType && room.type.id !== parseInt(selectedRoomType)) return false;
    return room.status === 'AVAILABLE';
  });

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(price);
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-IN');
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Room Booking Management</h1>
            <p className="text-muted-foreground">
              Manage room bookings, pricing, and availability
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setPricingDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Pricing
            </Button>
            <Button onClick={() => setBookingDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              New Booking
            </Button>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="bookings">Active Bookings</TabsTrigger>
            <TabsTrigger value="pricing">Room Pricing</TabsTrigger>
            <TabsTrigger value="rooms">Room Status</TabsTrigger>
          </TabsList>

          <TabsContent value="bookings" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {bookings.filter(b => b.status === 'ACTIVE').map((booking) => (
                <Card key={booking.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">
                          Room {booking.room.roomNumber}
                        </CardTitle>
                        <CardDescription>
                          {booking.room.type.name} • {booking.bookingType}
                        </CardDescription>
                      </div>
                      <Badge variant={booking.status === 'ACTIVE' ? 'default' : 'secondary'}>
                        {booking.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{booking.customerName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{booking.customerPhone}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{booking.occupancy} people</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">
                          Check-in: {formatDateTime(booking.checkInTime)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CreditCard className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">
                          {formatPrice(booking.totalAmount)}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                  <CardContent className="pt-0">
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openViewBooking(booking)}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditBooking(booking)}
                      >
                        <Edit3 className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleCheckout(booking.id)}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Checkout
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleCancelBooking(booking.id)}
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        Cancel
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="pricing" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {roomPricing.map((pricing) => (
                <Card key={pricing.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">
                          {pricing.roomType.name}
                        </CardTitle>
                        <CardDescription>
                          {pricing.category} Pricing
                        </CardDescription>
                      </div>
                      <Badge variant={pricing.isActive ? 'default' : 'secondary'}>
                        {pricing.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Base Price:</span>
                        <span className="text-sm font-medium">{formatPrice(pricing.basePrice)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Per Hour:</span>
                        <span className="text-sm font-medium">{formatPrice(pricing.pricePerHour)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Per Day:</span>
                        <span className="text-sm font-medium">{formatPrice(pricing.pricePerDay)}</span>
                      </div>
                    </div>
                  </CardContent>
                  <CardContent className="pt-0">
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditPricing(pricing)}
                      >
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          roomsApi.updateRoomPricing(pricing.id, { isActive: !pricing.isActive });
                          fetchData();
                        }}
                      >
                        {pricing.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="rooms" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {rooms.map((room) => (
                <Card key={room.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">
                          Room {room.roomNumber}
                        </CardTitle>
                        <CardDescription>
                          {room.type.name}
                        </CardDescription>
                      </div>
                      <Badge 
                        variant={room.status === 'AVAILABLE' ? 'default' : 'secondary'}
                      >
                        {room.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2">
                      <BedDouble className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{room.type.name}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        {/* New Booking Dialog */}
        <Dialog open={bookingDialogOpen} onOpenChange={setBookingDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>New Room Booking</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {roomTypes.map((type) => (
                        <SelectItem key={type.id} value={type.name}>
                          {type.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Room Type</Label>
                  <Select value={selectedRoomType} onValueChange={setSelectedRoomType}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select room type" />
                    </SelectTrigger>
                    <SelectContent>
                      {roomTypes
                        .filter((type) => !selectedCategory || type.name === selectedCategory)
                        .map((type) => (
                          <SelectItem key={type.id} value={type.id.toString()}>
                            {type.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Room</Label>
                <Select value={selectedRoom} onValueChange={setSelectedRoom}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select room" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredRooms.map((room) => (
                      <SelectItem key={room.id} value={room.id.toString()}>
                        Room {room.roomNumber} - {room.type.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Tabs value={bookingForm.bookingType} onValueChange={(value) => setBookingForm({ ...bookingForm, bookingType: value as 'INDIVIDUAL' | 'CORPORATE' })}>
                <TabsList>
                  <TabsTrigger value="INDIVIDUAL">Individual</TabsTrigger>
                  <TabsTrigger value="CORPORATE">Corporate</TabsTrigger>
                </TabsList>
                <TabsContent value="INDIVIDUAL" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Customer Name</Label>
                      <Input
                        value={bookingForm.customerName}
                        onChange={(e) => setBookingForm({ ...bookingForm, customerName: e.target.value })}
                        placeholder="Enter customer name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Phone Number</Label>
                      <Input
                        value={bookingForm.customerPhone}
                        onChange={(e) => setBookingForm({ ...bookingForm, customerPhone: e.target.value })}
                        placeholder="Enter phone number"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Email (Optional)</Label>
                    <Input
                      value={bookingForm.customerEmail}
                      onChange={(e) => setBookingForm({ ...bookingForm, customerEmail: e.target.value })}
                      placeholder="Enter email address"
                    />
                  </div>
                </TabsContent>
                <TabsContent value="CORPORATE" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Company Name</Label>
                      <Input
                        value={bookingForm.companyName}
                        onChange={(e) => setBookingForm({ ...bookingForm, companyName: e.target.value })}
                        placeholder="Enter company name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Company GST</Label>
                      <Input
                        value={bookingForm.companyGST}
                        onChange={(e) => setBookingForm({ ...bookingForm, companyGST: e.target.value })}
                        placeholder="Enter GST number"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Contact Person</Label>
                      <Input
                        value={bookingForm.customerName}
                        onChange={(e) => setBookingForm({ ...bookingForm, customerName: e.target.value })}
                        placeholder="Enter contact person name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Phone Number</Label>
                      <Input
                        value={bookingForm.customerPhone}
                        onChange={(e) => setBookingForm({ ...bookingForm, customerPhone: e.target.value })}
                        placeholder="Enter phone number"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Company Number</Label>
                    <Input
                      value={bookingForm.companyNumber}
                      onChange={(e) => setBookingForm({ ...bookingForm, companyNumber: e.target.value })}
                      placeholder="Enter company number"
                    />
                  </div>
                </TabsContent>
              </Tabs>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Occupancy</Label>
                  <Input
                    type="number"
                    min="1"
                    value={bookingForm.occupancy}
                    onChange={(e) => setBookingForm({ ...bookingForm, occupancy: parseInt(e.target.value) })}
                    placeholder="Number of people"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Notes (Optional)</Label>
                  <Input
                    value={bookingForm.notes}
                    onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
                    placeholder="Any special requirements"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setBookingDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateBooking}>
                Create Booking
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Pricing Dialog */}
        <Dialog open={pricingDialogOpen} onOpenChange={setPricingDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Room Pricing</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Room Type</Label>
                <Select value={pricingForm.roomTypeId} onValueChange={(value) => setPricingForm({ ...pricingForm, roomTypeId: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select room type" />
                  </SelectTrigger>
                  <SelectContent>
                    {roomTypes.map((type) => (
                      <SelectItem key={type.id} value={type.id.toString()}>
                        {type.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={pricingForm.category} onValueChange={(value) => setPricingForm({ ...pricingForm, category: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="INDIVIDUAL">Individual</SelectItem>
                    <SelectItem value="CORPORATE">Corporate</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Base Price</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={pricingForm.basePrice}
                    onChange={(e) => setPricingForm({ ...pricingForm, basePrice: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Price Per Hour</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={pricingForm.pricePerHour}
                    onChange={(e) => setPricingForm({ ...pricingForm, pricePerHour: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Price Per Day</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={pricingForm.pricePerDay}
                    onChange={(e) => setPricingForm({ ...pricingForm, pricePerDay: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPricingDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreatePricing}>
                Create Pricing
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Pricing Dialog */}
        <Dialog open={editPricingDialogOpen} onOpenChange={setEditPricingDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Room Pricing</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Base Price</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={pricingForm.basePrice}
                    onChange={(e) => setPricingForm({ ...pricingForm, basePrice: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Price Per Hour</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={pricingForm.pricePerHour}
                    onChange={(e) => setPricingForm({ ...pricingForm, pricePerHour: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Price Per Day</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={pricingForm.pricePerDay}
                    onChange={(e) => setPricingForm({ ...pricingForm, pricePerDay: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditPricingDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleUpdatePricing}>
                Update Pricing
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* View Booking Dialog */}
        <Dialog open={viewBookingDialogOpen} onOpenChange={setViewBookingDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Booking Details</DialogTitle>
            </DialogHeader>
            {selectedBooking && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Room</Label>
                    <p className="text-sm text-muted-foreground">
                      Room {selectedBooking.room.roomNumber} - {selectedBooking.room.type.name}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Status</Label>
                    <Badge variant={selectedBooking.status === 'ACTIVE' ? 'default' : 'secondary'}>
                      {selectedBooking.status}
                    </Badge>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Customer Name</Label>
                    <p className="text-sm text-muted-foreground">{selectedBooking.customerName}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Phone</Label>
                    <p className="text-sm text-muted-foreground">{selectedBooking.customerPhone}</p>
                  </div>
                </div>
                {selectedBooking.bookingType === 'CORPORATE' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-medium">Company Name</Label>
                      <p className="text-sm text-muted-foreground">{selectedBooking.companyName}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium">Company GST</Label>
                      <p className="text-sm text-muted-foreground">{selectedBooking.companyGST}</p>
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Check-in Time</Label>
                    <p className="text-sm text-muted-foreground">
                      {formatDateTime(selectedBooking.checkInTime)}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Occupancy</Label>
                    <p className="text-sm text-muted-foreground">{selectedBooking.occupancy} people</p>
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium">Total Amount</Label>
                  <p className="text-lg font-bold">{formatPrice(selectedBooking.totalAmount)}</p>
                </div>
                {selectedBooking.notes && (
                  <div>
                    <Label className="text-sm font-medium">Notes</Label>
                    <p className="text-sm text-muted-foreground">{selectedBooking.notes}</p>
                  </div>
                )}
              </div>
            )}
            <DialogFooter>
              <Button 
                variant="outline" 
                onClick={() => generateRoomBookingReceipt(selectedBooking)}
              >
                <Receipt className="h-4 w-4 mr-2" />
                Print Receipt
              </Button>
              <Button variant="outline" onClick={() => setViewBookingDialogOpen(false)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Booking Dialog */}
        <Dialog open={editBookingDialogOpen} onOpenChange={setEditBookingDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit Booking</DialogTitle>
            </DialogHeader>
            {selectedBooking && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Customer Name</Label>
                    <Input
                      value={selectedBooking.customerName}
                      onChange={(e) => setSelectedBooking({ ...selectedBooking, customerName: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Phone Number</Label>
                    <Input
                      value={selectedBooking.customerPhone}
                      onChange={(e) => setSelectedBooking({ ...selectedBooking, customerPhone: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Occupancy</Label>
                    <Input
                      type="number"
                      min="1"
                      value={selectedBooking.occupancy}
                      onChange={(e) => setSelectedBooking({ ...selectedBooking, occupancy: parseInt(e.target.value) })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Total Amount</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={selectedBooking.totalAmount}
                      onChange={(e) => setSelectedBooking({ ...selectedBooking, totalAmount: parseFloat(e.target.value) })}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Notes</Label>
                  <Textarea
                    value={selectedBooking.notes || ''}
                    onChange={(e) => setSelectedBooking({ ...selectedBooking, notes: e.target.value })}
                    placeholder="Any special requirements or notes"
                  />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditBookingDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={async () => {
                if (selectedBooking) {
                  await roomsApi.updateRoomBooking(selectedBooking.id, {
                    customerName: selectedBooking.customerName,
                    customerPhone: selectedBooking.customerPhone,
                    occupancy: selectedBooking.occupancy,
                    totalAmount: selectedBooking.totalAmount,
                    notes: selectedBooking.notes,
                  });
                  toast.success('Booking updated successfully!');
                  setEditBookingDialogOpen(false);
                  fetchData();
                }
              }}>
                Update Booking
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
