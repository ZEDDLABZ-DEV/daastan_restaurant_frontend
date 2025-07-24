import {
  CheckCircle,
  Clock,
  Download,
  Edit,
  Loader2,
  Plus,
  Trash,
  User,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AdminLayout } from "../../components/layout/AdminLayout";
import { Button } from "../../components/ui/button";
import { Calendar } from "../../components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { Input } from "../../components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";

// Dummy data for UI prototyping
const dummyShifts = [
  {
    id: 1,
    user: { id: 1, name: "John Doe", email: "john@example.com" },
    startTime: "2024-07-21T09:00:00Z",
    endTime: "2024-07-21T17:00:00Z",
    isActive: false,
  },
  {
    id: 2,
    user: { id: 2, name: "Jane Smith", email: "jane@example.com" },
    startTime: "2024-07-21T10:00:00Z",
    endTime: null,
    isActive: true,
  },
];

export default function ShiftManagementPage() {
  const [shifts, setShifts] = useState(dummyShifts);
  const [loading] = useState(false);
  const [filterUser, setFilterUser] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterDate, setFilterDate] = useState<Date | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editShift, setEditShift] = useState<(typeof dummyShifts)[0] | null>(
    null
  );
  const [addDialogOpen, setAddDialogOpen] = useState(false);

  // Dummy users for filter dropdown
  const users = [
    { id: 1, name: "John Doe" },
    { id: 2, name: "Jane Smith" },
  ];

  // Filtered shifts
  const filteredShifts = shifts.filter((shift) => {
    if (filterUser !== "all" && shift.user.id !== Number(filterUser))
      return false;
    if (filterStatus === "active" && !shift.isActive) return false;
    if (filterStatus === "completed" && shift.isActive) return false;
    if (
      filterDate &&
      shift.startTime.slice(0, 10) !== filterDate.toISOString().slice(0, 10)
    )
      return false;
    return true;
  });

  // Format time
  const formatTime = (iso: string | null) =>
    iso ? new Date(iso).toLocaleString() : "--";
  const getDuration = (start: string | null, end: string | null) => {
    if (!start) return "--";
    const s = new Date(start);
    const e = end ? new Date(end) : new Date();
    const ms = e.getTime() - s.getTime();
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    return `${h}h ${m}m`;
  };

  // UI for adding/editing shifts (dummy, no backend yet)
  const handleEdit = (shift: (typeof dummyShifts)[0]) => {
    setEditShift(shift);
    setEditDialogOpen(true);
  };
  const handleDelete = (id: number) => {
    setShifts(shifts.filter((s) => s.id !== id));
    toast.success("Shift deleted");
  };
  const handleEndShift = (id: number) => {
    setShifts(
      shifts.map((s) =>
        s.id === id
          ? { ...s, endTime: new Date().toISOString(), isActive: false }
          : s
      )
    );
    toast.success("Shift ended");
  };
  const handleAdd = () => {
    setAddDialogOpen(true);
  };

  // CSV Export (dummy)
  const downloadCSV = () => {
    if (!filteredShifts.length) return;
    const header = ["Worker", "Start Time", "End Time", "Duration", "Status"];
    const rows = filteredShifts.map((shift) => [
      shift.user.name,
      formatTime(shift.startTime),
      formatTime(shift.endTime),
      getDuration(shift.startTime, shift.endTime),
      shift.isActive ? "Active" : "Completed",
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((x) => `"${x}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "shifts.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout>
      <div className="p-6 flex flex-col gap-8">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h2 className="text-2xl font-bold mb-1">Shift Management</h2>
            <p className="text-muted-foreground">
              Track and manage all worker shifts
            </p>
          </div>
          <Button
            onClick={handleAdd}
            className="flex items-center gap-2 bg-primary text-white hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            Add Shift
          </Button>
        </div>
        {/* Filters */}
        <div className="bg-white rounded-lg shadow p-4 flex flex-wrap gap-4 items-end">
          <div>
            <label className="block text-xs font-medium mb-1">User</label>
            <Select value={filterUser} onValueChange={setFilterUser}>
              <SelectTrigger className="w-40">
                <SelectValue>
                  {filterUser === "all"
                    ? "All Users"
                    : users.find((u) => u.id === Number(filterUser))?.name}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                {users.map((u) => (
                  <SelectItem key={u.id} value={u.id.toString()}>
                    {u.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Status</label>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-32">
                <SelectValue>
                  {filterStatus === "all"
                    ? "All"
                    : filterStatus.charAt(0).toUpperCase() +
                      filterStatus.slice(1)}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Date</label>
            <Calendar
              selected={filterDate || undefined}
              onSelect={(date: Date | undefined) => setFilterDate(date || null)}
              className="rounded-md border"
            />
          </div>
          <Button
            variant="outline"
            className="ml-auto flex items-center gap-2"
            onClick={downloadCSV}
            disabled={filteredShifts.length === 0}
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
        {/* Shifts Table */}
        <div className="bg-white rounded-lg shadow p-4 overflow-x-auto">
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : (
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left p-2">Worker</th>
                  <th className="text-left p-2">Start Time</th>
                  <th className="text-left p-2">End Time</th>
                  <th className="text-left p-2">Duration</th>
                  <th className="text-left p-2">Status</th>
                  <th className="text-left p-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredShifts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="text-center text-muted-foreground py-8 italic"
                    >
                      No shifts found.
                    </td>
                  </tr>
                ) : (
                  filteredShifts.map((shift) => (
                    <tr
                      key={shift.id}
                      className="border-b hover:bg-muted/20 transition"
                    >
                      <td className="p-2 flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        {shift.user.name}
                      </td>
                      <td className="p-2">{formatTime(shift.startTime)}</td>
                      <td className="p-2">{formatTime(shift.endTime)}</td>
                      <td className="p-2">
                        {getDuration(shift.startTime, shift.endTime)}
                      </td>
                      <td className="p-2">
                        {shift.isActive ? (
                          <span className="px-2 py-0.5 rounded bg-green-100 text-green-700 text-xs font-semibold flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Active
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-500 text-xs font-semibold flex items-center gap-1">
                            <CheckCircle className="h-3 w-3" />
                            Completed
                          </span>
                        )}
                      </td>
                      <td className="p-2 flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEdit(shift)}
                        >
                          <Edit className="h-4 w-4" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDelete(shift.id)}
                        >
                          <Trash className="h-4 w-4" />
                          Delete
                        </Button>
                        {shift.isActive && (
                          <Button
                            size="sm"
                            onClick={() => handleEndShift(shift.id)}
                            className="bg-primary text-white hover:bg-primary/90"
                          >
                            <Clock className="h-4 w-4" />
                            End Shift
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
        {/* Edit Shift Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Shift</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-2">
              <div>
                <label className="block text-xs font-medium mb-1">
                  Start Time
                </label>
                <Input
                  type="datetime-local"
                  value={
                    editShift?.startTime
                      ? new Date(editShift.startTime).toISOString().slice(0, 16)
                      : ""
                  }
                  onChange={(e) =>
                    setEditShift((s) =>
                      s
                        ? {
                            ...s,
                            startTime: new Date(e.target.value).toISOString(),
                          }
                        : null
                    )
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  End Time
                </label>
                <Input
                  type="datetime-local"
                  value={
                    editShift?.endTime
                      ? new Date(editShift.endTime).toISOString().slice(0, 16)
                      : ""
                  }
                  onChange={(e) =>
                    setEditShift((s) =>
                      s
                        ? {
                            ...s,
                            endTime: new Date(e.target.value).toISOString(),
                          }
                        : null
                    )
                  }
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={() => setEditDialogOpen(false)}
                variant="outline"
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  setEditDialogOpen(false);
                  toast.success("Shift updated (dummy)");
                }}
              >
                Save
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        {/* Add Shift Dialog */}
        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Shift</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-2">
              <Select value={filterUser} onValueChange={setFilterUser}>
                <SelectTrigger className="w-40">
                  <SelectValue>
                    {filterUser === "all"
                      ? "Select User"
                      : users.find((u) => u.id === Number(filterUser))?.name}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={u.id.toString()}>
                      {u.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Start Time
                </label>
                <Input type="datetime-local" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  End Time
                </label>
                <Input type="datetime-local" />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={() => setAddDialogOpen(false)} variant="outline">
                Cancel
              </Button>
              <Button
                onClick={() => {
                  setAddDialogOpen(false);
                  toast.success("Shift added (dummy)");
                }}
              >
                Add
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
