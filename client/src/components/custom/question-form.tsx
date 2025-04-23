import { Button } from "@/components/ui/button";
import { 
  Form, 
  FormControl, 
  FormDescription, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DIFFICULTY_LABELS, DIFFICULTY_LEVELS, QUESTION_TYPE_LABELS, QUESTION_TYPES } from "@/lib/constants";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useQuestionBank } from "@/hooks/use-question-bank";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Checkbox } from "@/components/ui/checkbox";

// Define schemas for different option types
const mcqOptionSchema = z.object({
  id: z.string(),
  text: z.string().min(1, "Option text is required"),
  isCorrect: z.boolean().default(false)
});

const matchItemSchema = z.object({
  left: z.string().min(1, "Left column text is required"),
  right: z.string().min(1, "Right column text is required")
});

// Main form schema
const formSchema = z.object({
  id: z.number().optional(), // For existing questions
  instituteId: z.number(),
  subjectId: z.number(),
  chapterId: z.number().optional(),
  topicId: z.number().optional(),
  type: z.enum([
    QUESTION_TYPES.MCQ_SINGLE, 
    QUESTION_TYPES.MCQ_MULTIPLE, 
    QUESTION_TYPES.SHORT_ANSWER, 
    QUESTION_TYPES.LONG_ANSWER, 
    QUESTION_TYPES.ASSERTION_REASON, 
    QUESTION_TYPES.MATCH_FOLLOWING, 
    QUESTION_TYPES.FILL_BLANKS
  ]),
  difficulty: z.enum([
    DIFFICULTY_LEVELS.EASY,
    DIFFICULTY_LEVELS.MEDIUM,
    DIFFICULTY_LEVELS.HARD
  ]),
  marks: z.number().min(1, "Marks must be at least 1"),
  content: z.string().min(1, "Question content is required"),
  options: z.object({
    choices: z.array(mcqOptionSchema).optional(),
    matchItems: z.array(matchItemSchema).optional(),
    correctAnswers: z.array(z.string()).optional(),
    solution: z.string().optional()
  })
});

export type QuestionFormValues = z.infer<typeof formSchema>;

const defaultMcqOptions = [
  { id: "1", text: "", isCorrect: false },
  { id: "2", text: "", isCorrect: false },
  { id: "3", text: "", isCorrect: false },
  { id: "4", text: "", isCorrect: false }
];

const defaultMatchItems = [
  { left: "", right: "" },
  { left: "", right: "" },
  { left: "", right: "" },
  { left: "", right: "" }
];

interface QuestionFormProps {
  // Original props
  instituteId?: number;
  subjectId?: number;
  chapterId?: number;
  topicId?: number;
  initialData?: QuestionFormValues;
  onSuccess?: () => void;
  
  // New props for edit page
  defaultValues?: any;
  onSubmit?: (data: any) => void;
  submitButtonLabel?: string;
  submitButtonIcon?: React.ReactNode;
  isSubmitting?: boolean;
  showCancelButton?: boolean;
  onCancel?: () => void;
}

