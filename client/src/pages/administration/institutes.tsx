import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { USER_ROLES } from "@/lib/constants";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Building, MoreVertical, Pencil, Trash2, Users } from "lucide-react";

// Define Institute type based on the schema
interface Institute {
  id: number;
  name: string;
  code: string;
  logoUrl?: string;
  subdomain: string;
  address?: string;
  contactEmail: string;
  contactPhone?: string;
  createdAt: string;
  updatedAt: string;
  settings?: {
    headerText?: string;
    footerText?: string;
    primaryColor?: string;
    secondaryColor?: string;
    watermarkText?: string;
    examNameTemplate?: string;
  };
}

const instituteFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  code: z.string().min(2, "Code must be at least 2 characters"),
  logoUrl: z.string().optional(),
  subdomain: z.string().min(2, "Subdomain must be at least 2 characters"),
  address: z.string().optional(),
  contactEmail: z.string().email("Invalid email address"),
  contactPhone: z.string().optional(),
  settings: z.object({
    headerText: z.string().optional(),
    footerText: z.string().optional(),
    primaryColor: z.string().optional(),
    secondaryColor: z.string().optional(),
    watermarkText: z.string().optional(),
    examNameTemplate: z.string().optional(),
  }).optional(),
});

type InstituteFormValues = z.infer<typeof instituteFormSchema>;

