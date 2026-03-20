import { useState, useEffect } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "../ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "../ui/form";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import { Table } from "../../lib/api/tables";
import { Menu } from "../../lib/api/menus";

// Schema for form validation
const tableFormSchema = z.object({
  tableNumber: z.coerce.number().min(1, "Table number must be at least 1"),
  location: z.string().optional(),
  menuIds: z.array(z.number()).min(1, "At least one menu is required"),
});

type TableFormValues = z.infer<typeof tableFormSchema>;

interface TableDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (formValues: TableFormValues) => Promise<void>;
  table?: Table;
  menus: Menu[];
}

export default function TableDialog({
  open,
  onOpenChange,
  onSubmit,
  table,
  menus,
}: TableDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Get initial menu IDs from table (support both old menuId and new menus array)
  const getInitialMenuIds = (): number[] => {
    if (!table) return [];
    
    // Check if table has menus array (new schema)
    if (table.menus && Array.isArray(table.menus) && table.menus.length > 0) {
      return table.menus.map((m: any) => typeof m === 'object' ? m.id : m);
    }
    
    // Fallback to old menuId (backward compatibility)
    if (table.menuId) {
      return [table.menuId];
    }
    
    return [];
  };

  // Default form values
  const defaultValues = {
    tableNumber: table?.tableNumber || 1,
    location: table?.location || "",
    menuIds: getInitialMenuIds(),
  };

  const form = useForm<TableFormValues>({
    resolver: zodResolver(tableFormSchema),
    defaultValues,
  });

  // Reset the form when the dialog opens or table changes
  useEffect(() => {
    if (open) {
      form.reset({
        tableNumber: table?.tableNumber || 1,
        location: table?.location || "",
        menuIds: getInitialMenuIds(),
      });
    }
  }, [open, table, form]);

  async function handleSubmit(values: TableFormValues) {
    setIsSubmitting(true);
    try {
      await onSubmit(values);
      onOpenChange(false);
    } catch (error) {
      console.error("Error submitting table form:", error);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{table ? "Edit Table" : "Add New Table"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="tableNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Table Number</FormLabel>
                  <FormControl>
                    <Input type="number" min={1} placeholder="1" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Location (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Patio, Main Hall" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="menuIds"
              render={() => (
                <FormItem>
                  <div className="mb-4">
                    <FormLabel>Menus</FormLabel>
                    <FormDescription>
                      Select one or more menus for this table
                    </FormDescription>
                  </div>
                  <div className="space-y-2 max-h-[200px] overflow-y-auto border rounded-lg p-4">
                    {menus.map((menu) => (
                      <FormField
                        key={menu.id}
                        control={form.control}
                        name="menuIds"
                        render={({ field }) => {
                          return (
                            <FormItem
                              key={menu.id}
                              className="flex flex-row items-start space-x-3 space-y-0"
                            >
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(menu.id)}
                                  onCheckedChange={(checked) => {
                                    return checked
                                      ? field.onChange([...field.value, menu.id])
                                      : field.onChange(
                                          field.value?.filter(
                                            (value) => value !== menu.id
                                          )
                                        )
                                  }}
                                />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer flex-1">
                                {menu.name}
                              </FormLabel>
                            </FormItem>
                          )
                        }}
                      />
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : table ? "Update Table" : "Create Table"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
} 