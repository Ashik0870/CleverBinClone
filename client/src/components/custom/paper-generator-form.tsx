import { Button } from "@/components/ui/button";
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
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_LEVELS,
  QUESTION_TYPE_LABELS,
  QUESTION_TYPES,
} from "@/lib/constants";
import { usePapers } from "@/hooks/use-papers";
import { useQuestionBank } from "@/hooks/use-question-bank";
import { useToast } from "@/hooks/use-toast";
import { useInstitutes } from "@/hooks/use-institutes";
import { useTemplates, PaperTemplate } from "@/hooks/use-templates";
import { useAuth } from "@/hooks/use-auth";
import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { QuestionTypeRenderer } from "./question-type-renderer";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon, Loader2 } from "lucide-react";
import { format } from "date-fns";

const formSchema = z.object({
  instituteId: z.number(),
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().optional(),
  examDate: z.date().optional(),
  duration: z.number().min(30, "Duration must be at least 30 minutes"),
  totalMarks: z.number().min(10, "Total marks must be at least 10"),
  subjectId: z.number(),
  instructions: z.string().optional(),
  templateId: z.number().optional(),
  settings: z.object({
    headerText: z.string().optional(),
    footerText: z.string().optional(),
    watermarkText: z.string().optional(),
    difficultyDistribution: z.object({
      easy: z.number().min(0).max(100),
      medium: z.number().min(0).max(100),
      hard: z.number().min(0).max(100),
    }),
    typeDistribution: z.record(z.number().min(0)),
    randomize: z.boolean().default(true),
    showMarks: z.boolean().default(true),
  }),
  selectedQuestions: z.array(z.number()).optional(),
  sectioning: z
    .object({
      useSections: z.boolean().default(false),
      sections: z
        .array(
          z.object({
            name: z.string(),
            marks: z.number(),
            questionTypes: z.array(z.string()),
          }),
        )
        .optional(),
    })
    .optional(),
});

export type PaperFormValues = z.infer<typeof formSchema>;

interface PaperGeneratorFormProps {
  instituteId?: number;
  isSuperAdmin?: boolean;
  onSuccess?: () => void;
}

