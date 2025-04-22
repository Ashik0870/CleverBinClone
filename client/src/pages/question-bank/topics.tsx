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

// Define the Topic and Chapter types
interface Topic {
  id: number;
  chapterId: number;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

interface Chapter {
  id: number;
  name: string;
  code: string;
  subjectId: number;
}

interface Subject {
  id: number;
  name: string;
  code: string;
}

// Define form validation schema
const topicFormSchema = z.object({
  name: z.string().min(2, { message: "Topic name must be at least 2 characters." }),
  description: z.string().optional(),
  chapterId: z.number({ required_error: "Please select a chapter" }),
});

type TopicFormValues = z.infer<typeof topicFormSchema>;

export default function TopicsPage() {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [location] = useLocation();
  const { user } = useAuth();
  const { 
    subjects, 
    chapters, 
    topics, 
    getSubjects, 
    getChapters, 
    getTopics,
    createTopic,
    updateTopic,
    deleteTopic
  } = useQuestionBank();
  
  const [isLoading, setIsLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<number | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<number | null>(null);
  
  // Parse chapterId from the URL if present
  useEffect(() => {
    const params = new URLSearchParams(location.split('?')[1]);
    const chapterIdParam = params.get('chapterId');
    if (chapterIdParam) {
      const chapterId = parseInt(chapterIdParam);
      setSelectedChapter(chapterId);
    }
  }, [location]);
  
  // Initialize form with default values
  const form = useForm<TopicFormValues>({
    resolver: zodResolver(topicFormSchema),
    defaultValues: {
      name: "",
      description: "",
      chapterId: 0,
    },
  });

  // State for selected institute (for SUPER_ADMIN)
  const [selectedInstitute, setSelectedInstitute] = useState<number | null>(user?.instituteId || null);
  const [institutes, setInstitutes] = useState<{ id: number; name: string }[]>([]);

  // Fetch institutes if user is SUPER_ADMIN, or fetch subjects if regular user
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        
        if (user?.role === USER_ROLES.SUPER_ADMIN) {
          // Fetch institutes for SUPER_ADMIN
          try {
            const response = await fetch('/api/institutes/public');
            const data = await response.json();
            if (data.institutes) {
              setInstitutes(data.institutes);
            }
          } catch (error) {
            console.error("Error fetching institutes:", error);
          }
          
          // If an institute is selected, fetch its subjects
          if (selectedInstitute) {
            await getSubjects(selectedInstitute);
          }
        } else if (user?.instituteId) {
          // Regular user with instituteId - fetch subjects directly
          await getSubjects(user.instituteId);
        }
        
      } catch (error) {
        console.error("Error fetching data:", error);
        toast({
          title: "Error",
          description: "Failed to load data. Please try again.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (user) {
      fetchData();
    }
  }, [user, selectedInstitute, toast]);

  // Fetch chapters when a subject is selected
  useEffect(() => {
    const fetchChapters = async () => {
      if (!selectedSubject) {
        return;
      }
      
      try {
        setIsLoading(true);
        await getChapters(selectedSubject);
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
  }, [selectedSubject, toast]);

  // When a chapter is selected or changes (or on initial load with URL param), fetch its topics
  useEffect(() => {
    const fetchTopics = async () => {
      if (!selectedChapter) {
        return;
      }
      
      try {
        setIsLoading(true);
        await getTopics(selectedChapter);
        
        // If we have the chapter but not its parent subject, find and set it
        if (!selectedSubject) {
          const chapter = chapters.find(c => c.id === selectedChapter);
          if (chapter) {
            setSelectedSubject(chapter.subjectId);
          }
        }
      } catch (error) {
        console.error("Error fetching topics:", error);
        toast({
          title: "Error",
          description: "Failed to load topics. Please try again.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchTopics();
  }, [selectedChapter, chapters, selectedSubject, toast]);

  // Handler for adding a new topic
  const handleAddTopic = async (values: TopicFormValues) => {
    try {
      // Use the createTopic function from the hook
      // This function uses the regular API, not our special direct endpoints
      // Since the issue is with updating and deleting, not with creating
      const newTopic = await createTopic({
        chapterId: values.chapterId,
        name: values.name,
        description: values.description
      });
      
      // Refresh topics
      if (selectedChapter) {
        await getTopics(selectedChapter);
      }
      
      setIsAddDialogOpen(false);
      form.reset({
        name: "",
        description: "",
        chapterId: selectedChapter || 0,
      });
      
      toast({
        title: "Success",
        description: `${values.name} has been added successfully.`,
      });
    } catch (error: any) {
      console.error("Error adding topic:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to add topic. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Handler for editing a topic
  const handleEditTopic = async (values: TopicFormValues) => {
    if (!selectedTopic) return;
    
    try {
      console.log("Updating topic in component:", selectedTopic.id, values);
      
      // Use the dedicated direct SQL API endpoint
      const response = await fetch(`/direct-sql-api/update-topic`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: selectedTopic.id,
          chapterId: values.chapterId,
          name: values.name,
          description: values.description
        }),
        credentials: 'include'
      });
      
      // Parse the response
      const result = await response.json();
      console.log("Topic update response:", result);
      
      if (!result.success) {
        throw new Error(result.message || "Failed to update topic");
      }
      
      // Refresh topics list immediately
      if (selectedChapter) {
        await getTopics(selectedChapter);
      }
      
      setIsEditDialogOpen(false);
      setSelectedTopic(null);
      
      toast({
        title: "Success",
        description: `${values.name} has been updated.`,
      });
    } catch (error: any) {
      console.error("Error updating topic:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to update topic. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Handler for deleting a topic
  const handleDeleteTopic = async () => {
    if (!selectedTopic) return;
    
    try {
      console.log("Deleting topic in component:", selectedTopic.id);
      
      // Use the dedicated direct SQL API endpoint
      const response = await fetch(`/direct-sql-api/delete-topic`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: selectedTopic.id
        }),
        credentials: 'include'
      });
      
      // Parse the response
      const result = await response.json();
      console.log("Topic delete response:", result);
      
      if (!result.success) {
        throw new Error(result.message || "Failed to delete topic");
      }
      
      // Refresh topics list immediately
      if (selectedChapter) {
        await getTopics(selectedChapter);
      }
      
      setIsDeleteDialogOpen(false);
      setSelectedTopic(null);
      
      toast({
        title: "Success",
        description: `${selectedTopic.name} has been deleted.`,
      });
    } catch (error: any) {
      console.error("Error deleting topic:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete topic. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Open edit dialog and populate form with selected topic
  const openEditDialog = (topic: Topic) => {
    setSelectedTopic(topic);
    form.reset({
      name: topic.name,
      description: topic.description || "",
      chapterId: topic.chapterId,
    });
    setIsEditDialogOpen(true);
  };

  // Open delete confirmation dialog
  const openDeleteDialog = (topic: Topic) => {
    setSelectedTopic(topic);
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
          <Link href="/question-bank/chapters">
            <div className="flex items-center text-primary hover:text-primary/80 cursor-pointer">
              <ChevronLeft className="h-4 w-4 mr-1" />
              Back to Chapters
            </div>
          </Link>
        </div>
        
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Topic Management</h1>
            <p className="text-muted-foreground mt-1">
              Manage topics for detailed question categorization
            </p>
          </div>
          <div className="flex space-x-2">
            {/* Institute selector for SUPER_ADMIN */}
            {user?.role === USER_ROLES.SUPER_ADMIN && (
              <Select
                onValueChange={(value) => {
                  setSelectedInstitute(Number(value));
                  setSelectedSubject(null);
                  setSelectedChapter(null);
                }}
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
              onValueChange={(value) => {
                setSelectedSubject(Number(value));
                setSelectedChapter(null);
              }}
              value={selectedSubject?.toString() || ""}
              disabled={user?.role === USER_ROLES.SUPER_ADMIN && !selectedInstitute}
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
            
            {/* Chapter selector */}
            <Select
              onValueChange={(value) => setSelectedChapter(Number(value))}
              value={selectedChapter?.toString() || ""}
              disabled={!selectedSubject}
            >
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Select a chapter" />
              </SelectTrigger>
              <SelectContent>
                {chapters
                  .filter(chapter => chapter.subjectId === selectedSubject)
                  .map((chapter) => (
                    <SelectItem key={chapter.id} value={chapter.id.toString()}>
                      {chapter.name}
                    </SelectItem>
                  ))
                }
              </SelectContent>
            </Select>
            
            <Button 
              onClick={() => {
                form.reset({
                  name: "",
                  description: "",
                  chapterId: selectedChapter || 0,
                });
                setIsAddDialogOpen(true);
              }}
              disabled={!selectedChapter}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Topic
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Topics</CardTitle>
            <CardDescription>
              View and manage topics for selected chapter
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!selectedChapter ? (
              <div className="text-center py-4">Please select a subject and chapter to view topics</div>
            ) : isLoading ? (
              <div className="text-center py-4">Loading topics...</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topics.length > 0 ? (
                    topics.map((topic) => (
                      <TableRow key={topic.id}>
                        <TableCell className="font-medium">{topic.name}</TableCell>
                        <TableCell className="max-w-xs truncate">
                          {topic.description || "-"}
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
                              <DropdownMenuItem onClick={() => openEditDialog(topic)}>
                                <Pencil className="h-4 w-4 mr-2" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => openDeleteDialog(topic)}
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
                      <TableCell colSpan={3} className="text-center">
                        No topics found for this chapter
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Add Topic Dialog */}
        <Dialog 
          open={isAddDialogOpen} 
          onOpenChange={(open) => {
            if (!open) {
              form.reset({
                name: "",
                description: "",
                chapterId: selectedChapter || 0,
              });
            }
            setIsAddDialogOpen(open);
          }}
        >
          <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Topic</DialogTitle>
              <DialogDescription>
                Create a new topic for the selected chapter.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleAddTopic)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="chapterId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Chapter</FormLabel>
                      <Select
                        onValueChange={(value) => field.onChange(parseInt(value))}
                        defaultValue={selectedChapter?.toString() || ""}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a chapter" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {chapters
                            .filter(chapter => chapter.subjectId === selectedSubject)
                            .map((chapter) => (
                              <SelectItem key={chapter.id} value={chapter.id.toString()}>
                                {chapter.name}
                              </SelectItem>
                            ))
                          }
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
                      <FormLabel>Topic Name</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g., Matrices and Determinants" />
                      </FormControl>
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
                          placeholder="Add a brief description of this topic" 
                          rows={3}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit">Add Topic</Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Edit Topic Dialog */}
        <Dialog 
          open={isEditDialogOpen} 
          onOpenChange={(open) => {
            if (!open) {
              form.reset({
                name: "",
                description: "",
                chapterId: selectedChapter || 0,
              });
              setSelectedTopic(null);
            }
            setIsEditDialogOpen(open);
          }}
        >
          <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Topic</DialogTitle>
              <DialogDescription>
                Update topic information.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleEditTopic)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="chapterId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Chapter</FormLabel>
                      <Select
                        onValueChange={(value) => field.onChange(parseInt(value))}
                        defaultValue={field.value.toString()}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a chapter" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {chapters
                            .filter(chapter => chapter.subjectId === selectedSubject)
                            .map((chapter) => (
                              <SelectItem key={chapter.id} value={chapter.id.toString()}>
                                {chapter.name}
                              </SelectItem>
                            ))
                          }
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
                      <FormLabel>Topic Name</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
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
                  <Button type="submit">Update Topic</Button>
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
              setSelectedTopic(null);
            }
            setIsDeleteDialogOpen(open);
          }}
        >
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>Confirm Deletion</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete "{selectedTopic?.name}"? This action cannot be undone.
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
                onClick={handleDeleteTopic}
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