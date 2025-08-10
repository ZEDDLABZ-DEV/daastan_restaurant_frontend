import { useState, useEffect } from "react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs";
import { Calendar } from "../../components/ui/calendar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "../../components/ui/dialog";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import { 
  Calendar as CalendarIcon,
  Plus,
  Users,
  Clock,
  MapPin,
  Phone,
  Mail,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  AlertCircle,
  Building2,
  Settings,
  BarChart3,
  Loader2
} from "lucide-react";
import { format, isSameDay, parseISO, addDays, startOfDay, endOfDay } from "date-fns";
import { toast } from "sonner";
import { banquetApi, BanquetHall, BanquetBooking, EventType, BookingAnalytics } from "../../lib/api/banquet";

export default function BanquetHallPage() {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [halls, setHalls] = useState<BanquetHall[]>([]);
  const [bookings, setBookings] = useState<BanquetBooking[]>([]);
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [analytics, setAnalytics] = useState<BookingAnalytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [showBookingDialog, setShowBookingDialog] = useState(false);
  const [showHallDialog, setShowHallDialog] = useState(false);
  const [editingBooking, setEditingBooking] = useState<BanquetBooking | null>(null);
  const [editingHall, setEditingHall] = useState<BanquetHall | null>(null);

  // Form states
  const [bookingForm, setBookingForm] = useState({
    hallId: '',
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    eventType: '',
    startDate: '',
    endDate: '',
    guestCount: '',
    notes: ''
  });

  const [hallForm, setHallForm] = useState({
    name: '',
    capacity: '',
    pricePerHour: '',
    description: '',
    amenities: [] as string[]
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [hallsData, bookingsData, eventTypesData, analyticsData] = await Promise.all([
        banquetApi.getAllHalls(),
        banquetApi.getAllBookings(),
        banquetApi.getAllEventTypes(),
        banquetApi.getBookingAnalytics()
      ]);

      setHalls(hallsData);
      setBookings(bookingsData);
      setEventTypes(eventTypesData);
      setAnalytics(analyticsData);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load banquet hall data');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const config = {
      PENDING: { color: "bg-yellow-100 text-yellow-800", icon: AlertCircle },
      CONFIRMED: { color: "bg-green-100 text-green-800", icon: CheckCircle },
      CANCELLED: { color: "bg-red-100 text-red-800", icon: XCircle },
      COMPLETED: { color: "bg-blue-100 text-blue-800", icon: CheckCircle }
    };
    
    const statusConfig = config[status as keyof typeof config];
    if (!statusConfig) return null;
    
    const IconComponent = statusConfig.icon;
    return (
      <Badge className={`${statusConfig.color} flex items-center gap-1`}>
        <IconComponent className="h-3 w-3" />
        {status.charAt(0).toUpperCase() + status.slice(1).toLowerCase()}
      </Badge>
    );
  };

  const getBookingsForDate = (date: Date) => {
    return bookings.filter(booking => {
      const bookingDate = parseISO(booking.startDate);
      return isSameDay(bookingDate, date);
    });
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newBooking = await banquetApi.createBooking({
        hallId: parseInt(bookingForm.hallId),
        customerName: bookingForm.customerName,
        customerEmail: bookingForm.customerEmail,
        customerPhone: bookingForm.customerPhone,
        eventType: bookingForm.eventType,
        startDate: bookingForm.startDate,
        endDate: bookingForm.endDate,
        guestCount: parseInt(bookingForm.guestCount),
        notes: bookingForm.notes
      });

      setBookings([newBooking, ...bookings]);
      setShowBookingDialog(false);
      setBookingForm({
        hallId: '', customerName: '', customerEmail: '', customerPhone: '',
        eventType: '', startDate: '', endDate: '', guestCount: '', notes: ''
      });
      toast.success("Booking created successfully!");
    } catch (error) {
      console.error('Error creating booking:', error);
      toast.error('Failed to create booking');
    }
  };

  const handleHallSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newHall = await banquetApi.createHall({
        name: hallForm.name,
        capacity: parseInt(hallForm.capacity),
        pricePerHour: parseFloat(hallForm.pricePerHour),
        description: hallForm.description,
        amenities: hallForm.amenities
      });

      setHalls([newHall, ...halls]);
      setShowHallDialog(false);
      setHallForm({ name: '', capacity: '', pricePerHour: '', description: '', amenities: [] });
      toast.success("Banquet hall added successfully!");
    } catch (error) {
      console.error('Error creating hall:', error);
      toast.error('Failed to create banquet hall');
    }
  };

  const handleDeleteBooking = async (bookingId: number) => {
    try {
      await banquetApi.deleteBooking(bookingId);
      setBookings(bookings.filter(b => b.id !== bookingId));
      toast.success("Booking deleted successfully!");
    } catch (error) {
      console.error('Error deleting booking:', error);
      toast.error('Failed to delete booking');
    }
  };

  const handleDeleteHall = async (hallId: number) => {
    try {
      await banquetApi.deleteHall(hallId);
      setHalls(halls.filter(h => h.id !== hallId));
      toast.success("Banquet hall deleted successfully!");
    } catch (error) {
      console.error('Error deleting hall:', error);
      toast.error('Failed to delete banquet hall');
    }
  };

  const renderCalendarDay = (date: Date) => {
    const dayBookings = getBookingsForDate(date);
    return (
      <div className="min-h-[80px] p-1">
        <div className="text-sm font-medium mb-1">{format(date, 'd')}</div>
        {dayBookings.map(booking => (
          <div
            key={booking.id}
            className="text-xs p-1 mb-1 rounded bg-blue-100 text-blue-800 truncate cursor-pointer hover:bg-blue-200"
            title={`${booking.customerName} - ${booking.eventType}`}
          >
            {booking.customerName}
          </div>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center h-full min-h-[400px]">
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Loading banquet hall data...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Banquet Hall Management</h1>
            <p className="text-muted-foreground">
              Manage banquet halls, bookings, and availability
            </p>
          </div>
          <div className="flex gap-2">
            <Dialog open={showHallDialog} onOpenChange={setShowHallDialog}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Building2 className="mr-2 h-4 w-4" />
                  Add Hall
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Add New Banquet Hall</DialogTitle>
                  <DialogDescription>
                    Create a new banquet hall with its specifications and amenities.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleHallSubmit}>
                  <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="name">Hall Name</Label>
                        <Input
                          id="name"
                          value={hallForm.name}
                          onChange={(e) => setHallForm({...hallForm, name: e.target.value})}
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="capacity">Capacity</Label>
                        <Input
                          id="capacity"
                          type="number"
                          value={hallForm.capacity}
                          onChange={(e) => setHallForm({...hallForm, capacity: e.target.value})}
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="pricePerHour">Price per Hour ($)</Label>
                      <Input
                        id="pricePerHour"
                        type="number"
                        step="0.01"
                        value={hallForm.pricePerHour}
                        onChange={(e) => setHallForm({...hallForm, pricePerHour: e.target.value})}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        value={hallForm.description}
                        onChange={(e) => setHallForm({...hallForm, description: e.target.value})}
                        required
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit">Add Hall</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
            <Dialog open={showBookingDialog} onOpenChange={setShowBookingDialog}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  New Booking
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                  <DialogTitle>Create New Booking</DialogTitle>
                  <DialogDescription>
                    Book a banquet hall for an event.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleBookingSubmit}>
                  <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="hall">Banquet Hall</Label>
                        <Select value={bookingForm.hallId} onValueChange={(value) => setBookingForm({...bookingForm, hallId: value})}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a hall" />
                          </SelectTrigger>
                          <SelectContent>
                            {halls.map(hall => (
                              <SelectItem key={hall.id} value={hall.id.toString()}>
                                {hall.name} ({hall.capacity} people)
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="eventType">Event Type</Label>
                        <Select value={bookingForm.eventType} onValueChange={(value) => setBookingForm({...bookingForm, eventType: value})}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select event type" />
                          </SelectTrigger>
                          <SelectContent>
                            {eventTypes.map(type => (
                              <SelectItem key={type.id} value={type.name}>
                                {type.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="startDate">Start Date & Time</Label>
                        <Input
                          id="startDate"
                          type="datetime-local"
                          value={bookingForm.startDate}
                          onChange={(e) => setBookingForm({...bookingForm, startDate: e.target.value})}
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="endDate">End Date & Time</Label>
                        <Input
                          id="endDate"
                          type="datetime-local"
                          value={bookingForm.endDate}
                          onChange={(e) => setBookingForm({...bookingForm, endDate: e.target.value})}
                          required
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <Label htmlFor="customerName">Customer Name</Label>
                        <Input
                          id="customerName"
                          value={bookingForm.customerName}
                          onChange={(e) => setBookingForm({...bookingForm, customerName: e.target.value})}
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="customerEmail">Email</Label>
                        <Input
                          id="customerEmail"
                          type="email"
                          value={bookingForm.customerEmail}
                          onChange={(e) => setBookingForm({...bookingForm, customerEmail: e.target.value})}
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="customerPhone">Phone</Label>
                        <Input
                          id="customerPhone"
                          value={bookingForm.customerPhone}
                          onChange={(e) => setBookingForm({...bookingForm, customerPhone: e.target.value})}
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="guestCount">Expected Guest Count</Label>
                      <Input
                        id="guestCount"
                        type="number"
                        value={bookingForm.guestCount}
                        onChange={(e) => setBookingForm({...bookingForm, guestCount: e.target.value})}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="notes">Additional Notes</Label>
                      <Textarea
                        id="notes"
                        value={bookingForm.notes}
                        onChange={(e) => setBookingForm({...bookingForm, notes: e.target.value})}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit">Create Booking</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="calendar" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="calendar" className="flex items-center gap-2">
              <CalendarIcon className="h-4 w-4" />
              Calendar View
            </TabsTrigger>
            <TabsTrigger value="bookings" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              All Bookings
            </TabsTrigger>
            <TabsTrigger value="halls" className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Banquet Halls
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Analytics
            </TabsTrigger>
          </TabsList>

          {/* Calendar View */}
          <TabsContent value="calendar" className="mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Availability Calendar</CardTitle>
                    <CardDescription>
                      View and manage banquet hall bookings
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={setSelectedDate}
                      className="rounded-md border"
                      components={{
                        DayContent: ({ date }) => renderCalendarDay(date)
                      }}
                    />
                  </CardContent>
                </Card>
              </div>
              <div>
                <Card>
                  <CardHeader>
                    <CardTitle>Quick Stats</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Total Halls</span>
                      <span className="font-semibold">{halls.length}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Active Bookings</span>
                      <span className="font-semibold">{bookings.filter(b => b.status === 'CONFIRMED').length}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Pending Bookings</span>
                      <span className="font-semibold">{bookings.filter(b => b.status === 'PENDING').length}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Total Revenue</span>
                      <span className="font-semibold">${analytics?.totalRevenue.toFixed(2) || '0.00'}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* All Bookings */}
          <TabsContent value="bookings" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>All Bookings</CardTitle>
                <CardDescription>
                  Manage and view all banquet hall bookings
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {bookings.map(booking => (
                    <div key={booking.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-4">
                        <div>
                          <h4 className="font-semibold">{booking.customerName}</h4>
                          <p className="text-sm text-muted-foreground">{booking.hall.name}</p>
                          <p className="text-sm text-muted-foreground">{booking.eventType}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-sm font-medium">{format(parseISO(booking.startDate), 'MMM dd, yyyy')}</p>
                          <p className="text-sm text-muted-foreground">
                            {format(parseISO(booking.startDate), 'HH:mm')} - {format(parseISO(booking.endDate), 'HH:mm')}
                          </p>
                          <p className="text-sm text-muted-foreground">{booking.guestCount} guests</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">${booking.totalAmount.toFixed(2)}</p>
                          {getStatusBadge(booking.status)}
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleDeleteBooking(booking.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Banquet Halls */}
          <TabsContent value="halls" className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {halls.map(hall => (
                <Card key={hall.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">{hall.name}</CardTitle>
                        <CardDescription>{hall.description}</CardDescription>
                      </div>
                      {getStatusBadge(hall.isActive ? 'CONFIRMED' : 'CANCELLED')}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Capacity:</span>
                        <span className="font-medium">{hall.capacity} people</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Price per Hour:</span>
                        <span className="font-medium">${hall.pricePerHour.toFixed(2)}</span>
                      </div>
                      <div className="mt-4">
                        <p className="text-sm font-medium mb-2">Amenities:</p>
                        <div className="flex flex-wrap gap-1">
                          {hall.amenities.map((amenity, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {amenity}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2 mt-4">
                      <Button variant="outline" size="sm" className="flex-1">
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleDeleteHall(hall.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Analytics */}
          <TabsContent value="analytics" className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">${analytics?.totalRevenue.toFixed(2) || '0.00'}</div>
                  <p className="text-xs text-muted-foreground">
                    From all confirmed bookings
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Bookings</CardTitle>
                  <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analytics?.totalBookings || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    All time bookings
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Halls</CardTitle>
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{halls.filter(h => h.isActive).length}</div>
                  <p className="text-xs text-muted-foreground">
                    Available for booking
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Confirmed Bookings</CardTitle>
                  <CheckCircle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analytics?.confirmedBookings || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    Currently confirmed
                  </p>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}