export function PaperGeneratorForm({
  instituteId,
  isSuperAdmin,
  onSuccess,
}: PaperGeneratorFormProps) {
  const { user } = useAuth(); // Add the useAuth hook to get the current user
  const { createPaper, isCreating } = usePapers();
  const {
    subjects,
    getSubjects,
    questions,
    getQuestions,
    isLoadingQuestions,
    questionsQuery,
  } = useQuestionBank();
  const {
    institutes,
    getInstitutes,
    isLoading: isLoadingInstitutes,
  } = useInstitutes();
  const {
    templates,
    getTemplates,
    isLoading: isLoadingTemplates,
    templatesQuery,
  } = useTemplates();
  const { toast } = useToast();
  const [selectedInstituteId, setSelectedInstituteId] = useState<
    number | undefined
  >(instituteId);
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [selectedTab, setSelectedTab] = useState("auto");
  const [filteredQuestions, setFilteredQuestions] = useState<any[]>([]);
  const [selectedQuestions, setSelectedQuestions] = useState<number[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(
    null,
  );

  const form = useForm<PaperFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      instituteId: instituteId || undefined,
      title: "",
      description: "",
      duration: 180,
      totalMarks: 100,
      instructions:
        "1. Attempt all questions\n2. Each question carries marks as indicated\n3. Answers should be to the point",
      settings: {
        headerText: "",
        footerText: "",
        watermarkText: "",
        difficultyDistribution: {
          easy: 30,
          medium: 50,
          hard: 20,
        },
        typeDistribution: {
          [QUESTION_TYPES.MCQ_SINGLE]: 40,
          [QUESTION_TYPES.MCQ_MULTIPLE]: 20,
          [QUESTION_TYPES.SHORT_ANSWER]: 20,
          [QUESTION_TYPES.LONG_ANSWER]: 20,
          [QUESTION_TYPES.ASSERTION_REASON]: 0,
          [QUESTION_TYPES.MATCH_FOLLOWING]: 0,
          [QUESTION_TYPES.FILL_BLANKS]: 0,
        },
        randomize: true,
        showMarks: true,
      },
      selectedQuestions: [],
      sectioning: {
        useSections: false,
        sections: [
          {
            name: "Section A",
            marks: 40,
            questionTypes: [
              QUESTION_TYPES.MCQ_SINGLE,
              QUESTION_TYPES.MCQ_MULTIPLE,
            ],
          },
          {
            name: "Section B",
            marks: 60,
            questionTypes: [
              QUESTION_TYPES.SHORT_ANSWER,
              QUESTION_TYPES.LONG_ANSWER,
            ],
          },
        ],
      },
    },
  });

  // Load institutes if super admin
  useEffect(() => {
    if (isSuperAdmin) {
      getInstitutes();
    }
  }, [isSuperAdmin, getInstitutes]);

  // Load subjects and update form when institute changes
  useEffect(() => {
    if (selectedInstituteId) {
      getSubjects(selectedInstituteId);
      // Update form institute value
      form.setValue("instituteId", selectedInstituteId);
      // Reset selected template when institute changes
      setSelectedTemplateId(null);
      form.unregister("templateId");
    }
  }, [getSubjects, selectedInstituteId, form]);

  // Load templates when institute changes
  useEffect(() => {
    if (selectedInstituteId) {
      getTemplates(selectedInstituteId);
    }
  }, [getTemplates, selectedInstituteId]);

  // Only set the filters when subject changes - don't call getQuestions directly
  // This will trigger the questionsQuery to run via the React Query pattern
  useEffect(() => {
    if (subjectId && selectedInstituteId) {
      // We only need to call setQuestionFilters here as that will trigger the query
      getQuestions({ instituteId: selectedInstituteId, subjectId });
    }
  }, [getQuestions, selectedInstituteId, subjectId]);

  // Filter questions based on form settings when questions change
  useEffect(() => {
    if (questions.length > 0) {
      setFilteredQuestions(questions);
    }
  }, [questions]);

  // Keep track of the filtered questions when questionsQuery results change
  useEffect(() => {
    if (questionsQuery?.data?.length > 0) {
      setFilteredQuestions(questionsQuery.data);
    }
  }, [questionsQuery.data]);

  // Update form when selected questions change
  useEffect(() => {
    form.setValue("selectedQuestions", selectedQuestions);
  }, [selectedQuestions, form]);

  const handleInstituteChange = (value: string) => {
    const numValue = parseInt(value);
    setSelectedInstituteId(numValue);
    form.setValue("instituteId", numValue);
    // Reset subject when institute changes
    setSubjectId(null);
    // Clear subjectId in form but don't set to undefined
    form.unregister("subjectId");
  };

  const handleSubjectChange = (value: string) => {
    const numValue = parseInt(value);
    setSubjectId(numValue);
    form.setValue("subjectId", numValue);
  };

  const handleTemplateChange = async (value: string) => {
    if (value === "none") {
      setSelectedTemplateId(null);
      form.unregister("templateId");
      return;
    }

    const templateId = parseInt(value);
    setSelectedTemplateId(templateId);
    form.setValue("templateId", templateId);

    // Find the selected template
    const template = templates.find((t) => t.id === templateId);
    if (template) {
      // Apply template settings to form
      if (template.subjectId) {
        form.setValue("subjectId", template.subjectId);
        setSubjectId(template.subjectId);
      }

      form.setValue("duration", template.duration);
      form.setValue("totalMarks", template.totalMarks);

      if (template.settings) {
        // Set header, footer, watermark if available
        if (template.settings.headerText)
          form.setValue("settings.headerText", template.settings.headerText);
        if (template.settings.footerText)
          form.setValue("settings.footerText", template.settings.footerText);
        if (template.settings.watermarkText)
          form.setValue(
            "settings.watermarkText",
            template.settings.watermarkText,
          );

        // Set difficulty distribution if available
        if (template.settings.difficultyDistribution) {
          const dist = template.settings.difficultyDistribution as any;
          // Handle both lowercase and uppercase keys
          const easyValue = dist.easy || dist.EASY || 30;
          const mediumValue = dist.medium || dist.MEDIUM || 50;
          const hardValue = dist.hard || dist.HARD || 20;

          form.setValue("settings.difficultyDistribution.easy", easyValue);
          form.setValue("settings.difficultyDistribution.medium", mediumValue);
          form.setValue("settings.difficultyDistribution.hard", hardValue);
        }

        // Set question type distribution if available
        if (template.settings.typeDistribution) {
          form.setValue(
            "settings.typeDistribution",
            template.settings.typeDistribution,
          );
        }

        // Set instructions if available
        if (template.settings.instructions)
          form.setValue("instructions", template.settings.instructions);

        // Set selected questions if available
        if (
          template.settings.selectedQuestions &&
          Array.isArray(template.settings.selectedQuestions)
        ) {
          const questionIds = template.settings.selectedQuestions
            .map((q) => (typeof q === "number" ? q : parseInt(q.toString())))
            .filter((id) => !isNaN(id));

          if (questionIds.length > 0) {
            setSelectedQuestions(questionIds);
            form.setValue("selectedQuestions", questionIds);

            // If there are preselected questions, switch to manual mode
            if (selectedTab !== "manual") {
              setSelectedTab("manual");
            }

            toast({
              title: "Questions Loaded",
              description: `${questionIds.length} questions from the template have been preselected`,
            });
          }
        }
      }

      toast({
        title: "Template Applied",
        description: `Template "${template.name}" has been applied to the paper`,
      });
    }
  };

  const handleSelectQuestion = (questionId: number, isSelected: boolean) => {
    if (isSelected) {
      setSelectedQuestions((prev) => [...prev, questionId]);
    } else {
      setSelectedQuestions((prev) => prev.filter((id) => id !== questionId));
    }
  };

  const onSubmit = async (values: PaperFormValues) => {
    try {
      console.log("Starting paper creation process...");
      console.log("Current user:", user);

      if (!user) {
        toast({
          title: "Authentication Error",
          description: "You must be logged in to create a paper",
          variant: "destructive",
        });
        return;
      }

      // Validate total distribution percentages
      const totalDifficulty =
        values.settings.difficultyDistribution.easy +
        values.settings.difficultyDistribution.medium +
        values.settings.difficultyDistribution.hard;

      if (totalDifficulty !== 100) {
        toast({
          title: "Invalid Distribution",
          description: "Difficulty distribution must add up to 100%",
          variant: "destructive",
        });
        return;
      }

      const totalTypeDistribution = Object.values(
        values.settings.typeDistribution,
      ).reduce((sum, val) => sum + val, 0);
      if (totalTypeDistribution !== 100) {
        toast({
          title: "Invalid Distribution",
          description: "Question type distribution must add up to 100%",
          variant: "destructive",
        });
        return;
      }

      // For manual selection, ensure questions are selected
      if (
        selectedTab === "manual" &&
        (!selectedQuestions || selectedQuestions.length === 0)
      ) {
        toast({
          title: "No Questions Selected",
          description: "Please select at least one question for the paper",
          variant: "destructive",
        });
        return;
      }

      // Transform selectedQuestions into the format expected by the API
      let questions = [];
      if (
        selectedTab === "manual" &&
        selectedQuestions &&
        selectedQuestions.length > 0
      ) {
        // Convert selectedQuestions array of IDs into array of question objects
        questions = selectedQuestions.map((questionId, index) => {
          return {
            questionId,
            questionNumber: index + 1,
            marks: Math.round(values.totalMarks / selectedQuestions.length), // Distribute marks evenly
            sectionName: "Main", // Default section
          };
        });
      }

      // Prepare paper data - IMPORTANT: Use the selectedQuestions from state, not from values
      const paperData = {
        ...values,
        mode: selectedTab,
        createdBy: user.id, // Use user ID from authenticated user
        questions: questions, // Add questions array in the format API expects
      };

      console.log(
        "Submitting paper with data:",
        JSON.stringify(paperData, null, 2),
      );

      try {
        const result = await createPaper(paperData);
        console.log("Paper creation result:", result);
      } catch (err) {
        console.error("Error in createPaper function:", err);
        throw err;
      }
      toast({
        title: "Success",
        description: "Question paper created successfully",
      });

      if (onSuccess) onSuccess();
    } catch (error) {
      console.log(error);
      toast({
        title: "Error",
        description: "Failed to create question paper. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <Card>
          <CardHeader>
            <CardTitle>Paper Details</CardTitle>
            <CardDescription>
              Enter basic information about the question paper
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {isSuperAdmin && (
              <div className="mb-6">
                <FormField
                  control={form.control}
                  name="instituteId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Institute</FormLabel>
                      <Select
                        onValueChange={(value) => {
                          field.onChange(parseInt(value));
                          handleInstituteChange(value);
                        }}
                        defaultValue={selectedInstituteId?.toString()}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select an institute" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {institutes.map((institute) => (
                            <SelectItem
                              key={institute.id}
                              value={institute.id.toString()}
                            >
                              {institute.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Choose the institute for this question paper
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            {/* Template Selection */}
            {selectedInstituteId && (
              <div className="mb-6">
                <FormField
                  control={form.control}
                  name="templateId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Use Template (Optional)</FormLabel>
                      <Select
                        onValueChange={handleTemplateChange}
                        defaultValue={selectedTemplateId?.toString() || "none"}
                        disabled={isLoadingTemplates || templates.length === 0}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue
                              placeholder={
                                isLoadingTemplates
                                  ? "Loading templates..."
                                  : templates.length === 0
                                    ? "No templates available"
                                    : "Select a template"
                              }
                            />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">
                            None (Create from scratch)
                          </SelectItem>
                          {templates.map((template) => (
                            <SelectItem
                              key={template.id}
                              value={template.id.toString()}
                            >
                              {template.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Selecting a template will pre-fill form fields with
                        template settings
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Paper Title</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. NEET Physics Mock Exam (June 2023)"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Enter a descriptive title for the question paper
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="subjectId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subject</FormLabel>
                    <Select
                      onValueChange={(value) => {
                        field.onChange(parseInt(value));
                        handleSubjectChange(value);
                      }}
                      defaultValue={field.value?.toString()}
                      disabled={!selectedInstituteId || subjects.length === 0}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue
                            placeholder={
                              !selectedInstituteId
                                ? "Select an institute first"
                                : subjects.length === 0
                                  ? "No subjects available"
                                  : "Select a subject"
                            }
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {subjects.map((subject) => (
                          <SelectItem
                            key={subject.id}
                            value={subject.id.toString()}
                          >
                            {subject.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Choose the subject for this question paper
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <FormField
                control={form.control}
                name="totalMarks"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Total Marks</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={10}
                        {...field}
                        onChange={(e) =>
                          field.onChange(parseInt(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="duration"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Duration (minutes)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={30}
                        {...field}
                        onChange={(e) =>
                          field.onChange(parseInt(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="examDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Exam Date (Optional)</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={`w-full pl-3 text-left font-normal ${!field.value && "text-muted-foreground"}`}
                          >
                            {field.value ? (
                              format(field.value, "PPP")
                            ) : (
                              <span>Pick a date</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Brief description of the paper..."
                      className="h-20"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="instructions"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Instructions</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Instructions for students..."
                      className="h-24"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Enter instructions that will appear on the question paper
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Question Selection</CardTitle>
            <CardDescription>
              Choose how questions should be selected for the paper
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="auto" onValueChange={setSelectedTab}>
              <TabsList className="w-full mb-6">
                <TabsTrigger value="auto" className="flex-1">
                  Automatic Generation
                </TabsTrigger>
                <TabsTrigger value="manual" className="flex-1">
                  Manual Selection
                </TabsTrigger>
              </TabsList>

              <TabsContent value="auto">
                <div className="space-y-8">
                  <div>
                    <h3 className="text-lg font-medium mb-4">
                      Difficulty Distribution (%)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <FormField
                        control={form.control}
                        name="settings.difficultyDistribution.easy"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Easy ({field.value}%)</FormLabel>
                            <FormControl>
                              <Slider
                                value={[field.value]}
                                min={0}
                                max={100}
                                step={5}
                                onValueChange={(value) =>
                                  field.onChange(value[0])
                                }
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="settings.difficultyDistribution.medium"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Medium ({field.value}%)</FormLabel>
                            <FormControl>
                              <Slider
                                value={[field.value]}
                                min={0}
                                max={100}
                                step={5}
                                onValueChange={(value) =>
                                  field.onChange(value[0])
                                }
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="settings.difficultyDistribution.hard"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Hard ({field.value}%)</FormLabel>
                            <FormControl>
                              <Slider
                                value={[field.value]}
                                min={0}
                                max={100}
                                step={5}
                                onValueChange={(value) =>
                                  field.onChange(value[0])
                                }
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="text-sm text-right mt-2">
                      Total:{" "}
                      {form.watch("settings.difficultyDistribution.easy") +
                        form.watch("settings.difficultyDistribution.medium") +
                        form.watch("settings.difficultyDistribution.hard")}
                      %
                      {form.watch("settings.difficultyDistribution.easy") +
                        form.watch("settings.difficultyDistribution.medium") +
                        form.watch("settings.difficultyDistribution.hard") !==
                        100 && (
                        <span className="text-red-500 ml-2">
                          (Must be 100%)
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-medium mb-4">
                      Question Type Distribution (%)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {Object.entries(QUESTION_TYPE_LABELS).map(
                        ([type, label]) => (
                          <FormField
                            key={type}
                            control={form.control}
                            name={`settings.typeDistribution.${type}`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>
                                  {label} ({field.value}%)
                                </FormLabel>
                                <FormControl>
                                  <Slider
                                    value={[field.value]}
                                    min={0}
                                    max={100}
                                    step={5}
                                    onValueChange={(value) =>
                                      field.onChange(value[0])
                                    }
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        ),
                      )}
                    </div>

                    <div className="text-sm text-right mt-2">
                      Total:{" "}
                      {Object.values(
                        form.watch("settings.typeDistribution"),
                      ).reduce((sum, val) => sum + val, 0)}
                      %
                      {Object.values(
                        form.watch("settings.typeDistribution"),
                      ).reduce((sum, val) => sum + val, 0) !== 100 && (
                        <span className="text-red-500 ml-2">
                          (Must be 100%)
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="settings.randomize"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>Randomize Questions</FormLabel>
                            <FormDescription>
                              Shuffle questions to create unique paper
                            </FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="settings.showMarks"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>Show Marks</FormLabel>
                            <FormDescription>
                              Display marks for each question on the paper
                            </FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="manual">
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-medium">Available Questions</h3>
                    <div className="text-sm">
                      Selected: {selectedQuestions.length} questions | Total
                      marks:{" "}
                      {selectedQuestions.reduce((sum, id) => {
                        const question = questions.find((q) => q.id === id);
                        return sum + (question?.marks || 0);
                      }, 0)}
                    </div>
                  </div>

                  {isLoadingQuestions ? (
                    <div className="flex justify-center items-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin mr-2" />
                      <span>Loading questions...</span>
                    </div>
                  ) : filteredQuestions.length === 0 ? (
                    <div className="text-center py-8 text-neutral-500">
                      No questions found. Please select a subject or add
                      questions to your question bank.
                    </div>
                  ) : (
                    <div className="border rounded-md">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-[50px]">Select</TableHead>
                            <TableHead>Question</TableHead>
                            <TableHead className="w-[120px]">Type</TableHead>
                            <TableHead className="w-[100px]">
                              Difficulty
                            </TableHead>
                            <TableHead className="w-[80px]">Marks</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredQuestions.map((question) => (
                            <TableRow key={question.id}>
                              <TableCell>
                                <Checkbox
                                  checked={selectedQuestions.includes(
                                    question.id,
                                  )}
                                  onCheckedChange={(checked) =>
                                    handleSelectQuestion(question.id, !!checked)
                                  }
                                />
                              </TableCell>
                              <TableCell>
                                <Accordion
                                  type="single"
                                  collapsible
                                  className="w-full"
                                >
                                  <AccordionItem
                                    value={`question-${question.id}`}
                                    className="border-none"
                                  >
                                    <AccordionTrigger className="py-0">
                                      <div className="text-left">
                                        {question.content.substring(0, 100)}
                                        {question.content.length > 100
                                          ? "..."
                                          : ""}
                                      </div>
                                    </AccordionTrigger>
                                    <AccordionContent>
                                      <div className="py-2">
                                        <QuestionTypeRenderer
                                          question={question}
                                        />
                                      </div>
                                    </AccordionContent>
                                  </AccordionItem>
                                </Accordion>
                              </TableCell>
                              <TableCell>
                                {
                                  QUESTION_TYPE_LABELS[
                                    question.type as keyof typeof QUESTION_TYPE_LABELS
                                  ]
                                }
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant={
                                    question.difficulty ===
                                    DIFFICULTY_LEVELS.EASY
                                      ? "success"
                                      : question.difficulty ===
                                          DIFFICULTY_LEVELS.MEDIUM
                                        ? "warning"
                                        : "destructive"
                                  }
                                >
                                  {
                                    DIFFICULTY_LABELS[
                                      question.difficulty as keyof typeof DIFFICULTY_LABELS
                                    ]
                                  }
                                </Badge>
                              </TableCell>
                              <TableCell>{question.marks}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Branding and Formatting</CardTitle>
            <CardDescription>
              Customize the appearance of your question paper
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="settings.headerText"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Header Text (Optional)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. Annual Examination 2023"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Text to display in the paper header
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="settings.footerText"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Footer Text (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. © 2023 ExamBoard" {...field} />
                    </FormControl>
                    <FormDescription>
                      Text to display in the paper footer
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="mt-6">
              <FormField
                control={form.control}
                name="settings.watermarkText"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Watermark (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. CONFIDENTIAL" {...field} />
                    </FormControl>
                    <FormDescription>
                      Text to display as watermark on the paper
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={isCreating}
            className="w-full md:w-auto"
          >
            {isCreating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating Paper...
              </>
            ) : (
              "Generate Question Paper"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}
