import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { USER_ROLES } from "@shared/schema";
import { useQuestionBank } from "@/hooks/use-question-bank";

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
import { Textarea } from "@/components/ui/textarea";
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
import { Book, MoreVertical, Pencil, Plus, Trash2, ChevronLeft } from "lucide-react";
import { Link } from "wouter";

// Define the Chapter and Subject types
interface Chapter {
  id: number;
  subjectId: number;
  name: string;
  code: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

interface Subject {
  id: number;
  name: string;
  code: string;
}

// Define form validation schema
const chapterFormSchema = z.object({
  name: z.string().min(2, { message: "Chapter name must be at least 2 characters." }),
  code: z.string().min(2, { message: "Chapter code must be at least 2 characters." }),
  description: z.string().optional(),
  subjectId: z.number({ required_error: "Please select a subject" }),
});

type ChapterFormValues = z.infer<typeof chapterFormSchema>;

export default function ChaptersPage() {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { subjects, getSubjects, getChapters, createChapter, updateChapter, deleteChapter } = useQuestionBank();
  
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<number | null>(null);
  
  // Initialize form with default values
  const form = useForm<ChapterFormValues>({
    resolver: zodResolver(chapterFormSchema),
    defaultValues: {
      name: "",
      code: "",
      description: "",
      subjectId: 0,
    },
  });

  const [institutes, setInstitutes] = useState<{id: number, name: string}[]>([]);
  const [selectedInstitute, setSelectedInstitute] = useState<number | null>(3); // Default to 3 for testing
  
  // Fetch institutes for SUPER_ADMIN
  useEffect(() => {
    const fetchInstitutes = async () => {
      if (user?.role !== USER_ROLES.SUPER_ADMIN) {
        return;
      }
      
      try {
        // Use public endpoint temporarily for testing
        const response = await apiRequest("GET", "/api/institutes/public");
        const data = await response.json();
        console.log("Fetched institutes:", data.institutes);
        setInstitutes(data.institutes);
        
        // If institutes are available, select the institute with id=3 by default for our test data
        if (data.institutes.length > 0) {
          const defaultInstitute = data.institutes.find(inst => inst.id === 3) || data.institutes[0];
          setSelectedInstitute(defaultInstitute.id);
        }
      } catch (error) {
        console.error("Error fetching institutes:", error);
        toast({
          title: "Error",
          description: "Failed to load institutes. Please try again.",
          variant: "destructive",
        });
      }
    };
    
    fetchInstitutes();
  }, [toast]);

  // Fetch subjects based on selected institute or user's institute
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        
        // For SUPER_ADMIN, use the selected institute
        // For other roles, use the user's institute
        const instituteId = user?.role === USER_ROLES.SUPER_ADMIN 
          ? selectedInstitute 
          : user?.instituteId;
        
        console.log("Fetching subjects for institute ID:", instituteId);
        
        if (instituteId) {
          const fetchedSubjects = await getSubjects(instituteId);
          console.log("Subjects fetched:", fetchedSubjects);
        }
      } catch (error) {
        console.error("Error fetching subjects:", error);
        toast({
          title: "Error",
          description: "Failed to load subjects. Please try again.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    console.log("User state:", user);
    
    // Fetch data if user exists and either:
    // 1. User is not SUPER_ADMIN and has an instituteId, or
    // 2. User is SUPER_ADMIN and has selected an institute
    if (user && ((user.role !== USER_ROLES.SUPER_ADMIN && user.instituteId) || 
                (user.role === USER_ROLES.SUPER_ADMIN && selectedInstitute))) {
      fetchData();
    }
  }, [user, selectedInstitute, getSubjects, toast]);

  // Fetch chapters when a subject is selected
  useEffect(() => {
    const fetchChapters = async () => {
      if (!selectedSubject) {
        setChapters([]);
        return;
      }
      
      try {
        setIsLoading(true);
        const fetchedChapters = await getChapters(selectedSubject);
        setChapters(fetchedChapters);
      } catch (error) {
        console.error("Error fetching chapters:", error);
        toast({
          title: "Error",
          description: "Failed to load chapters. Please try again.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchChapters();
  }, [selectedSubject, getChapters, toast]);

  // Handler for adding a new chapter
  const handleAddChapter = async (values: ChapterFormValues) => {
    try {
      // Use the createChapter function from the hook
      const newChapter = await createChapter({
        subjectId: values.subjectId,
        name: values.name,
        code: values.code,
        description: values.description
      });
      
      // Refresh the chapter list
      if (selectedSubject) {
        const updatedChapters = await getChapters(selectedSubject);
        setChapters(updatedChapters);
      }
      
      // Close dialog and reset form
      setIsAddDialogOpen(false);
      form.reset({
        name: "",
        code: "",
        description: "",
        subjectId: selectedSubject || 0,
      });
      
      toast({
        title: "Success",
        description: `${values.name} has been added successfully.`,
      });
    } catch (error: any) {
      console.error("Error adding chapter:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to add chapter. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Handler for editing a chapter
  const handleEditChapter = async (values: ChapterFormValues) => {
    if (!selectedChapter) return;
    
    try {
      // Use the updateChapter function from the hook
      const updatedChapter = await updateChapter(selectedChapter.id, {
        subjectId: values.subjectId,
        name: values.name,
        code: values.code,
        description: values.description
      });
      
      // Refresh the chapter list
      if (selectedSubject) {
        const updatedChapters = await getChapters(selectedSubject);
        setChapters(updatedChapters);
      }
      
      setIsEditDialogOpen(false);
      setSelectedChapter(null);
      
      toast({
        title: "Success",
        description: `${values.name} has been updated.`,
      });
    } catch (error: any) {
      console.error("Error updating chapter:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to update chapter. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Handler for deleting a chapter
  const handleDeleteChapter = async () => {
    if (!selectedChapter) return;
    
    try {
      // Use the deleteChapter function from the hook
      await deleteChapter(selectedChapter.id);
      
      // Refresh the chapter list
      if (selectedSubject) {
        const updatedChapters = await getChapters(selectedSubject);
        setChapters(updatedChapters);
      }
      
      setIsDeleteDialogOpen(false);
      setSelectedChapter(null);
      
      toast({
        title: "Success",
        description: `${selectedChapter.name} has been deleted.`,
      });
    } catch (error: any) {
      console.error("Error deleting chapter:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete chapter. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Open edit dialog and populate form with selected chapter
  const openEditDialog = (chapter: Chapter) => {
    setSelectedChapter(chapter);
    form.reset({
      name: chapter.name,
      code: chapter.code,
      description: chapter.description || "",
      subjectId: chapter.subjectId,
    });
    setIsEditDialogOpen(true);
  };

  // Open delete confirmation dialog
  const openDeleteDialog = (chapter: Chapter) => {
    setSelectedChapter(chapter);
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
        <div className="mb-6">
          <Link href="/question-bank">
            <div className="flex items-center text-primary hover:text-primary/80 cursor-pointer">
              <ChevronLeft className="h-4 w-4 mr-1" />
              Back to Question Bank
            </div>
          </Link>
        </div>
        
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Chapter Management</h1>
            <p className="text-muted-foreground mt-1">
              Manage chapters for organizing question content
            </p>
          </div>
          <div className="flex space-x-2">
            {/* Institute selector for SUPER_ADMIN */}
            {user?.role === USER_ROLES.SUPER_ADMIN && (
              <Select
                onValueChange={(value) => setSelectedInstitute(Number(value))}
                value={selectedInstitute?.toString() || ""}
              >
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Select an institute" />
                </SelectTrigger>
                <SelectContent>
                  {institutes.map((institute) => (
                    <SelectItem key={institute.id} value={institute.id.toString()}>
                      {institute.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            
            {/* Subject selector */}
            <Select
              onValueChange={(value) => setSelectedSubject(Number(value))}
              value={selectedSubject?.toString() || ""}
            >
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Select a subject" />
              </SelectTrigger>
              <SelectContent>
                {subjects.map((subject) => (
                  <SelectItem key={subject.id} value={subject.id.toString()}>
                    {subject.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Button 
              onClick={() => {
                form.reset({
                  name: "",
                  code: "",
                  description: "",
                  subjectId: selectedSubject || 0,
                });
                setIsAddDialogOpen(true);
              }}
              disabled={!selectedSubject}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Chapter
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Chapters</CardTitle>
            <CardDescription>
              View and manage chapters for selected subject
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!selectedSubject ? (
              <div className="text-center py-4">Please select a subject to view its chapters</div>
            ) : isLoading ? (
              <div className="text-center py-4">Loading chapters...</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {chapters.length > 0 ? (
                    chapters.map((chapter) => (
                      <TableRow key={chapter.id}>
                        <TableCell className="font-medium">{chapter.name}</TableCell>
                        <TableCell>{chapter.code}</TableCell>
                        <TableCell className="max-w-xs truncate">
                          {chapter.description || "-"}
                        </TableCell>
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
                              <DropdownMenuItem onClick={() => openEditDialog(chapter)}>
                                <Pencil className="h-4 w-4 mr-2" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => openDeleteDialog(chapter)}
                                className="text-red-600"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => navigate(`/question-bank/topics?chapterId=${chapter.id}`)}>
                                <Book className="h-4 w-4 mr-2" />
                                Manage Topics
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center">
                        No chapters found for this subject
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Add Chapter Dialog */}
        <Dialog 
          open={isAddDialogOpen} 
          onOpenChange={(open) => {
            if (!open) {
              form.reset({
                name: "",
                code: "",
                description: "",
                subjectId: selectedSubject || 0,
              });
            }
            setIsAddDialogOpen(open);
          }}
        >
          <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Chapter</DialogTitle>
              <DialogDescription>
                Create a new chapter for the selected subject.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleAddChapter)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="subjectId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subject</FormLabel>
                      <Select
                        onValueChange={(value) => field.onChange(parseInt(value))}
                        defaultValue={selectedSubject?.toString() || ""}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a subject" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {subjects.map((subject) => (
                            <SelectItem key={subject.id} value={subject.id.toString()}>
                              {subject.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Chapter Name</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g., Linear Algebra" />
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
                      <FormLabel>Chapter Code</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g., CH01" />
                      </FormControl>
                      <FormDescription>
                        A short code or abbreviation for the chapter
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (Optional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          {...field} 
                          placeholder="Add a brief description of this chapter" 
                          rows={3}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit">Add Chapter</Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Edit Chapter Dialog */}
        <Dialog 
          open={isEditDialogOpen} 
          onOpenChange={(open) => {
            if (!open) {
              form.reset({
                name: "",
                code: "",
                description: "",
                subjectId: selectedSubject || 0,
              });
              setSelectedChapter(null);
            }
            setIsEditDialogOpen(open);
          }}
        >
          <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Chapter</DialogTitle>
              <DialogDescription>
                Update chapter information.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleEditChapter)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="subjectId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subject</FormLabel>
                      <Select
                        onValueChange={(value) => field.onChange(parseInt(value))}
                        defaultValue={field.value.toString()}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a subject" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {subjects.map((subject) => (
                            <SelectItem key={subject.id} value={subject.id.toString()}>
                              {subject.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Chapter Name</FormLabel>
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
                      <FormLabel>Chapter Code</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormDescription>
                        A short code or abbreviation for the chapter
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (Optional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          {...field} 
                          rows={3}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit">Update Chapter</Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog 
          open={isDeleteDialogOpen} 
          onOpenChange={(open) => {
            if (!open) {
              setSelectedChapter(null);
            }
            setIsDeleteDialogOpen(open);
          }}
        >
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>Confirm Deletion</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete "{selectedChapter?.name}"? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                variant="outline"
                onClick={() => setIsDeleteDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteChapter}
              >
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