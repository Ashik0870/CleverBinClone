import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { DataTable } from "@/components/ui/data-table";
import { Checkbox } from "@/components/ui/checkbox";
import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { USER_ROLES } from "@/lib/constants";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Loader2 } from "lucide-react";

interface UsersPageProps {}

// Using const userSchema form to avoid fast refresh issues
const userSchemaForm = z.object({
  name: z.string().min(2, {
    message: "Name must be at least 2 characters.",
  }),
  username: z.string().min(3, {
    message: "Username must be at least 3 characters.",
  }),
  email: z.string().email({
    message: "Please enter a valid email address.",
  }),
  password: z.string().min(6, {
    message: "Password must be at least 6 characters.",
  }),
  instituteId: z.number().optional(),
  role: z.string().refine((val) => {
    return Object.values(USER_ROLES).includes(val as any);
  }, {
    message: "Invalid role",
  }),
  isActive: z.boolean().default(true),
});

export type UserFormValues = z.infer<typeof userSchemaForm>;

export default function UsersPage({}: UsersPageProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [selectedInstitute, setSelectedInstitute] = useState<number | null>(null);
  
  // Fetch institutes (for institute selection dropdown)
  const { data: institutesData, isLoading: isLoadingInstitutes } = useQuery({
    queryKey: ['/api/institutes'],
    queryFn: async () => {
      const res = await fetch('/api/institutes');
      if (!res.ok) throw new Error('Failed to fetch institutes');
      const data = await res.json();
      return data.institutes || [];
    },
    enabled: user?.role === USER_ROLES.SUPER_ADMIN,
  });
  
  // Fetch users data
  const { data: usersData, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/users'],
    queryFn: async () => {
      const res = await fetch('/api/users');
      if (!res.ok) throw new Error('Failed to fetch users');
      const data = await res.json();
      return data.users || [];
    },
  });
  
  // Create user mutation
  const createUserMutation = useMutation({
    mutationFn: async (userData: UserFormValues) => {
      try {
        const res = await apiRequest('POST', '/api/users', userData);
        // The server might not return JSON for successful creations
        if (!res.ok) {
          const errorText = await res.text();
          let errorMessage = 'Failed to create user';
          try {
            const errorData = JSON.parse(errorText);
            errorMessage = errorData.message || errorMessage;
          } catch (e) {
            // If can't parse as JSON, use the error text directly
            if (errorText) errorMessage = errorText;
          }
          throw new Error(errorMessage);
        }
        
        // Try to parse as JSON if there's content, otherwise return empty object
        if (res.headers.get('content-length') === '0') return {};
        return await res.json().catch(() => ({}));
      } catch (error) {
        console.error('Create user error:', error);
        throw error;
      }
    },
    onSuccess: () => {
      setIsAddDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "User created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create user",
        variant: "destructive",
      });
    },
  });
  
  // Update user mutation
  const updateUserMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number, data: Partial<UserFormValues> }) => {
      try {
        // Ensure instituteId is a number (if provided)
        const formattedData = {
          ...data,
          instituteId: data.instituteId !== undefined 
            ? (typeof data.instituteId === 'string' 
                ? parseInt(data.instituteId) 
                : data.instituteId)
            : undefined
        };
        
        console.log('Sending update data:', formattedData);
        
        const res = await apiRequest('PATCH', `/api/users/${id}`, formattedData);
        // The server might not return JSON for successful updates
        if (!res.ok) {
          const errorText = await res.text();
          let errorMessage = 'Failed to update user';
          try {
            const errorData = JSON.parse(errorText);
            errorMessage = errorData.message || errorMessage;
          } catch (e) {
            // If can't parse as JSON, use the error text directly
            if (errorText) errorMessage = errorText;
          }
          throw new Error(errorMessage);
        }
        
        // Try to parse as JSON if there's content, otherwise return empty object
        if (res.headers.get('content-length') === '0') return {};
        return await res.json().catch(() => ({}));
      } catch (error) {
        console.error('Update user error:', error);
        throw error;
      }
    },
    onSuccess: () => {
      setIsEditDialogOpen(false);
      setSelectedUser(null);
      toast({
        title: "Success",
        description: "User updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update user",
        variant: "destructive",
      });
    },
  });

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userSchemaForm),
    defaultValues: {
      name: "",
      username: "",
      email: "",
      password: "",
      role: USER_ROLES.FACULTY,
      isActive: true,
      instituteId: user?.instituteId || undefined,
    },
  });

  const editForm = useForm<UserFormValues>({
    resolver: zodResolver(userSchemaForm.omit({ password: true })),
    defaultValues: {
      name: "",
      username: "",
      email: "",
      role: USER_ROLES.FACULTY,
      isActive: true,
      instituteId: user?.instituteId || undefined,
    },
  });

  const onSubmit = async (data: UserFormValues) => {
    createUserMutation.mutate(data);
  };

  const onEdit = async (data: UserFormValues) => {
    if (!selectedUser) return;
    updateUserMutation.mutate({
      id: selectedUser.id,
      data
    });
  };

  const handleEditClick = (user: any) => {
    setSelectedUser(user);
    // Make sure instituteId is properly parsed to a number
    const instituteId = user.instituteId !== null && user.instituteId !== undefined
      ? Number(user.instituteId)
      : undefined;
    
    console.log('Setting edit form with instituteId:', instituteId, 'from user:', user);
    
    editForm.reset({
      name: user.name,
      username: user.username,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      instituteId: instituteId,
    });
    setIsEditDialogOpen(true);
  };

  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "name",
      header: "Name",
    },
    {
      accessorKey: "username",
      header: "Username",
    },
    {
      accessorKey: "email",
      header: "Email",
    },
    {
      accessorKey: "role",
      header: "Role",
      cell: ({ row }) => {
        const role = row.getValue("role") as string;
        const roleLabels: Record<string, string> = {
          [USER_ROLES.SUPER_ADMIN]: "Super Admin",
          [USER_ROLES.INSTITUTE_ADMIN]: "Institute Admin",
          [USER_ROLES.FACULTY]: "Faculty",
          [USER_ROLES.REVIEWER]: "Reviewer",
          [USER_ROLES.STUDENT]: "Student",
        };
        return <span>{roleLabels[role] || role}</span>;
      },
    },
    {
      accessorKey: "instituteId",
      header: "Institute",
      cell: ({ row }) => {
        const instituteId = row.getValue("instituteId") as number | null;
        if (!instituteId) return <span>N/A</span>;
        
        const institute = institutesData?.find(inst => inst.id === instituteId);
        return <span>{institute?.name || `ID: ${instituteId}`}</span>;
      },
    },
    {
      accessorKey: "isActive",
      header: "Status",
      cell: ({ row }) => {
        const isActive = row.getValue("isActive") as boolean;
        return (
          <Badge variant={isActive ? "default" : "secondary"}>
            {isActive ? "Active" : "Inactive"}
          </Badge>
        );
      },
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const user = row.original;
        return (
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleEditClick(user)}
          >
            Edit
          </Button>
        );
      },
    },
  ];

  return (
    <DashboardLayout>
      <div className="py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-semibold text-neutral-900">
              User Management
            </h1>
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button>Add User</Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Add New User</DialogTitle>
                  <DialogDescription>
                    Create a new user account with appropriate role and
                    permissions.
                  </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                  <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="space-y-8"
                  >
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name</FormLabel>
                          <FormControl>
                            <Input placeholder="John Doe" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Username</FormLabel>
                          <FormControl>
                            <Input placeholder="johndoe" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              placeholder="john.doe@example.com"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Password</FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              placeholder="******"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="role"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Role</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select a role" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {user?.role === USER_ROLES.SUPER_ADMIN && (
                                <SelectItem value={USER_ROLES.SUPER_ADMIN}>Super Admin</SelectItem>
                              )}
                              {(user?.role === USER_ROLES.SUPER_ADMIN || 
                                user?.role === USER_ROLES.INSTITUTE_ADMIN) && (
                                <SelectItem value={USER_ROLES.INSTITUTE_ADMIN}>Institute Admin</SelectItem>
                              )}
                              <SelectItem value={USER_ROLES.FACULTY}>Faculty</SelectItem>
                              <SelectItem value={USER_ROLES.REVIEWER}>Reviewer</SelectItem>
                              <SelectItem value={USER_ROLES.STUDENT}>Student</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    {/* Institute Selection for Super Admins */}
                    {user?.role === USER_ROLES.SUPER_ADMIN && (
                      <FormField
                        control={form.control}
                        name="instituteId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Institute</FormLabel>
                            <Select
                              onValueChange={(value) => field.onChange(Number(value))}
                              value={field.value?.toString()}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select an institute" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {isLoadingInstitutes ? (
                                  <div className="flex items-center justify-center p-2">
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  </div>
                                ) : (
                                  institutesData?.map((institute) => (
                                    <SelectItem
                                      key={institute.id}
                                      value={institute.id.toString()}
                                    >
                                      {institute.name}
                                    </SelectItem>
                                  ))
                                )}
                              </SelectContent>
                            </Select>
                            <FormDescription>
                              Select the institute this user belongs to
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

                    <FormField
                      control={form.control}
                      name="isActive"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>Active</FormLabel>
                            <FormDescription>
                              This user account will be active and able to log in
                            </FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />
                    <Button type="submit" disabled={createUserMutation.isPending}>
                      {createUserMutation.isPending ? "Creating..." : "Create User"}
                    </Button>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Users</CardTitle>
                <CardDescription>
                  Manage all user accounts in the system
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center h-64">
                    <Loader2 className="h-8 w-8 animate-spin text-border" />
                  </div>
                ) : error ? (
                  <div className="flex items-center justify-center h-64">
                    <p className="text-red-500">Error loading users: {error.message}</p>
                  </div>
                ) : (
                  <DataTable columns={columns} data={usersData || []} />
                )}
              </CardContent>
            </Card>
          </div>

          {/* Edit User Dialog */}
          <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Edit User</DialogTitle>
                <DialogDescription>
                  Update user account details and permissions.
                </DialogDescription>
              </DialogHeader>
              <Form {...editForm}>
                <form
                  onSubmit={editForm.handleSubmit(onEdit)}
                  className="space-y-8"
                >
                  <FormField
                    control={editForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Name</FormLabel>
                        <FormControl>
                          <Input placeholder="John Doe" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={editForm.control}
                    name="username"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Username</FormLabel>
                        <FormControl>
                          <Input placeholder="johndoe" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={editForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder="john.doe@example.com"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={editForm.control}
                    name="role"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Role</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a role" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {user?.role === USER_ROLES.SUPER_ADMIN && (
                              <SelectItem value={USER_ROLES.SUPER_ADMIN}>Super Admin</SelectItem>
                            )}
                            {(user?.role === USER_ROLES.SUPER_ADMIN || 
                              user?.role === USER_ROLES.INSTITUTE_ADMIN) && (
                              <SelectItem value={USER_ROLES.INSTITUTE_ADMIN}>Institute Admin</SelectItem>
                            )}
                            <SelectItem value={USER_ROLES.FACULTY}>Faculty</SelectItem>
                            <SelectItem value={USER_ROLES.REVIEWER}>Reviewer</SelectItem>
                            <SelectItem value={USER_ROLES.STUDENT}>Student</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {/* Institute Selection for Super Admins */}
                  {user?.role === USER_ROLES.SUPER_ADMIN && (
                    <FormField
                      control={editForm.control}
                      name="instituteId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Institute</FormLabel>
                          <Select
                            onValueChange={(value) => {
                              console.log('Edit form institute changed to:', value);
                              field.onChange(Number(value));
                            }}
                            value={field.value ? field.value.toString() : undefined}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select an institute" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {isLoadingInstitutes ? (
                                <div className="flex items-center justify-center p-2">
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                </div>
                              ) : (
                                institutesData?.map((institute) => (
                                  <SelectItem
                                    key={institute.id}
                                    value={institute.id.toString()}
                                  >
                                    {institute.name}
                                  </SelectItem>
                                ))
                              )}
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            Select the institute this user belongs to
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                  
                  <FormField
                    control={editForm.control}
                    name="isActive"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>Active</FormLabel>
                          <FormDescription>
                            This user account will be active and able to log in
                          </FormDescription>
                        </div>
                      </FormItem>
                    )}
                  />
                  <Button type="submit" disabled={updateUserMutation.isPending}>
                    {updateUserMutation.isPending ? "Updating..." : "Update User"}
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </DashboardLayout>
  );
}
