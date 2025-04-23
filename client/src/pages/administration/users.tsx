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

export const userSchema = z.object({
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

export type UserFormValues = z.infer<typeof userSchema>;

export default function UsersPage({}: UsersPageProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [users, setUsers] = useState<any[]>([
    {
      id: 1,
      name: "Super Admin",
      username: "superadmin",
      email: "superadmin@example.com",
      instituteId: null,
      role: USER_ROLES.SUPER_ADMIN,
      isActive: true,
      createdAt: "2023-07-12T10:00:00Z",
    },
    {
      id: 2,
      name: "Demo Institute Admin",
      username: "instituteadmin",
      email: "admin@demoinstitute.edu",
      instituteId: 1,
      role: USER_ROLES.INSTITUTE_ADMIN,
      isActive: true,
      createdAt: "2023-07-12T10:05:00Z",
    },
    {
      id: 3,
      name: "Physics Teacher",
      username: "faculty1",
      email: "physics@demoinstitute.edu",
      instituteId: 1,
      role: USER_ROLES.FACULTY,
      isActive: true,
      createdAt: "2023-07-12T10:10:00Z",
    },
    {
      id: 4,
      name: "Science Reviewer",
      username: "reviewer1",
      email: "reviewer@demoinstitute.edu",
      instituteId: 1,
      role: USER_ROLES.REVIEWER,
      isActive: true,
      createdAt: "2023-07-12T10:15:00Z",
    },
    {
      id: 5,
      name: "Inactive User",
      username: "inactiveuser",
      email: "inactive@demoinstitute.edu",
      instituteId: 1,
      role: USER_ROLES.FACULTY,
      isActive: false,
      createdAt: "2023-07-12T10:20:00Z",
    },
  ]);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      name: "",
      username: "",
      email: "",
      password: "",
      role: USER_ROLES.FACULTY,
      isActive: true,
    },
  });

  const editForm = useForm<UserFormValues>({
    resolver: zodResolver(userSchema.omit({ password: true })),
    defaultValues: {
      name: "",
      username: "",
      email: "",
      role: USER_ROLES.FACULTY,
      isActive: true,
    },
  });

  const onSubmit = async (data: UserFormValues) => {
    try {
      setIsSubmitting(true);
      // Simulate API call
      setTimeout(() => {
        const newUser = {
          id: users.length + 1,
          ...data,
          createdAt: new Date().toISOString(),
        };
        setUsers([...users, newUser]);
        setIsAddDialogOpen(false);
        form.reset();
        setIsSubmitting(false);
        toast({
          title: "Success",
          description: "User created successfully",
        });
      }, 1000);
    } catch (error) {
      setIsSubmitting(false);
      toast({
        title: "Error",
        description: "Failed to create user",
        variant: "destructive",
      });
    }
  };

  const onEdit = async (data: UserFormValues) => {
    try {
      setIsSubmitting(true);
      // Simulate API call
      setTimeout(() => {
        const updatedUsers = users.map((user) =>
          user.id === selectedUser.id ? { ...user, ...data } : user
        );
        setUsers(updatedUsers);
        setIsEditDialogOpen(false);
        editForm.reset();
        setSelectedUser(null);
        setIsSubmitting(false);
        toast({
          title: "Success",
          description: "User updated successfully",
        });
      }, 1000);
    } catch (error) {
      setIsSubmitting(false);
      toast({
        title: "Error",
        description: "Failed to update user",
        variant: "destructive",
      });
    }
  };

  const handleEditClick = (user: any) => {
    setSelectedUser(user);
    editForm.reset({
      name: user.name,
      username: user.username,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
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
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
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
                    <Button type="submit" disabled={isSubmitting}>
                      {isSubmitting ? "Creating..." : "Create User"}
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
                <DataTable columns={columns} data={users} />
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
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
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
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Updating..." : "Update User"}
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
