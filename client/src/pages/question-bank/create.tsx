import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { useAuth } from "@/hooks/use-auth";
import { useQuestionBank } from "@/hooks/use-question-bank";
import { useEffect, useState } from "react";
import { QuestionForm } from "@/components/custom/question-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChevronLeft } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";

// Define schemas for subject creation
const subjectSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  code: z.string().min(2, "Code must be at least 2 characters")
    .max(10, "Code must be at most 10 characters")
    .regex(/^[A-Z0-9]+$/, "Code must contain only uppercase letters and numbers"),
});

// Define schemas for chapter creation
const chapterSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  code: z.string().min(1, "Code is required")
    .max(10, "Code must be at most 10 characters")
    .regex(/^[A-Z0-9]+$/, "Code must contain only uppercase letters and numbers"),
  description: z.string().optional(),
});

// Define schemas for topic creation
const topicSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  description: z.string().optional(),
});

type SubjectFormValues = z.infer<typeof subjectSchema>;
type ChapterFormValues = z.infer<typeof chapterSchema>;
type TopicFormValues = z.infer<typeof topicSchema>;

export default function QuestionBankCreate() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { 
    createSubject,
    createChapter,
    createTopic
  } = useQuestionBank();
  
  // Local states
  const [subjects, setSubjects] = useState<any[]>([]);
  const [chapters, setChapters] = useState<any[]>([]);
  const [topics, setTopics] = useState<any[]>([]);
  const [institutes, setInstitutes] = useState<any[]>([]);
  
  // Selection state
  const [selectedInstitute, setSelectedInstitute] = useState<number>(user?.instituteId || 0);
  const [selectedSubject, setSelectedSubject] = useState<number>(0);
  const [selectedChapter, setSelectedChapter] = useState<number | undefined>(undefined);
  const [selectedTopic, setSelectedTopic] = useState<number | undefined>(undefined);
  
  // Form visibility state
  const [showSubjectForm, setShowSubjectForm] = useState(false);
  const [showChapterForm, setShowChapterForm] = useState(false);
  const [showTopicForm, setShowTopicForm] = useState(false);

  // Subject form
  const subjectForm = useForm<SubjectFormValues>({
    resolver: zodResolver(subjectSchema),
    defaultValues: {
      name: "",
      code: "",
    },
  });

  // Chapter form
  const chapterForm = useForm<ChapterFormValues>({
    resolver: zodResolver(chapterSchema),
    defaultValues: {
      name: "",
      code: "",
      description: "",
    },
  });

  // Topic form
  const topicForm = useForm<TopicFormValues>({
    resolver: zodResolver(topicSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  // Fetch institutes if user is SUPER_ADMIN
  useEffect(() => {
    if (user?.role === 'SUPER_ADMIN') {
      // Fetch all institutes
      const fetchInstitutes = async () => {
        try {
          // Use the public institutes endpoint that doesn't require authentication
          const response = await fetch('/api/institutes/public');
          const data = await response.json();
          setInstitutes(data.institutes || []);
        } catch (error) {
          console.error('Error fetching institutes:', error);
          toast({
            title: 'Error',
            description: 'Failed to load institutes',
            variant: 'destructive',
          });
        }
      };
      
      fetchInstitutes();
    }
  }, [user, toast]);

  // Fetch subjects when institute is selected (only once)
  useEffect(() => {
    if (selectedInstitute) {
      // Fetch subjects directly to avoid infinite loops
      const fetchSubjects = async () => {
        try {
          // Direct fetch instead of using getSubjects to avoid infinite loop
          const response = await fetch(`/api/subjects?instituteId=${selectedInstitute}`);
          const data = await response.json();
          // Directly update the local state
          if (data && data.subjects) {
            setSubjects(data.subjects);
          }
        } catch (error) {
          console.error("Error fetching subjects:", error);
        }
      };
      
      fetchSubjects();
    }
  }, [selectedInstitute]);

  // Fetch chapters directly to avoid infinite loops
  useEffect(() => {
    if (selectedSubject) {
      const fetchChapters = async () => {
        try {
          const response = await fetch(`/api/chapters?subjectId=${selectedSubject}`);
          const data = await response.json();
          if (data && data.chapters) {
            setChapters(data.chapters);
          }
        } catch (error) {
          console.error("Error fetching chapters:", error);
        }
      };
      
      fetchChapters();
    } else {
      // Clear chapters when no subject is selected
      setChapters([]);
    }
  }, [selectedSubject]);

  // Fetch topics directly to avoid infinite loops
  useEffect(() => {
    if (selectedChapter) {
      const fetchTopics = async () => {
        try {
          const response = await fetch(`/api/topics?chapterId=${selectedChapter}`);
          const data = await response.json();
          if (data && data.topics) {
            setTopics(data.topics);
          }
        } catch (error) {
          console.error("Error fetching topics:", error);
        }
      };
      
      fetchTopics();
    } else {
      // Clear topics when no chapter is selected
      setTopics([]);
    }
  }, [selectedChapter]);

  const handleSubjectChange = (value: string) => {
    setSelectedSubject(parseInt(value));
    setSelectedChapter(undefined);
    setSelectedTopic(undefined);
  };

  const handleChapterChange = (value: string) => {
    setSelectedChapter(parseInt(value));
    setSelectedTopic(undefined);
  };

  const handleTopicChange = (value: string) => {
    setSelectedTopic(parseInt(value));
  };

  const handleCreateSubject = async (values: SubjectFormValues) => {
    // Use selectedInstitute for SUPER_ADMIN, otherwise use user's instituteId
    const instituteId = user?.role === 'SUPER_ADMIN' ? selectedInstitute : user?.instituteId;
    
    if (!instituteId) {
      toast({
        title: "Error",
        description: "Please select an institute first",
        variant: "destructive"
      });
      return;
    }
    
    try {
      await createSubject({
        instituteId: instituteId,
        name: values.name,
        code: values.code,
      });
      
      toast({
        title: "Success",
        description: "Subject created successfully",
      });
      
      // Manually refresh subjects list
      const response = await fetch(`/api/subjects?instituteId=${instituteId}`);
      const data = await response.json();
      if (data && data.subjects) {
        setSubjects(data.subjects);
      }
      
      // Reset form and hide it
      subjectForm.reset();
      setShowSubjectForm(false);
    } catch (error) {
      console.error("Error creating subject:", error);
    }
  };

  const handleCreateChapter = async (values: ChapterFormValues) => {
    if (!selectedSubject) return;
    
    try {
      await createChapter({
        subjectId: selectedSubject,
        name: values.name,
        code: values.code,
        description: values.description,
      });
      
      toast({
        title: "Success",
        description: "Chapter created successfully",
      });
      
      // Manually refresh chapters list
      const response = await fetch(`/api/chapters?subjectId=${selectedSubject}`);
      const data = await response.json();
      if (data && data.chapters) {
        setChapters(data.chapters);
      }
      
      // Reset form and hide it
      chapterForm.reset();
      setShowChapterForm(false);
    } catch (error) {
      console.error("Error creating chapter:", error);
    }
  };

  const handleCreateTopic = async (values: TopicFormValues) => {
    if (!selectedChapter) return;
    
    try {
      await createTopic({
        chapterId: selectedChapter,
        name: values.name,
        description: values.description,
      });
      
      toast({
        title: "Success",
        description: "Topic created successfully",
      });
      
      // Manually refresh topics list
      const response = await fetch(`/api/topics?chapterId=${selectedChapter}`);
      const data = await response.json();
      if (data && data.topics) {
        setTopics(data.topics);
      }
      
      // Reset form and hide it
      topicForm.reset();
      setShowTopicForm(false);
    } catch (error) {
      console.error("Error creating topic:", error);
    }
  };

  return (
    <DashboardLayout>
      <div className="py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
          <div className="mb-6">
            <Link href="/question-bank">
              <div className="flex items-center text-primary-600 hover:text-primary-700 cursor-pointer">
                <ChevronLeft className="h-4 w-4 mr-1" />
                Back to Question Bank
              </div>
            </Link>
          </div>
          
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-semibold text-neutral-900">Create New Question</h1>
          </div>

          <div className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Question Classification</CardTitle>
                <CardDescription>Select or create the subject, chapter, and topic for your question</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                  {/* Institute Selection for SUPER_ADMIN */}
                  {user?.role === 'SUPER_ADMIN' && (
                    <div className="md:col-span-3 mb-4">
                      <label className="block text-sm font-medium text-neutral-700 mb-1">Institute</label>
                      <Select value={selectedInstitute?.toString()} onValueChange={(value) => setSelectedInstitute(parseInt(value))}>
                        <SelectTrigger>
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
                      {!selectedInstitute && (
                        <p className="text-sm text-red-500 mt-1">You must select an institute to create questions</p>
                      )}
                    </div>
                  )}
                  
                  {/* Subject Selection */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-sm font-medium text-neutral-700">Subject</label>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowSubjectForm(!showSubjectForm)}
                        className="h-6 text-xs"
                      >
                        {showSubjectForm ? "Cancel" : "New Subject"}
                      </Button>
                    </div>
                    
                    {showSubjectForm ? (
                      <Form {...subjectForm}>
                        <form onSubmit={subjectForm.handleSubmit(handleCreateSubject)} className="space-y-3">
                          <FormField
                            control={subjectForm.control}
                            name="name"
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <Input placeholder="Subject Name" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={subjectForm.control}
                            name="code"
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <Input placeholder="Subject Code (e.g., PHY01)" {...field} />
                                </FormControl>
                                <FormDescription>
                                  Uppercase letters and numbers only
                                </FormDescription>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <Button type="submit" size="sm">Create Subject</Button>
                        </form>
                      </Form>
                    ) : (
                      <Select value={selectedSubject?.toString()} onValueChange={handleSubjectChange}>
                        <SelectTrigger>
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
                    )}
                  </div>

                  {/* Chapter Selection */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-sm font-medium text-neutral-700">Chapter</label>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowChapterForm(!showChapterForm)}
                        className="h-6 text-xs"
                        disabled={!selectedSubject}
                      >
                        {showChapterForm ? "Cancel" : "New Chapter"}
                      </Button>
                    </div>
                    
                    {showChapterForm ? (
                      <Form {...chapterForm}>
                        <form onSubmit={chapterForm.handleSubmit(handleCreateChapter)} className="space-y-3">
                          <FormField
                            control={chapterForm.control}
                            name="name"
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <Input placeholder="Chapter Name" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={chapterForm.control}
                            name="code"
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <Input placeholder="Chapter Code (e.g., CH01)" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={chapterForm.control}
                            name="description"
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <Input placeholder="Description (optional)" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <Button type="submit" size="sm">Create Chapter</Button>
                        </form>
                      </Form>
                    ) : (
                      <Select
                        value={selectedChapter?.toString()}
                        onValueChange={handleChapterChange}
                        disabled={!selectedSubject}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={selectedSubject ? "Select a chapter" : "First select a subject"} />
                        </SelectTrigger>
                        <SelectContent>
                          {chapters.map((chapter) => (
                            <SelectItem key={chapter.id} value={chapter.id.toString()}>
                              {chapter.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>

                  {/* Topic Selection */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-sm font-medium text-neutral-700">Topic (Optional)</label>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowTopicForm(!showTopicForm)}
                        className="h-6 text-xs"
                        disabled={!selectedChapter}
                      >
                        {showTopicForm ? "Cancel" : "New Topic"}
                      </Button>
                    </div>
                    
                    {showTopicForm ? (
                      <Form {...topicForm}>
                        <form onSubmit={topicForm.handleSubmit(handleCreateTopic)} className="space-y-3">
                          <FormField
                            control={topicForm.control}
                            name="name"
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <Input placeholder="Topic Name" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={topicForm.control}
                            name="description"
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <Input placeholder="Description (optional)" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <Button type="submit" size="sm">Create Topic</Button>
                        </form>
                      </Form>
                    ) : (
                      <Select
                        value={selectedTopic?.toString()}
                        onValueChange={handleTopicChange}
                        disabled={!selectedChapter}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={selectedChapter ? "Select a topic" : "First select a chapter"} />
                        </SelectTrigger>
                        <SelectContent>
                          {topics.map((topic) => (
                            <SelectItem key={topic.id} value={topic.id.toString()}>
                              {topic.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="mt-6">
              <Card>
                <CardHeader>
                  <CardTitle>Question Details</CardTitle>
                  <CardDescription>Create your question</CardDescription>
                </CardHeader>
                <CardContent>
                  {selectedSubject && (
                    <QuestionForm
                      instituteId={user?.role === 'SUPER_ADMIN' && selectedInstitute ? selectedInstitute : user?.instituteId as number}
                      subjectId={selectedSubject as number}
                      chapterId={selectedChapter || undefined}
                      topicId={selectedTopic || undefined}
                      onSuccess={() => {
                        // Reset selection state after successful creation
                        setSelectedChapter(undefined);
                        setSelectedTopic(undefined);
                        toast({
                          title: "Success",
                          description: "Question was successfully saved",
                        });
                      }}
                    />
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}