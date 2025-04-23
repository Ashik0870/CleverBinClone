import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { useAuth } from '@/hooks/use-auth';
import { toast } from '@/hooks/use-toast';
import { useTemplates, type CreateTemplateData, type PaperTemplate } from '@/hooks/use-templates';
import { useInstitutes } from '@/hooks/use-institutes';
import { queryClient } from '@/lib/queryClient';
import { X, Save, Plus, Minus } from 'lucide-react';

interface Subject {
  id: number;
  name: string;
  code: string;
}

const templateSchema = z.object({
  name: z.string().min(3, "Name must be at least 3 characters long"),
  description: z.string().optional(),
  subjectId: z.string().optional(),
  duration: z.number().min(5, "Duration must be at least 5 minutes"),
  totalMarks: z.number().min(1, "Total marks must be at least 1"),
  settings: z.object({
    headerText: z.string().optional(),
    footerText: z.string().optional(),
    watermarkText: z.string().optional(),
    difficultyDistribution: z.object({
      easy: z.number().min(0).max(100),
      medium: z.number().min(0).max(100),
      hard: z.number().min(0).max(100),
    }).optional(),
    typeDistribution: z.record(z.string(), z.number()).optional(),
    instructions: z.string().optional(),
    // Add selectedQuestions field to store question IDs
    selectedQuestions: z.array(z.number()).optional(),
    sections: z.array(
      z.object({
        name: z.string(),
        marks: z.number().min(1),
        questionTypes: z.array(z.string()),
      })
    ).optional(),
  }).optional(),
});

type TemplateFormValues = z.infer<typeof templateSchema>;

interface TemplateFormProps {
  subjects: Subject[];
  onCancel?: () => void;
  onSuccess?: () => void;
  existingTemplate?: PaperTemplate;
  submitButtonLabel?: string;
  customSubmit?: (values: any) => Promise<void>;
}

