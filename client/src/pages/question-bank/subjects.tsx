import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { USER_ROLES } from "@shared/schema";

// UI Components
import { DashboardLayout } from "@/components/layout/dashboard-layout";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Icons
import { Book, MoreVertical, Pencil, Plus, Trash2 } from "lucide-react";

// Define the Subject type
interface Subject {
  id: number;
  instituteId: number;
  name: string;
  code: string;
  createdAt: string;
  updatedAt: string;
}

// Define the Institute type for dropdown selection
interface Institute {
  id: number;
  name: string;
  code: string;
}

// Define form validation schema
const subjectFormSchema = z.object({
  name: z.string().min(2, { message: "Subject name must be at least 2 characters." }),
  code: z.string().min(2, { message: "Subject code must be at least 2 characters." }),
  instituteId: z.number({ required_error: "Please select an institute" }),
});

type SubjectFormValues = z.infer<typeof subjectFormSchema>;

export default function SubjectsPage() {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const { user } = useAuth();
  
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  
  // Initialize form with default values
  const form = useForm<SubjectFormValues>({
    resolver: zodResolver(subjectFormSchema),
    defaultValues: {
      name: "",
      code: "",
      instituteId: user?.instituteId || 0,
    },
  });

  // Fetch subjects and institutes on component mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        
        // Fetch subjects
        const subjectsRes = await apiRequest("GET", "/api/subjects");
        const subjectsData = await subjectsRes.json();
        setSubjects(subjectsData.subjects);
        
        // If user is SUPER_ADMIN, fetch institutes for the dropdown
        if (user?.role === USER_ROLES.SUPER_ADMIN) {
          const institutesRes = await apiRequest("GET", "/api/institutes");
          const institutesData = await institutesRes.json();
          setInstitutes(institutesData.institutes);
        }
      } catch (error) {
        console.error("Error fetching data:", error);
        toast({
          title: "Error",
          description: "Failed to load subjects. Please try again.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (user) {
      fetchData();
    }
  }, [user, toast]);

  // Handler for adding a new subject
  const handleAddSubject = async (values: SubjectFormValues) => {
    try {
      const res = await apiRequest("POST", "/api/subjects", values);
      const newSubject = await res.json();
      
      setSubjects((prevSubjects) => [...prevSubjects, newSubject.subject]);
      setIsAddDialogOpen(false);
      form.reset();
      
      toast({
        title: "Success",
        description: `${newSubject.subject.name} has been added successfully.`,
      });
    } catch (error: any) {
      console.error("Error adding subject:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to add subject. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Handler for editing a subject
  const handleEditSubject = async (values: SubjectFormValues) => {
    if (!selectedSubject) return;
    
    try {
      const res = await apiRequest("PATCH", `/api/subjects/${selectedSubject.id}`, values);
      const updatedSubject = await res.json();
      
      setSubjects((prevSubjects) => 
        prevSubjects.map((subject) => 
          subject.id === selectedSubject.id ? { ...subject, ...updatedSubject.subject } : subject
        )
      );
      
      setIsEditDialogOpen(false);
      setSelectedSubject(null);
      
      toast({
        title: "Success",
        description: `${updatedSubject.subject.name} has been updated.`,
      });
    } catch (error: any) {
      console.error("Error updating subject:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to update subject. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Handler for deleting a subject
  const handleDeleteSubject = async () => {
    if (!selectedSubject) return;
    
    try {
      await apiRequest("DELETE", `/api/subjects/${selectedSubject.id}`);
      
      setSubjects((prevSubjects) => prevSubjects.filter((subject) => subject.id !== selectedSubject.id));
      setIsDeleteDialogOpen(false);
      setSelectedSubject(null);
      
      toast({
        title: "Success",
        description: `${selectedSubject.name} has been deleted.`,
      });
    } catch (error: any) {
      console.error("Error deleting subject:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete subject. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Open edit dialog and populate form with selected subject
  const openEditDialog = (subject: Subject) => {
    setSelectedSubject(subject);
    form.reset({
      name: subject.name,
      code: subject.code,
      instituteId: subject.instituteId,
    });
    setIsEditDialogOpen(true);
  };

  // Open delete confirmation dialog
  const openDeleteDialog = (subject: Subject) => {
    setSelectedSubject(subject);
    setIsDeleteDialogOpen(true);
  };

  // If user is not authorized (not an admin or faculty), show access denied
  if (user?.role !== USER_ROLES.SUPER_ADMIN && 
      user?.role !== USER_ROLES.INSTITUTE_ADMIN && 
      user?.role !== USER_ROLES.FACULTY) {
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
      <div className="py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Subject Management</h1>
            <p className="text-muted-foreground mt-1">
              Manage subjects for your institution
            </p>
          </div>
          <Button onClick={() => {
            form.reset({
              name: "",
              code: "",
              instituteId: user?.instituteId || 0,
            });
            setIsAddDialogOpen(true);
          }}>
            <Plus className="h-4 w-4 mr-2" />
            Add Subject
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Subjects</CardTitle>
            <CardDescription>
              View and manage subjects for question papers
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-4">Loading subjects...</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Code</TableHead>
                    {user?.role === USER_ROLES.SUPER_ADMIN && (
                      <TableHead>Institute</TableHead>
                    )}
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subjects.length > 0 ? (
                    subjects.map((subject) => (
                      <TableRow key={subject.id}>
                        <TableCell className="font-medium">{subject.name}</TableCell>
                        <TableCell>{subject.code}</TableCell>
                        {user?.role === USER_ROLES.SUPER_ADMIN && (
                          <TableCell>
                            {institutes.find(i => i.id === subject.instituteId)?.name || `Institute #${subject.instituteId}`}
                          </TableCell>
                        )}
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
                              <DropdownMenuItem onClick={() => openEditDialog(subject)}>
                                <Pencil className="h-4 w-4 mr-2" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => openDeleteDialog(subject)}
                                className="text-red-600"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => navigate(`/question-bank/chapters?subjectId=${subject.id}`)}>
                                <Book className="h-4 w-4 mr-2" />
                                Manage Chapters
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={user?.role === USER_ROLES.SUPER_ADMIN ? 4 : 3} className="text-center">
                        No subjects found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Add Subject Dialog */}
        <Dialog 
          open={isAddDialogOpen} 
          onOpenChange={(open) => {
            if (!open) {
              form.reset({
                name: "",
                code: "",
                instituteId: user?.instituteId || 0,
              });
            }
            setIsAddDialogOpen(open);
          }}
        >
          <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Subject</DialogTitle>
              <DialogDescription>
                Create a new subject for your institution.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleAddSubject)} className="space-y-4">
                {user?.role === USER_ROLES.SUPER_ADMIN && (
                  <FormField
                    control={form.control}
                    name="instituteId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Institute</FormLabel>
                        <Select
                          onValueChange={(value) => field.onChange(parseInt(value))}
                          defaultValue={field.value.toString()}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select an institute" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {institutes.map((institute) => (
                              <SelectItem key={institute.id} value={institute.id.toString()}>
                                {institute.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subject Name</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g., Mathematics" />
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
                      <FormLabel>Subject Code</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g., MATH101" />
                      </FormControl>
                      <FormDescription>
                        A short code or abbreviation for the subject
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit">Add Subject</Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Edit Subject Dialog */}
        <Dialog 
          open={isEditDialogOpen} 
          onOpenChange={(open) => {
            if (!open) {
              form.reset({
                name: "",
                code: "",
                instituteId: user?.instituteId || 0,
              });
              setSelectedSubject(null);
            }
            setIsEditDialogOpen(open);
          }}
        >
          <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Subject</DialogTitle>
              <DialogDescription>
                Update subject information.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleEditSubject)} className="space-y-4">
                {user?.role === USER_ROLES.SUPER_ADMIN && (
                  <FormField
                    control={form.control}
                    name="instituteId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Institute</FormLabel>
                        <Select
                          onValueChange={(value) => field.onChange(parseInt(value))}
                          defaultValue={field.value.toString()}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select an institute" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {institutes.map((institute) => (
                              <SelectItem key={institute.id} value={institute.id.toString()}>
                                {institute.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subject Name</FormLabel>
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
                      <FormLabel>Subject Code</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormDescription>
                        A short code or abbreviation for the subject
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit">Update Subject</Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Delete Subject Confirmation Dialog */}
        <Dialog 
          open={isDeleteDialogOpen} 
          onOpenChange={(open) => {
            if (!open) {
              setSelectedSubject(null);
            }
            setIsDeleteDialogOpen(open);
          }}
        >
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Confirm Deletion</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete {selectedSubject?.name}? This action cannot be undone and will delete all associated data including chapters, topics, and questions.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleDeleteSubject}>
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        </div>
      </div>
    </DashboardLayout>
  );
}