import { useState, useEffect } from "react";
import { approvalApi, ApprovalItem, ApprovalStats } from "../../lib/api/approvals";
import { toast } from "sonner";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { Label } from "../../components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import {
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Filter,
  RefreshCw,
  Plus,
  ShieldCheck,
  Percent,
  Calendar,
  Package,
  Users,
  BellRing,
  AlertTriangle,
  FileCheck,
  Check,
  X,
  Loader2,
  Building2,
  TrendingUp,
  Inbox
} from "lucide-react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

const TYPE_CONFIG: Record<string, { label: string; color: string; icon: any }> = {
  DISCOUNT: {
    label: "Order Discount",
    color: "bg-amber-500/10 text-amber-600 border-amber-500/20",
    icon: Percent,
  },
  CANCELLATION: {
    label: "Order Cancellation",
    color: "bg-red-500/10 text-red-600 border-red-500/20",
    icon: XCircle,
  },
  BANQUET_APPROVAL: {
    label: "Banquet Booking",
    color: "bg-purple-500/10 text-purple-600 border-purple-500/20",
    icon: Calendar,
  },
  ROOM_DISCOUNT: {
    label: "Room Discount",
    color: "bg-indigo-500/10 text-indigo-600 border-indigo-500/20",
    icon: Building2,
  },
  SERVICE_REQUEST: {
    label: "Service Request",
    color: "bg-blue-500/10 text-blue-600 border-blue-500/20",
    icon: BellRing,
  },
  STOCK_ADJUSTMENT: {
    label: "Stock Adjustment",
    color: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
    icon: Package,
  },
  USER_APPROVAL: {
    label: "User Registration",
    color: "bg-pink-500/10 text-pink-600 border-pink-500/20",
    icon: Users,
  },
  OTHER: {
    label: "General Request",
    color: "bg-slate-500/10 text-slate-600 border-slate-500/20",
    icon: FileCheck,
  },
};