export function QuestionForm({ 
  // Handle both sets of props
  instituteId, 
  subjectId, 
  chapterId, 
  topicId, 
  initialData,
  defaultValues,
  onSuccess,
  onSubmit: customSubmit,
  submitButtonLabel,
  submitButtonIcon,
  isSubmitting,
  showCancelButton,
  onCancel
}: QuestionFormProps) {
  const { createQuestion, updateQuestion, deleteQuestion, isCreatingQuestion } = useQuestionBank();
  const { toast } = useToast();
  
  // Use either the initialData or defaultValues prop
  const formValues = initialData || defaultValues;
  
  const [questionType, setQuestionType] = useState(formValues?.type || QUESTION_TYPES.MCQ_SINGLE);
  const [isDeleting, setIsDeleting] = useState(false);
  
  const form = useForm<QuestionFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: formValues || {
      instituteId: instituteId || 0,
      subjectId: subjectId || 0,
      chapterId,
      topicId,
      type: QUESTION_TYPES.MCQ_SINGLE,
      difficulty: DIFFICULTY_LEVELS.MEDIUM,
      marks: 1,
      content: "",
      options: {
        choices: defaultMcqOptions,
        correctAnswers: [],
        solution: ""
      }
    }
  });

  const handleTypeChange = (value: any) => {
    setQuestionType(value);
    
    // Reset options based on question type
    if (value === QUESTION_TYPES.MCQ_SINGLE || value === QUESTION_TYPES.MCQ_MULTIPLE) {
      form.setValue("options", {
        ...form.getValues().options,
        choices: defaultMcqOptions,
      });
    } else if (value === QUESTION_TYPES.MATCH_FOLLOWING) {
      form.setValue("options", {
        ...form.getValues().options,
        matchItems: defaultMatchItems,
      });
    } else {
      form.setValue("options", {
        ...form.getValues().options,
        correctAnswers: [""],
      });
    }
  };

  const onSubmit = async (values: QuestionFormValues) => {
    console.log('QuestionForm submitting with values:', values);
    
    // Determine if we're creating or updating
    const isUpdate = !!formValues?.id;
    
    try {
      // Validate options based on question type
      if (
        (values.type === QUESTION_TYPES.MCQ_SINGLE || values.type === QUESTION_TYPES.MCQ_MULTIPLE) &&
        (!values.options.choices || values.options.choices.length === 0)
      ) {
        form.setError("options.choices", { message: "At least one option is required" });
        return;
      }

      if (values.type === QUESTION_TYPES.MCQ_SINGLE) {
        const correctCount = values.options.choices?.filter(c => c.isCorrect).length || 0;
        if (correctCount !== 1) {
          form.setError("options.choices", { message: "Exactly one option must be marked as correct" });
          return;
        }
      }

      if (values.type === QUESTION_TYPES.MCQ_MULTIPLE) {
        const correctCount = values.options.choices?.filter(c => c.isCorrect).length || 0;
        if (correctCount === 0) {
          form.setError("options.choices", { message: "At least one option must be marked as correct" });
          return;
        }
      }

      if (
        values.type === QUESTION_TYPES.MATCH_FOLLOWING &&
        (!values.options.matchItems || values.options.matchItems.length === 0)
      ) {
        form.setError("options.matchItems", { message: "At least one match item is required" });
        return;
      }
      
      // If a custom submit handler was provided, use that
      if (customSubmit) {
        console.log('Using custom submit handler with values:', values);
        await customSubmit(values);
      } 
      // Otherwise use the default behavior
      else {
        console.log('Using default submit handler');
        // Use the appropriate function based on whether we're updating or creating
        if (isUpdate && formValues?.id) {
          console.log('Updating question with ID:', formValues.id);
          await updateQuestion(formValues.id, values);
        } else {
          await createQuestion(values);
        }
        
        toast({
          title: "Success",
          description: isUpdate ? "Question updated successfully" : "Question created successfully",
        });
      }
      
      if (onSuccess) onSuccess();
      
      // Only reset form if not updating
      if (!isUpdate) {
        form.reset({
          instituteId: instituteId || 0,
          subjectId: subjectId || 0,
          chapterId,
          topicId,
          type: QUESTION_TYPES.MCQ_SINGLE,
          difficulty: DIFFICULTY_LEVELS.MEDIUM,
          marks: 1,
          content: "",
          options: {
            choices: defaultMcqOptions,
            correctAnswers: [],
            solution: ""
          }
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: isUpdate ? "Failed to update question. Please try again." : "Failed to create question. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Question Type</FormLabel>
                <Select
                  onValueChange={(value) => {
                    field.onChange(value);
                    handleTypeChange(value);
                  }}
                  defaultValue={field.value}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select question type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {Object.entries(QUESTION_TYPE_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>
                  Select the type of question you want to create
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="difficulty"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Difficulty Level</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select difficulty" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {Object.entries(DIFFICULTY_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>
                  Choose the difficulty level of the question
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="marks"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Marks</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={1}
                  {...field}
                  onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                />
              </FormControl>
              <FormDescription>
                Assign marks for this question
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="content"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Question Content</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Enter your question here..."
                  className="h-24"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Write your question. Use HTML tags if you need formatting.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Different options based on question type */}
        <Card>
          <CardContent className="pt-6">
            <h3 className="text-lg font-semibold mb-4">Options</h3>
            <Separator className="mb-4" />

            {/* MCQ Options */}
            {(questionType === QUESTION_TYPES.MCQ_SINGLE || questionType === QUESTION_TYPES.MCQ_MULTIPLE) && (
              <div className="space-y-4">
                {form.watch("options.choices")?.map((option, index) => (
                  <div key={option.id} className="flex items-start space-x-2">
                    <FormField
                      control={form.control}
                      name={`options.choices.${index}.isCorrect`}
                      render={({ field }) => (
                        <FormItem className="flex items-center space-x-2 space-y-0 pt-2">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={(checked) => {
                                // For single correct, uncheck all others
                                if (questionType === QUESTION_TYPES.MCQ_SINGLE && checked) {
                                  const choices = [...(form.getValues().options.choices || [])];
                                  choices.forEach((c, i) => {
                                    if (i !== index) {
                                      form.setValue(`options.choices.${i}.isCorrect`, false);
                                    }
                                  });
                                }
                                field.onChange(checked);
                              }}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name={`options.choices.${index}.text`}
                      render={({ field }) => (
                        <FormItem className="flex-1">
                          <FormControl>
                            <Input
                              placeholder={`Option ${index + 1}`}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const choices = [...(form.getValues().options.choices || []), { id: Date.now().toString(), text: "", isCorrect: false }];
                    form.setValue("options.choices", choices);
                  }}
                >
                  Add Option
                </Button>
              </div>
            )}

            {/* Match the Following */}
            {questionType === QUESTION_TYPES.MATCH_FOLLOWING && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 mb-2">
                  <div className="text-center font-medium">Column A</div>
                  <div className="text-center font-medium">Column B</div>
                </div>
                {form.watch("options.matchItems")?.map((item, index) => (
                  <div key={index} className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name={`options.matchItems.${index}.left`}
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              placeholder={`Item ${index + 1}`}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`options.matchItems.${index}.right`}
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              placeholder={`Match ${index + 1}`}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const matchItems = [...(form.getValues().options.matchItems || []), { left: "", right: "" }];
                    form.setValue("options.matchItems", matchItems);
                  }}
                >
                  Add Match Item
                </Button>
              </div>
            )}

            {/* Short Answer, Long Answer, Fill in the Blanks, Assertion-Reason */}
            {[
              QUESTION_TYPES.SHORT_ANSWER,
              QUESTION_TYPES.LONG_ANSWER,
              QUESTION_TYPES.FILL_BLANKS,
              QUESTION_TYPES.ASSERTION_REASON
            ].includes(questionType as any) && (
              <FormField
                control={form.control}
                name="options.correctAnswers.0"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Correct Answer</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter the correct answer..."
                        className="h-24"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {/* Solution field (common for all types) */}
            <div className="mt-6">
              <FormField
                control={form.control}
                name="options.solution"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Solution (Optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Provide a detailed solution or explanation..."
                        className="h-24"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Add a detailed solution or explanation for this question
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-between">
          {/* Delete button for existing questions */}
          {formValues?.id !== undefined && !showCancelButton && (
            <Button 
              type="button" 
              variant="destructive" 
              disabled={isDeleting}
              onClick={async () => {
                if (confirm("Are you sure you want to delete this question?") && formValues.id !== undefined) {
                  try {
                    setIsDeleting(true);
                    await deleteQuestion(formValues.id);
                    toast({
                      title: "Success",
                      description: "Question deleted successfully",
                    });
                    if (onSuccess) onSuccess();
                  } catch (error) {
                    console.error("Failed to delete question:", error);
                  } finally {
                    setIsDeleting(false);
                  }
                }
              }}
            >
              {isDeleting ? "Deleting..." : "Delete Question"}
            </Button>
          )}
          
          {/* Cancel button for edit page */}
          {showCancelButton && (
            <Button 
              type="button" 
              variant="outline"
              onClick={onCancel}
            >
              Cancel
            </Button>
          )}
          
          {/* Submit button */}
          <Button 
            type="button" 
            disabled={isSubmitting || isCreatingQuestion}
            onClick={(e) => {
              e.preventDefault();
              console.log('Manual submit button clicked');
              const values = form.getValues();
              console.log('Form values:', values);
              
              if (customSubmit) {
                console.log('Using custom submit handler');
                customSubmit(values);
              } else {
                console.log('Using default form submission');
                form.handleSubmit(onSubmit)();
              }
            }}
          >
            {submitButtonIcon}
            {submitButtonLabel || (isCreatingQuestion ? "Creating..." : formValues?.id ? "Update Question" : "Create Question")}
          </Button>
        </div>
      </form>
    </Form>
  );
}