export function TemplateForm({
  subjects,
  onCancel,
  onSuccess,
  existingTemplate,
  submitButtonLabel,
  customSubmit,
}: TemplateFormProps) {
  const { user } = useAuth();
  const { createTemplate, updateTemplate, createTemplateDirect, updateTemplateDirect } = useTemplates();
  const { institutes, isLoading: isLoadingInstitutes } = useInstitutes();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [useSections, setUseSections] = useState(false);
  const [selectedInstitute, setSelectedInstitute] = useState<string>("3"); // Default to Demo Institute
  const [sections, setSections] = useState<Array<{name: string, marks: number, questionTypes: string[]}>>([]);
  const [typeDistribution, setTypeDistribution] = useState<Record<string, number>>({
    MULTIPLE_CHOICE: 30,
    TRUE_FALSE: 20,
    SHORT_ANSWER: 30,
    LONG_ANSWER: 20,
  });

  const questionTypes = [
    { value: 'MULTIPLE_CHOICE', label: 'Multiple Choice' },
    { value: 'TRUE_FALSE', label: 'True/False' },
    { value: 'SHORT_ANSWER', label: 'Short Answer' },
    { value: 'LONG_ANSWER', label: 'Long Answer' },
    { value: 'FILL_IN_BLANK', label: 'Fill in the Blank' },
    { value: 'MATCHING', label: 'Matching' }
  ];

  // Default form values
  const defaultValues: TemplateFormValues = {
    name: '',
    description: '',
    subjectId: undefined,
    duration: 60,
    totalMarks: 100,
    settings: {
      headerText: '',
      footerText: '',
      watermarkText: '',
      difficultyDistribution: {
        easy: 30,
        medium: 50,
        hard: 20,
      },
      typeDistribution: typeDistribution,
      instructions: 'Answer all questions. Each question carries marks as indicated.',
      selectedQuestions: [],
      sections: [],
    },
  };

  // Initialize the form with default values
  const form = useForm<TemplateFormValues>({
    resolver: zodResolver(templateSchema),
    defaultValues: existingTemplate ? {
      name: existingTemplate.name,
      description: existingTemplate.description || '',
      subjectId: existingTemplate.subjectId?.toString(),
      duration: existingTemplate.duration,
      totalMarks: existingTemplate.totalMarks,
      settings: {
        headerText: existingTemplate.settings?.headerText || '',
        footerText: existingTemplate.settings?.footerText || '',
        watermarkText: existingTemplate.settings?.watermarkText || '',
        difficultyDistribution: existingTemplate.settings?.difficultyDistribution || {
          easy: 30,
          medium: 50,
          hard: 20,
        },
        typeDistribution: existingTemplate.settings?.typeDistribution || typeDistribution,
        instructions: existingTemplate.settings?.instructions || 'Answer all questions. Each question carries marks as indicated.',
        selectedQuestions: existingTemplate.settings?.selectedQuestions || [],
        sections: existingTemplate.settings?.sections || [],
      },
    } : defaultValues
  });

  useEffect(() => {
    if (existingTemplate) {
      // Set the selected institute based on the existing template
      if (existingTemplate.instituteId) {
        setSelectedInstitute(existingTemplate.instituteId.toString());
      }
      
      // Handle sections and type distribution
      if (existingTemplate.settings?.sections && existingTemplate.settings.sections.length > 0) {
        setUseSections(true);
        setSections(existingTemplate.settings.sections);
      }
      
      // Make sure we load the type distribution from the template
      if (existingTemplate.settings?.typeDistribution) {
        console.log("Loading type distribution:", existingTemplate.settings.typeDistribution);
        
        // Convert all keys to uppercase to match our constants
        const normalizedTypeDistribution: Record<string, number> = {};
        
        // Handle different naming formats from server and normalize to uppercase 
        Object.entries(existingTemplate.settings.typeDistribution).forEach(([key, value]) => {
          // Map back from database format (mcq_single, etc.) to our constants
          let normalizedKey = key.toUpperCase();
          
          // Handle common variations in naming
          if (key === 'mcq_single' || key === 'mcq_multiple') normalizedKey = 'MULTIPLE_CHOICE';
          if (key === 'short_answer') normalizedKey = 'SHORT_ANSWER';
          if (key === 'long_answer') normalizedKey = 'LONG_ANSWER';
          if (key === 'match_following') normalizedKey = 'MATCHING';
          if (key === 'assertion_reason') normalizedKey = 'TRUE_FALSE';
          
          normalizedTypeDistribution[normalizedKey] = value;
        });
        
        setTypeDistribution(normalizedTypeDistribution);
      }
    }
  }, [existingTemplate]);

  const onSubmit = async (values: TemplateFormValues) => {
    if (!user?.instituteId) {
      toast({
        title: "Error",
        description: "You must be logged in with an institute to create templates",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Use the selected institute or fall back to user's institute or demo institute
      const instituteId = parseInt(selectedInstitute) || user?.instituteId || 3;
      const userId = user?.id || 1;
      
      // Prepare the template data with the EXACT format expected by the API
      // Make sure we include selectedQuestions if they exist
      const selectedQuestions = values.settings?.selectedQuestions || [];
      
      const templateData = {
        instituteId: instituteId,
        name: values.name,
        description: values.description || "",
        subjectId: values.subjectId ? parseInt(values.subjectId) : null,
        duration: values.duration,
        totalMarks: values.totalMarks,
        createdBy: userId, // This is required by the API
        settings: {
          headerText: values.settings?.headerText || "",
          footerText: values.settings?.footerText || "",
          watermarkText: values.settings?.watermarkText || "",
          instructions: values.settings?.instructions || "Answer all questions. Each question carries marks as indicated.",
          difficultyDistribution: {
            easy: values.settings?.difficultyDistribution?.easy || 30,
            medium: values.settings?.difficultyDistribution?.medium || 50,
            hard: values.settings?.difficultyDistribution?.hard || 20
          },
          typeDistribution: useSections ? {} : typeDistribution,
          selectedQuestions: selectedQuestions,
          sections: useSections ? sections : []
        }
      };
      
      // Log the exact data being sent
      console.log("Sending template data:", JSON.stringify(templateData));

      if (customSubmit) {
        await customSubmit(templateData);
      } else {
        // Whether updating existing or creating new, always use direct SQL API
        console.log("Using direct API for template operation");
        try {
          if (existingTemplate) {
            // Update existing template
            const updateData = {
              id: existingTemplate.id,
              ...templateData
            };
            
            // Always use direct SQL API for updates
            const response = await fetch(`/direct-sql-api/direct-templates/${existingTemplate.id}`, {
              method: 'PATCH',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(updateData),
            });
            
            const responseData = await response.json();
            console.log("Direct API update response:", responseData);
            
            if (!response.ok) {
              throw new Error(responseData.message || 'Failed to update template');
            }
            
            toast({
              title: "Success",
              description: "Template updated successfully",
            });
          } else {
            // Create new template
            const response = await fetch('/direct-sql-api/direct-templates', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(templateData),
            });
            
            const responseData = await response.json();
            console.log("Direct API create response:", responseData);
            
            if (!response.ok) {
              throw new Error(responseData.message || 'Failed to create template');
            }
            
            toast({
              title: "Success",
              description: "Template created successfully",
            });
          }
          
          // Invalidate any cached queries to ensure up-to-date data
          queryClient.invalidateQueries({ queryKey: ['/api/paper-templates'] });
        } catch (e) {
          console.error("Direct API call failed:", e);
          throw e;
        }
      }

      // Reset form and call success callback
      if (!existingTemplate) {
        form.reset(defaultValues);
      }
      
      if (onSuccess) {
        onSuccess();
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const addSection = () => {
    setSections([...sections, {
      name: `Section ${sections.length + 1}`,
      marks: 10,
      questionTypes: ['MULTIPLE_CHOICE'],
    }]);
  };

  const removeSection = (index: number) => {
    const newSections = [...sections];
    newSections.splice(index, 1);
    setSections(newSections);
  };

  const updateSection = (index: number, field: string, value: any) => {
    const newSections = [...sections];
    newSections[index] = { ...newSections[index], [field]: value };
    setSections(newSections);
  };

  const handleDifficultyChange = (field: 'easy' | 'medium' | 'hard', value: number[]) => {
    form.setValue(`settings.difficultyDistribution.${field}`, value[0]);
  };

  const handleTypeDistributionChange = (type: string, value: number) => {
    const newDistribution = { ...typeDistribution, [type]: value };
    setTypeDistribution(newDistribution);
  };

  const totalDifficulty = form.watch("settings.difficultyDistribution")
    ? (form.watch("settings.difficultyDistribution.easy") || 0) +
      (form.watch("settings.difficultyDistribution.medium") || 0) +
      (form.watch("settings.difficultyDistribution.hard") || 0)
    : 100;

  const totalTypeDistribution = Object.values(typeDistribution).reduce((sum, value) => sum + value, 0);

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Template Name*</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter template name" {...field} />
                  </FormControl>
                  <FormDescription>
                    A descriptive name for the template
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
                  <FormLabel>Subject (Optional)</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a subject" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="_none_">Any Subject</SelectItem>
                      {subjects.map((subject) => (
                        <SelectItem key={subject.id} value={subject.id.toString()}>
                          {subject.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Limit this template to a specific subject
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          
          <div className="space-y-2 my-4">
            <FormLabel htmlFor="institute">Institute*</FormLabel>
            <Select
              value={selectedInstitute}
              onValueChange={setSelectedInstitute}
            >
              <SelectTrigger id="institute">
                <SelectValue placeholder="Select an institute" />
              </SelectTrigger>
              <SelectContent>
                {isLoadingInstitutes ? (
                  <div className="p-2 text-center">Loading...</div>
                ) : (
                  institutes.map((institute) => (
                    <SelectItem key={institute.id} value={institute.id.toString()}>
                      {institute.name}
                    </SelectItem>
                  ))
                )}
                {!isLoadingInstitutes && (!institutes || institutes.length === 0) && (
                  <>
                    <SelectItem value="2">Suru Test</SelectItem>
                    <SelectItem value="3">Demo Institute</SelectItem>
                  </>
                )}
              </SelectContent>
            </Select>
            <p className="text-[0.8rem] text-muted-foreground">
              Select the institute this template belongs to
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="duration"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Duration (minutes)*</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      min={5}
                      onChange={e => field.onChange(parseInt(e.target.value))}
                      value={field.value}
                    />
                  </FormControl>
                  <FormDescription>
                    The total time allotted for the paper in minutes
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="totalMarks"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Total Marks*</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      min={1}
                      onChange={e => field.onChange(parseInt(e.target.value))}
                      value={field.value}
                    />
                  </FormControl>
                  <FormDescription>
                    The maximum marks for the paper
                  </FormDescription>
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
                    placeholder="Enter template description"
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  A brief description of when and how to use this template
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="settings.instructions"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Instructions (Optional)</FormLabel>
                <FormControl>
                  <Textarea 
                    placeholder="Enter instructions for students"
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  General instructions that will appear on the paper
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FormField
              control={form.control}
              name="settings.headerText"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Header Text (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter header text" {...field} />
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
                    <Input placeholder="Enter footer text" {...field} />
                  </FormControl>
                  <FormDescription>
                    Text to display in the paper footer
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="settings.watermarkText"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Watermark (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter watermark text" {...field} />
                  </FormControl>
                  <FormDescription>
                    Watermark to display on the paper
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="border p-4 rounded-md">
            <h3 className="text-lg font-medium mb-4">Difficulty Distribution</h3>
            <p className={`text-sm mb-2 ${totalDifficulty !== 100 ? 'text-red-500' : 'text-neutral-500'}`}>
              Total: {totalDifficulty}% {totalDifficulty !== 100 && '(should equal 100%)'}
            </p>

            <div className="space-y-6">
              <FormField
                control={form.control}
                name="settings.difficultyDistribution.easy"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between mb-2">
                      <FormLabel>Easy</FormLabel>
                      <span className="text-sm font-medium">{field.value}%</span>
                    </div>
                    <FormControl>
                      <Slider
                        value={[field.value]}
                        min={0}
                        max={100}
                        step={5}
                        onValueChange={(value) => handleDifficultyChange('easy', value)}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="settings.difficultyDistribution.medium"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between mb-2">
                      <FormLabel>Medium</FormLabel>
                      <span className="text-sm font-medium">{field.value}%</span>
                    </div>
                    <FormControl>
                      <Slider
                        value={[field.value]}
                        min={0}
                        max={100}
                        step={5}
                        onValueChange={(value) => handleDifficultyChange('medium', value)}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="settings.difficultyDistribution.hard"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between mb-2">
                      <FormLabel>Hard</FormLabel>
                      <span className="text-sm font-medium">{field.value}%</span>
                    </div>
                    <FormControl>
                      <Slider
                        value={[field.value]}
                        min={0}
                        max={100}
                        step={5}
                        onValueChange={(value) => handleDifficultyChange('hard', value)}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
          </div>

          <div className="flex items-center my-4">
            <input
              type="checkbox"
              id="useSections"
              checked={useSections}
              onChange={() => setUseSections(!useSections)}
              className="mr-2"
            />
            <label htmlFor="useSections" className="text-sm font-medium">
              Use Sections
            </label>
          </div>

          {!useSections && (
            <div className="border p-4 rounded-md">
              <h3 className="text-lg font-medium mb-4">Question Type Distribution</h3>
              <p className={`text-sm mb-2 ${totalTypeDistribution !== 100 ? 'text-red-500' : 'text-neutral-500'}`}>
                Total: {totalTypeDistribution}% {totalTypeDistribution !== 100 && '(should equal 100%)'}
              </p>

              <div className="space-y-6">
                {questionTypes.map((type) => (
                  <div key={type.value}>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-sm font-medium">{type.label}</label>
                      <span className="text-sm font-medium">{typeDistribution[type.value] || 0}%</span>
                    </div>
                    <Slider
                      value={[typeDistribution[type.value] || 0]}
                      min={0}
                      max={100}
                      step={5}
                      onValueChange={(value) => handleTypeDistributionChange(type.value, value[0])}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {useSections && (
            <div className="border p-4 rounded-md">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium">Sections</h3>
                <Button type="button" variant="outline" onClick={addSection} size="sm">
                  <Plus className="h-4 w-4 mr-1" /> Add Section
                </Button>
              </div>

              {sections.length === 0 ? (
                <p className="text-center text-neutral-500 py-4">No sections added. Click 'Add Section' to create sections.</p>
              ) : (
                <div className="space-y-6">
                  {sections.map((section, index) => (
                    <div key={index} className="border p-3 rounded-md">
                      <div className="flex justify-between items-center mb-2">
                        <h4 className="font-medium">Section {index + 1}</h4>
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="sm"
                          onClick={() => removeSection(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                          <label className="block text-sm font-medium mb-1">Section Name</label>
                          <Input 
                            value={section.name} 
                            onChange={(e) => updateSection(index, 'name', e.target.value)}
                            placeholder="Section Name"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-1">Marks</label>
                          <Input 
                            type="number"
                            min={1}
                            value={section.marks} 
                            onChange={(e) => updateSection(index, 'marks', parseInt(e.target.value))}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium mb-1">Question Types</label>
                        <div className="grid grid-cols-2 gap-2">
                          {questionTypes.map((type) => (
                            <div key={type.value} className="flex items-center">
                              <input
                                type="checkbox"
                                id={`section-${index}-type-${type.value}`}
                                checked={section.questionTypes.includes(type.value)}
                                onChange={(e) => {
                                  const types = [...section.questionTypes];
                                  if (e.target.checked) {
                                    if (!types.includes(type.value)) {
                                      types.push(type.value);
                                    }
                                  } else {
                                    const idx = types.indexOf(type.value);
                                    if (idx !== -1) {
                                      types.splice(idx, 1);
                                    }
                                  }
                                  updateSection(index, 'questionTypes', types);
                                }}
                                className="mr-2"
                              />
                              <label 
                                htmlFor={`section-${index}-type-${type.value}`}
                                className="text-sm"
                              >
                                {type.label}
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end space-x-2 pt-4">
            {onCancel && (
              <Button 
                type="button" 
                variant="outline" 
                onClick={onCancel}
              >
                Cancel
              </Button>
            )}
            
            <Button 
              type="submit" 
              disabled={isSubmitting}
            >
              <Save className="h-4 w-4 mr-2" />
              {submitButtonLabel || (existingTemplate ? "Update Template" : "Create Template")}
            </Button>
          </div>
        </div>
      </form>
    </Form>
  );
}