export default function ApprovalsPage() {
  const [approvals, setApprovals] = useState<ApprovalItem[]>([]);
  const [stats, setStats] = useState<ApprovalStats>({
    totalPending: 0,
    approvedToday: 0,
    rejectedToday: 0,
    totalRequests: 0,
  });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"PENDING" | "HISTORY">("PENDING");
  const [selectedType, setSelectedType] = useState<string>("ALL");

  // Modal Dialogs State
  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [selectedApproval, setSelectedApproval] = useState<ApprovalItem | null>(null);
  const [actionType, setActionType] = useState<"APPROVE" | "REJECT">("APPROVE");
  const [responseNote, setResponseNote] = useState("");
  const [submittingAction, setSubmittingAction] = useState(false);

  // New Request Modal State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState("DISCOUNT");
  const [newRequestedBy, setNewRequestedBy] = useState("");
  const [newDetails, setNewDetails] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [creatingRequest, setCreatingRequest] = useState(false);

  useEffect(() => {
    fetchData();
  }, [activeTab, selectedType]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const statusFilter = activeTab === "PENDING" ? "PENDING" : "ALL";
      const [data, statsData] = await Promise.all([
        approvalApi.getApprovals(statusFilter, selectedType),
        approvalApi.getStats(),
      ]);

      if (activeTab === "HISTORY") {
        setApprovals(data.filter((item) => item.status !== "PENDING"));
      } else {
        setApprovals(data.filter((item) => item.status === "PENDING"));
      }

      setStats(statsData);
    } catch (error) {
      console.error("Error fetching approvals:", error);
      toast.error("Failed to load approvals list");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenActionModal = (approval: ApprovalItem, type: "APPROVE" | "REJECT") => {
    setSelectedApproval(approval);
    setActionType(type);
    setResponseNote("");
    setActionModalOpen(true);
  };

  const handleConfirmAction = async () => {
    if (!selectedApproval) return;
    try {
      setSubmittingAction(true);
      if (actionType === "APPROVE") {
        await approvalApi.approveRequest(selectedApproval.id, responseNote);
        toast.success(`Approval granted: "${selectedApproval.title}" has been allowed!`);
      } else {
        await approvalApi.rejectRequest(selectedApproval.id, responseNote);
        toast.info(`Request rejected: "${selectedApproval.title}"`);
      }
      setActionModalOpen(false);
      fetchData();
    } catch (error: any) {
      console.error("Action error:", error);
      toast.error(error.response?.data?.message || "Action failed");
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newRequestedBy || !newDetails) {
      toast.error("Please fill in Title, Requester, and Details.");
      return;
    }

    try {
      setCreatingRequest(true);
      await approvalApi.createApproval({
        title: newTitle,
        type: newType,
        requestedBy: newRequestedBy,
        details: newDetails,
        amount: newAmount ? parseFloat(newAmount) : undefined,
      });

      toast.success("New approval request created successfully!");
      setCreateModalOpen(false);
      setNewTitle("");
      setNewRequestedBy("");
      setNewDetails("");
      setNewAmount("");
      fetchData();
    } catch (error: any) {
      console.error("Error creating approval:", error);
      toast.error(error.response?.data?.message || "Failed to create approval request");
    } finally {
      setCreatingRequest(false);
    }
  };

  const filteredApprovals = approvals.filter((item) => {
    const query = searchQuery.toLowerCase();
    return (
      item.title.toLowerCase().includes(query) ||
      item.requestedBy.toLowerCase().includes(query) ||
      item.details.toLowerCase().includes(query) ||
      (item.amount && item.amount.toString().includes(query))
    );
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Top Header Card */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-primary/10 via-primary/5 to-accent/20 p-6 rounded-2xl border border-primary/20 shadow-sm">
          <div>
            <h1 className="text-2xl font-extrabold flex items-center gap-2 text-foreground">
              <ShieldCheck className="h-7 w-7 text-primary" />
              Admin Approvals & Authorizations
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Review and authorize pending discount requests, order cancellations, room upgrades, and operational approvals.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => setCreateModalOpen(true)}
              className="rounded-xl font-bold bg-primary hover:bg-primary/90 shadow-md flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              New Approval Request
            </Button>
            <Button
              onClick={fetchData}
              variant="outline"
              className="rounded-xl flex items-center gap-2 border-primary/30"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-gradient-to-br from-amber-500/10 to-amber-600/5 border-amber-500/20 shadow-sm">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-amber-600 mb-1">Pending Approvals</p>
                <p className="text-3xl font-extrabold text-amber-700 dark:text-amber-400">
                  {stats.totalPending}
                </p>
              </div>
              <div className="p-3 bg-amber-500/20 text-amber-600 rounded-xl">
                <Clock className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-emerald-500/10 to-emerald-600/5 border-emerald-500/20 shadow-sm">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-emerald-600 mb-1">Approved Today</p>
                <p className="text-3xl font-extrabold text-emerald-700 dark:text-emerald-400">
                  {stats.approvedToday}
                </p>
              </div>
              <div className="p-3 bg-emerald-500/20 text-emerald-600 rounded-xl">
                <CheckCircle2 className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-red-500/10 to-red-600/5 border-red-500/20 shadow-sm">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-red-600 mb-1">Rejected Today</p>
                <p className="text-3xl font-extrabold text-red-700 dark:text-red-400">
                  {stats.rejectedToday}
                </p>
              </div>
              <div className="p-3 bg-red-500/20 text-red-600 rounded-xl">
                <XCircle className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-indigo-500/10 to-indigo-600/5 border-indigo-500/20 shadow-sm">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-indigo-600 mb-1">Total System Requests</p>
                <p className="text-3xl font-extrabold text-indigo-700 dark:text-indigo-400">
                  {stats.totalRequests}
                </p>
              </div>
              <div className="p-3 bg-indigo-500/20 text-indigo-600 rounded-xl">
                <TrendingUp className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tab Selection & Filtering Controls */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-card p-4 rounded-2xl border shadow-sm">
          <div className="flex gap-2 bg-muted p-1 rounded-xl">
            <Button
              variant={activeTab === "PENDING" ? "default" : "ghost"}
              className="rounded-lg font-bold"
              onClick={() => setActiveTab("PENDING")}
            >
              <Clock className="h-4 w-4 mr-2" />
              Active Pending ({stats.totalPending})
            </Button>
            <Button
              variant={activeTab === "HISTORY" ? "default" : "ghost"}
              className="rounded-lg font-bold"
              onClick={() => setActiveTab("HISTORY")}
            >
              <FileCheck className="h-4 w-4 mr-2" />
              Approved / History
            </Button>
          </div>

          <div className="flex flex-1 sm:flex-initial gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search approvals..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 rounded-xl"
              />
            </div>

            <Select value={selectedType} onValueChange={setSelectedType}>
              <SelectTrigger className="w-44 rounded-xl">
                <Filter className="h-4 w-4 mr-2 text-muted-foreground" />
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Types</SelectItem>
                <SelectItem value="DISCOUNT">Order Discount</SelectItem>
                <SelectItem value="CANCELLATION">Order Cancellation</SelectItem>
                <SelectItem value="BANQUET_APPROVAL">Banquet Booking</SelectItem>
                <SelectItem value="ROOM_DISCOUNT">Room Discount</SelectItem>
                <SelectItem value="SERVICE_REQUEST">Service Request</SelectItem>
                <SelectItem value="STOCK_ADJUSTMENT">Stock Adjustment</SelectItem>
                <SelectItem value="USER_APPROVAL">User Registration</SelectItem>
                <SelectItem value="OTHER">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Approvals List View */}
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
        ) : filteredApprovals.length === 0 ? (
          <Card className="border border-dashed p-12 text-center bg-card/50 rounded-2xl">
            <Inbox className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" />
            <h3 className="text-lg font-bold text-foreground mb-1">
              {activeTab === "PENDING" ? "No Pending Approvals" : "No Approval History"}
            </h3>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto">
              {activeTab === "PENDING"
                ? "All approval requests have been processed! Once an admin allows or rejects a request, it moves to the History tab."
                : "No past approval history matches your filters."}
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <AnimatePresence>
              {filteredApprovals.map((item) => {
                const config = TYPE_CONFIG[item.type] || TYPE_CONFIG.OTHER;
                const IconComponent = config.icon;

                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Card className="hover:shadow-lg transition-all border bg-card rounded-2xl overflow-hidden relative">
                      <CardHeader className="pb-3 border-b bg-muted/20">
                        <div className="flex justify-between items-start gap-2">
                          <Badge className={`${config.color} border flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg`}>
                            <IconComponent className="h-3.5 w-3.5" />
                            {config.label}
                          </Badge>

                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                            <Clock className="h-3.5 w-3.5" />
                            {format(new Date(item.createdAt), "MMM d, h:mm a")}
                          </div>
                        </div>
                        <CardTitle className="text-base font-bold mt-2 text-foreground">
                          {item.title}
                        </CardTitle>
                      </CardHeader>

                      <CardContent className="pt-4 pb-4 space-y-3">
                        <p className="text-sm text-foreground/80 leading-relaxed font-normal bg-muted/30 p-3 rounded-xl border border-border/50">
                          {item.details}
                        </p>

                        <div className="flex flex-wrap justify-between items-center text-xs text-muted-foreground pt-1 gap-2">
                          <div>
                            <span className="font-semibold text-foreground/70">Requested by: </span>
                            <span className="font-bold text-foreground">{item.requestedBy}</span>
                          </div>

                          {item.amount !== null && item.amount !== undefined && (
                            <div className="bg-primary/10 text-primary px-2.5 py-1 rounded-lg font-extrabold text-sm">
                              ₹{Number(item.amount).toLocaleString("en-IN")}
                            </div>
                          )}
                        </div>

                        {item.status !== "PENDING" && (
                          <div className="border-t pt-3 mt-2 text-xs space-y-1 bg-accent/20 p-2.5 rounded-xl">
                            <div className="flex justify-between items-center">
                              <span className="font-semibold">Status:</span>
                              <Badge
                                variant={item.status === "APPROVED" ? "default" : "destructive"}
                                className="font-bold text-[10px]"
                              >
                                {item.status === "APPROVED" ? "ALLOWED / APPROVED" : "REJECTED"}
                              </Badge>
                            </div>
                            {item.approvedByName && (
                              <div className="flex justify-between text-muted-foreground">
                                <span>Action By:</span>
                                <span className="font-medium text-foreground">{item.approvedByName}</span>
                              </div>
                            )}
                            {item.responseNote && (
                              <div className="text-muted-foreground italic text-[11px] mt-1">
                                "{item.responseNote}"
                              </div>
                            )}
                          </div>
                        )}
                      </CardContent>

                      {item.status === "PENDING" && (
                        <div className="p-3 bg-muted/40 border-t flex gap-2">
                          <Button
                            onClick={() => handleOpenActionModal(item, "APPROVE")}
                            size="sm"
                            className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold gap-1 shadow-sm"
                          >
                            <Check className="h-4 w-4" />
                            Allow / Approve
                          </Button>
                          <Button
                            onClick={() => handleOpenActionModal(item, "REJECT")}
                            size="sm"
                            variant="outline"
                            className="flex-1 rounded-xl border-red-200 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 font-bold gap-1"
                          >
                            <X className="h-4 w-4" />
                            Reject
                          </Button>
                        </div>
                      )}
                    </Card>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}

        {/* Action Confirmation Modal */}
        <Dialog open={actionModalOpen} onOpenChange={setActionModalOpen}>
          <DialogContent className="rounded-2xl max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {actionType === "APPROVE" ? (
                  <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                ) : (
                  <XCircle className="h-6 w-6 text-red-500" />
                )}
                {actionType === "APPROVE" ? "Allow Approval Request" : "Reject Approval Request"}
              </DialogTitle>
              <DialogDescription>
                {actionType === "APPROVE"
                  ? `Are you sure you want to approve "${selectedApproval?.title}"? Once allowed, it will be marked complete and disappear from pending approvals.`
                  : `Are you sure you want to reject "${selectedApproval?.title}"?`}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-2">
              <Label className="text-sm font-semibold">Response Note / Admin Note (Optional)</Label>
              <Input
                placeholder={actionType === "APPROVE" ? "e.g. Approved by Admin" : "e.g. Exceeds max discount policy"}
                value={responseNote}
                onChange={(e) => setResponseNote(e.target.value)}
                className="rounded-xl"
              />
            </div>

            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setActionModalOpen(false)} className="rounded-xl">
                Cancel
              </Button>
              <Button
                onClick={handleConfirmAction}
                disabled={submittingAction}
                className={
                  actionType === "APPROVE"
                    ? "rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                    : "rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold"
                }
              >
                {submittingAction ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : actionType === "APPROVE" ? (
                  "Allow & Approve"
                ) : (
                  "Reject"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Create Approval Modal */}
        <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
          <DialogContent className="rounded-2xl max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-primary" />
                Create New Approval Request
              </DialogTitle>
              <DialogDescription>
                Log a request requiring admin review and approval.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreateRequest} className="space-y-4 py-2">
              <div>
                <Label className="text-sm font-semibold mb-1 block">Title *</Label>
                <Input
                  placeholder="e.g. VIP Special 20% Discount Authorization"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="rounded-xl"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-sm font-semibold mb-1 block">Approval Type</Label>
                  <Select value={newType} onValueChange={setNewType}>
                    <SelectTrigger className="rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DISCOUNT">Order Discount</SelectItem>
                      <SelectItem value="CANCELLATION">Order Cancellation</SelectItem>
                      <SelectItem value="BANQUET_APPROVAL">Banquet Booking</SelectItem>
                      <SelectItem value="ROOM_DISCOUNT">Room Discount</SelectItem>
                      <SelectItem value="SERVICE_REQUEST">Service Request</SelectItem>
                      <SelectItem value="STOCK_ADJUSTMENT">Stock Adjustment</SelectItem>
                      <SelectItem value="USER_APPROVAL">User Registration</SelectItem>
                      <SelectItem value="OTHER">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-sm font-semibold mb-1 block">Requested By *</Label>
                  <Input
                    placeholder="e.g. Cashier / Manager Name"
                    value={newRequestedBy}
                    onChange={(e) => setNewRequestedBy(e.target.value)}
                    className="rounded-xl"
                    required
                  />
                </div>
              </div>

              <div>
                <Label className="text-sm font-semibold mb-1 block">Amount / Impact (Optional ₹)</Label>
                <Input
                  type="number"
                  placeholder="e.g. 500"
                  value={newAmount}
                  onChange={(e) => setNewAmount(e.target.value)}
                  className="rounded-xl"
                />
              </div>

              <div>
                <Label className="text-sm font-semibold mb-1 block">Details / Reason *</Label>
                <Input
                  placeholder="Provide context for admin evaluation..."
                  value={newDetails}
                  onChange={(e) => setNewDetails(e.target.value)}
                  className="rounded-xl"
                  required
                />
              </div>

              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" onClick={() => setCreateModalOpen(false)} className="rounded-xl">
                  Cancel
                </Button>
                <Button type="submit" disabled={creatingRequest} className="rounded-xl font-bold bg-primary">
                  {creatingRequest ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit Request"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
