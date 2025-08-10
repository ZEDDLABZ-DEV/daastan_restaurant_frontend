import { useState, useEffect } from "react";
import { useAuth } from "../../lib/AuthContext";
import { authApi } from "../../lib/api/user";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/card";
import { Button } from "../ui/button";
  import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Badge } from "../ui/badge";
import { 
  Percent, 
  User, 
  AlertCircle, 
  CheckCircle, 
  Loader2,
  Shield,
  ShoppingCart
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";

interface DiscountInfo {
  role: number;
  roleName: string;
  discountLimit: number;
  description: string;
}

export function DiscountManager() {
  const { userRole } = useAuth();
  const [discountInfo, setDiscountInfo] = useState<DiscountInfo | null>(null);
  const [discountPercentage, setDiscountPercentage] = useState<number>(0);
  const [recipientName, setRecipientName] = useState<string>("");
  const [isValidating, setIsValidating] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [validationResult, setValidationResult] = useState<any>(null);

  useEffect(() => {
    if (userRole !== null) {
      fetchDiscountLimit();
    }
  }, [userRole]);

  const fetchDiscountLimit = async () => {
    try {
      const response = await authApi.getDiscountLimit(userRole!);
      setDiscountInfo(response);
    } catch (error) {
      console.error("Error fetching discount limit:", error);
      toast.error("Failed to load discount information");
    }
  };

  const validateDiscount = async () => {
    if (!recipientName.trim()) {
      toast.error("Please enter recipient name");
      return;
    }

    if (discountPercentage <= 0) {
      toast.error("Please enter a valid discount percentage");
      return;
    }

    try {
      setIsValidating(true);
      // Note: This would need the current user's ID from auth context
      const response = await authApi.validateDiscount(
        1, // This should come from auth context
        discountPercentage,
        recipientName
      );
      setValidationResult(response);
      setShowDialog(true);
    } catch (error) {
      console.error("Error validating discount:", error);
      toast.error("Failed to validate discount");
    } finally {
      setIsValidating(false);
    }
  };

  const getRoleIcon = (roleName: string) => {
    switch (roleName) {
      case 'admin':
        return <Shield className="h-4 w-4" />;
      case 'pos-cashier':
      case 'pos-supervisor':
      case 'pos-manager':
      case 'pos-admin':
        return <ShoppingCart className="h-4 w-4" />;
      default:
        return <User className="h-4 w-4" />;
    }
  };

  const getRoleColor = (roleName: string) => {
    switch (roleName) {
      case 'admin':
        return "bg-red-100 text-red-800 border-red-200";
      case 'pos-cashier':
        return "bg-green-100 text-green-800 border-green-200";
      case 'pos-supervisor':
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case 'pos-manager':
        return "bg-indigo-100 text-indigo-800 border-indigo-200";
      case 'pos-admin':
        return "bg-purple-100 text-purple-800 border-purple-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  if (!discountInfo) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Percent className="h-5 w-5" />
            Discount Management
          </CardTitle>
          <CardDescription>Loading discount information...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center items-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Percent className="h-5 w-5" />
            Discount Management
          </CardTitle>
          <CardDescription>
            Apply discounts with role-based limits and recipient tracking
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Role Information */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3">
              {getRoleIcon(discountInfo.roleName)}
              <div>
                <p className="font-medium">
                  {discountInfo.roleName.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </p>
                <p className="text-sm text-gray-500">{discountInfo.description}</p>
              </div>
            </div>
            <Badge className={getRoleColor(discountInfo.roleName)}>
              Max: {discountInfo.discountLimit}%
            </Badge>
          </div>

          {/* Discount Form */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="discount-percentage">Discount Percentage (%)</Label>
                <Input
                  id="discount-percentage"
                  type="number"
                  min="0"
                  max={discountInfo.discountLimit}
                  value={discountPercentage}
                  onChange={(e) => setDiscountPercentage(Number(e.target.value))}
                  placeholder="Enter discount percentage"
                />
                <p className="text-xs text-gray-500">
                  Maximum allowed: {discountInfo.discountLimit}%
                </p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="recipient-name">Recipient Name</Label>
                <Input
                  id="recipient-name"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Enter recipient name"
                />
                <p className="text-xs text-gray-500">
                  Required for discount tracking
                </p>
              </div>
            </div>

            {/* Validation Status */}
            {discountPercentage > discountInfo.discountLimit && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <p className="text-sm text-red-700">
                  Discount percentage exceeds your limit of {discountInfo.discountLimit}%
                </p>
              </div>
            )}

            {discountPercentage > 0 && discountPercentage <= discountInfo.discountLimit && (
              <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <p className="text-sm text-green-700">
                  Discount is within your authorized limit
                </p>
              </div>
            )}

            <Button
              onClick={validateDiscount}
              disabled={isValidating || discountPercentage <= 0 || discountPercentage > discountInfo.discountLimit || !recipientName.trim()}
              className="w-full"
            >
              {isValidating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Validating...
                </>
              ) : (
                <>
                  <Percent className="h-4 w-4 mr-2" />
                  Apply Discount
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Validation Result Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Discount Validation Result</DialogTitle>
            <DialogDescription>
              {validationResult?.isValid 
                ? "Discount has been successfully applied and logged."
                : "Discount validation failed."
              }
            </DialogDescription>
          </DialogHeader>
          
          {validationResult && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-medium">Status:</p>
                  <Badge variant={validationResult.isValid ? "default" : "destructive"}>
                    {validationResult.isValid ? "Approved" : "Rejected"}
                  </Badge>
                </div>
                <div>
                  <p className="font-medium">Applied Discount:</p>
                  <p>{validationResult.appliedDiscount}%</p>
                </div>
                <div>
                  <p className="font-medium">Recipient:</p>
                  <p>{validationResult.recipientName}</p>
                </div>
                <div>
                  <p className="font-medium">Applied By:</p>
                  <p>{validationResult.appliedBy}</p>
                </div>
                <div>
                  <p className="font-medium">Role:</p>
                  <p>{validationResult.role}</p>
                </div>
                <div>
                  <p className="font-medium">Limit:</p>
                  <p>{validationResult.discountLimit}%</p>
                </div>
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button onClick={() => setShowDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}