export default function InstitutesAdministration() {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedInstitute, setSelectedInstitute] = useState<Institute | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const form = useForm<InstituteFormValues>({
    resolver: zodResolver(instituteFormSchema),
    defaultValues: {
      name: "",
      code: "",
      subdomain: "",
      contactEmail: "",
      logoUrl: "",
      address: "",
      contactPhone: "",
      settings: {
        headerText: "",
        footerText: "",
        primaryColor: "#3b82f6",
        secondaryColor: "#f3f4f6",
        watermarkText: "",
        examNameTemplate: "{subject} - {term} Examination",
      },
    },
  });

  useEffect(() => {
    const fetchInstitutes = async () => {
      try {
        setIsLoading(true);
        const res = await apiRequest("GET", "/api/institutes");
        const data = await res.json();
        setInstitutes(data.institutes);
      } catch (error) {
        console.error("Error fetching institutes:", error);
        toast({
          title: "Error",
          description: "Failed to load institutes. Please try again.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (currentUser?.role === USER_ROLES.SUPER_ADMIN) {
      fetchInstitutes();
    } else {
      navigate("/"); // Redirect non-super admins
    }
  }, [currentUser, toast, navigate]);

  const handleAddInstitute = async (values: InstituteFormValues) => {
    try {
      const res = await apiRequest("POST", "/api/institutes", values);
      const newInstitute = await res.json();
      
      setInstitutes((prevInstitutes) => [...prevInstitutes, newInstitute.institute]);
      setIsAddDialogOpen(false);
      form.reset();
      
      toast({
        title: "Success",
        description: `${newInstitute.institute.name} has been added successfully.`,
      });
    } catch (error: any) {
      console.error("Error adding institute:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to add institute. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleEditInstitute = async (values: InstituteFormValues) => {
    if (!selectedInstitute) return;
    
    try {
      const res = await apiRequest("PATCH", `/api/institutes/${selectedInstitute.id}`, values);
      const updatedInstitute = await res.json();
      
      setInstitutes((prevInstitutes) => 
        prevInstitutes.map((institute) => 
          institute.id === selectedInstitute.id ? { ...institute, ...updatedInstitute.institute } : institute
        )
      );
      
      setIsEditDialogOpen(false);
      setSelectedInstitute(null);
      
      toast({
        title: "Success",
        description: `${updatedInstitute.institute.name} has been updated.`,
      });
    } catch (error: any) {
      console.error("Error updating institute:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to update institute. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteInstitute = async () => {
    if (!selectedInstitute) return;
    
    try {
      await apiRequest("DELETE", `/api/institutes/${selectedInstitute.id}`);
      
      setInstitutes((prevInstitutes) => prevInstitutes.filter((institute) => institute.id !== selectedInstitute.id));
      setIsDeleteDialogOpen(false);
      setSelectedInstitute(null);
      
      toast({
        title: "Success",
        description: `${selectedInstitute.name} has been deleted.`,
      });
    } catch (error: any) {
      console.error("Error deleting institute:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete institute. Please try again.",
        variant: "destructive",
      });
    }
  };

  const openEditDialog = (institute: Institute) => {
    setSelectedInstitute(institute);
    form.reset({
      name: institute.name,
      code: institute.code,
      logoUrl: institute.logoUrl,
      subdomain: institute.subdomain,
      address: institute.address,
      contactEmail: institute.contactEmail,
      contactPhone: institute.contactPhone,
      settings: institute.settings || {
        headerText: "",
        footerText: "",
        primaryColor: "#3b82f6",
        secondaryColor: "#f3f4f6",
        watermarkText: "",
        examNameTemplate: "{subject} - {term} Examination",
      },
    });
    setIsEditDialogOpen(true);
  };

  const openDeleteDialog = (institute: Institute) => {
    setSelectedInstitute(institute);
    setIsDeleteDialogOpen(true);
  };

  // Only super admins can access this page
  if (currentUser?.role !== USER_ROLES.SUPER_ADMIN) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="text-center">
            <h1 className="text-2xl font-bold">Access Denied</h1>
            <p className="mt-2">You do not have permission to access this page.</p>
            <Button className="mt-4" onClick={() => navigate("/")}>
              Return to Dashboard
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Institute Management</h1>
            <p className="text-muted-foreground mt-1">
              Manage educational institutions in the system
            </p>
          </div>
          <Button onClick={() => {
            form.reset();
            setIsAddDialogOpen(true);
          }}>
            <Building className="h-4 w-4 mr-2" />
            Add Institute
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Institutes</CardTitle>
            <CardDescription>
              View and manage educational institutions
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-4">Loading institutes...</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Subdomain</TableHead>
                    <TableHead>Contact Email</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {institutes.length > 0 ? (
                    institutes.map((institute) => (
                      <TableRow key={institute.id}>
                        <TableCell className="font-medium">{institute.name}</TableCell>
                        <TableCell>{institute.code}</TableCell>
                        <TableCell>{institute.subdomain}</TableCell>
                        <TableCell>{institute.contactEmail}</TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => openEditDialog(institute)}>
                                <Pencil className="h-4 w-4 mr-2" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => openDeleteDialog(institute)}
                                className="text-red-600"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center">
                        No institutes found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Add Institute Dialog */}
        <Dialog 
          open={isAddDialogOpen} 
          onOpenChange={(open) => {
            if (!open) {
              form.reset({
                name: "",
                code: "",
                subdomain: "",
                contactEmail: "",
                logoUrl: "",
                address: "",
                contactPhone: "",
                settings: {
                  headerText: "",
                  footerText: "",
                  primaryColor: "#3b82f6",
                  secondaryColor: "#f3f4f6",
                  watermarkText: "",
                  examNameTemplate: "{subject} - {term} Examination",
                }
              });
            }
            setIsAddDialogOpen(open);
          }}
        >
          <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Institute</DialogTitle>
              <DialogDescription>
                Create a new educational institution in the system.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleAddInstitute)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Institute Name</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Example University" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Institute Code</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="EXU" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="subdomain"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subdomain</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="example" />
                      </FormControl>
                      <FormDescription>
                        This will be used for URL access: example.domain.com
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="logoUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Logo URL</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="https://example.com/logo.png" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="contactEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Email</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="contact@example.edu" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="contactPhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Phone</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="+1 234 567 8900" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Address</FormLabel>
                      <FormControl>
                        <Textarea {...field} placeholder="123 Education St, City, Country" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit">Add Institute</Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Edit Institute Dialog */}
        <Dialog 
          open={isEditDialogOpen} 
          onOpenChange={(open) => {
            if (!open) {
              form.reset({
                name: "",
                code: "",
                subdomain: "",
                contactEmail: "",
                logoUrl: "",
                address: "",
                contactPhone: "",
                settings: {
                  headerText: "",
                  footerText: "",
                  primaryColor: "#3b82f6",
                  secondaryColor: "#f3f4f6",
                  watermarkText: "",
                  examNameTemplate: "{subject} - {term} Examination",
                }
              });
              setSelectedInstitute(null);
            }
            setIsEditDialogOpen(open);
          }}
        >
          <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Institute</DialogTitle>
              <DialogDescription>
                Update institute information and settings.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleEditInstitute)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Institute Name</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Institute Code</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="subdomain"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subdomain</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormDescription>
                        This will be used for URL access: example.domain.com
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="logoUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Logo URL</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="contactEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Email</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="contactPhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Phone</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Address</FormLabel>
                      <FormControl>
                        <Textarea {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit">Update Institute</Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Delete Institute Confirmation Dialog */}
        <Dialog 
          open={isDeleteDialogOpen} 
          onOpenChange={(open) => {
            if (!open) {
              setSelectedInstitute(null);
            }
            setIsDeleteDialogOpen(open);
          }}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Confirm Deletion</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete {selectedInstitute?.name}? This action cannot be undone and will delete all associated data including users, questions, and papers.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleDeleteInstitute}>
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}