import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertTriangle, Clock, Package, CheckCircle, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

interface FoodExpiryAlert {
  id: number;
  alertType: 'EXPIRING_SOON' | 'EXPIRED' | 'LOW_STOCK';
  message: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  isActive: boolean;
  createdAt: string;
  item: {
    id: number;
    name: string;
    category: { name: string; };
  };
}

const FoodExpiryPage: React.FC = () => {
  const [alerts, setAlerts] = useState<FoodExpiryAlert[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAlerts = async () => {
    try {
      const response = await fetch('/api/food-expiry/alerts', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setAlerts(data);
      } else {
        toast.error('Failed to fetch alerts');
      }
    } catch (error) {
      toast.error('Error fetching alerts');
    }
  };

  const resolveAlert = async (alertId: number) => {
    try {
      const response = await fetch(`/api/food-expiry/alerts/${alertId}/resolve`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        toast.success('Alert resolved successfully');
        await fetchAlerts();
      } else {
        toast.error('Failed to resolve alert');
      }
    } catch (error) {
      toast.error('Error resolving alert');
    }
  };

  useEffect(() => {
    fetchAlerts().finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Food Expiry Management</h1>
        <Button onClick={fetchAlerts} className="flex items-center gap-2">
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      <Tabs defaultValue="all" className="space-y-4">
        <TabsList>
          <TabsTrigger value="all">All Alerts ({alerts.length})</TabsTrigger>
          <TabsTrigger value="critical">Critical ({alerts.filter(a => a.priority === 'CRITICAL').length})</TabsTrigger>
          <TabsTrigger value="expiring">Expiring Soon ({alerts.filter(a => a.alertType === 'EXPIRING_SOON').length})</TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          <AlertsList alerts={alerts} onResolve={resolveAlert} />
        </TabsContent>

        <TabsContent value="critical">
          <AlertsList alerts={alerts.filter(a => a.priority === 'CRITICAL')} onResolve={resolveAlert} />
        </TabsContent>

        <TabsContent value="expiring">
          <AlertsList alerts={alerts.filter(a => a.alertType === 'EXPIRING_SOON')} onResolve={resolveAlert} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

interface AlertsListProps {
  alerts: FoodExpiryAlert[];
  onResolve: (alertId: number) => void;
}

const AlertsList: React.FC<AlertsListProps> = ({ alerts, onResolve }) => {
  if (alerts.length === 0) {
    return (
      <Alert>
        <CheckCircle className="h-4 w-4" />
        <AlertDescription>No alerts found in this category.</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-3">
      {alerts.map((alert) => (
        <Card key={alert.id} className="border-l-4 border-l-red-500">
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3 flex-1">
                <div className="mt-1">
                  {alert.alertType === 'EXPIRING_SOON' && <Clock className="h-4 w-4 text-orange-600" />}
                  {alert.alertType === 'EXPIRED' && <AlertTriangle className="h-4 w-4 text-red-600" />}
                  {alert.alertType === 'LOW_STOCK' && <Package className="h-4 w-4 text-blue-600" />}
                </div>
                
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="font-semibold">{alert.item.name}</h3>
                    <Badge variant="secondary" className="text-xs">
                      {alert.item.category.name}
                    </Badge>
                  </div>
                  
                  <p className="text-sm text-muted-foreground mb-2">
                    {alert.message}
                  </p>
                  
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>Created: {new Date(alert.createdAt).toLocaleString()}</span>
                    <Badge className={`${
                      alert.priority === 'CRITICAL' ? 'bg-red-500' :
                      alert.priority === 'HIGH' ? 'bg-orange-500' :
                      alert.priority === 'MEDIUM' ? 'bg-yellow-500' : 'bg-blue-500'
                    } text-white`}>
                      {alert.priority}
                    </Badge>
                  </div>
                </div>
              </div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => onResolve(alert.id)}
                className="ml-4"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Resolve
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default FoodExpiryPage;
