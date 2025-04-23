import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { FileText, Plus, Search, Copy, Calendar, Clock, Edit, Trash2, ChevronDown, Copy as DuplicateIcon, Building } from "lucide-react";
import { useQuestionBank } from "@/hooks/use-question-bank";
import { TemplateForm } from "@/components/custom/template-form";
import { useTemplates, type PaperTemplate } from "@/hooks/use-templates";
import { useInstitutes, type Institute } from "@/hooks/use-institutes";
import { USER_ROLES } from "@shared/schema";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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

const createTemplateSchema = z.object({
  name: z.string().min(3, "Name must be at least 3 characters"),
  description: z.string().optional(),
  subjectId: z.string().optional(),
  duration: z.number().min(30, "Duration must be at least 30 minutes"),
  totalMarks: z.number().min(10, "Total marks must be at least 10"),
  settings: z.object({
    instructions: z.string().optional(),
    headerText: z.string().optional(),
    footerText: z.string().optional(),
    watermarkText: z.string().optional(),
    difficultyDistribution: z.object({
      easy: z.number().min(0).max(100),
      medium: z.number().min(0).max(100),
      hard: z.number().min(0).max(100)
    }),
    typeDistribution: z.record(z.number().min(0))
  })
});

type CreateTemplateFormValues = z.infer<typeof createTemplateSchema>;

export default function TemplatesIndex() {
  const { user } = useAuth();
  const { getSubjects, subjects } = useQuestionBank();
  const { 
    templates, 
    isLoading, 
    getTemplates,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    createTemplateDirect,
    updateTemplateDirect, 
    deleteTemplateDirect 
  } = useTemplates();
  const { institutes, getInstitutes } = useInstitutes();
  
  // State for super admin institute selection
  const [selectedInstituteId, setSelectedInstituteId] = useState<number | null>(
    user?.instituteId || null
  );
  
  // Form setup for create/edit template
  const form = useForm<CreateTemplateFormValues>({
    resolver: zodResolver(createTemplateSchema),
    defaultValues: {
      name: "",
      description: "",
      subjectId: undefined,
      duration: 180,
      totalMarks: 100,
      settings: {
        instructions: "",
        headerText: "",
        footerText: "",
        watermarkText: "",
        difficultyDistribution: {
          easy: 30,
          medium: 50,
          hard: 20
        },
        typeDistribution: {}
      }
    }
  });
  
  const [searchTerm, setSearchTerm] = useState("");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [currentTemplate, setCurrentTemplate] = useState<PaperTemplate | null>(null);

  // Fetch institutes for SUPER_ADMIN (only once when component mounts)
  useEffect(() => {
    if (user?.role === USER_ROLES.SUPER_ADMIN) {
      getInstitutes();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.role]);

  // Handle institute change for super admin
  useEffect(() => {
    const instituteId = selectedInstituteId || user?.instituteId;
    if (instituteId) {
      getSubjects(instituteId);
      getTemplates(instituteId);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedInstituteId, user?.instituteId]);

  const handleOpenEditDialog = (template: PaperTemplate) => {
    setCurrentTemplate(template);
    setShowEditDialog(true);
  };

  const handleOpenDeleteDialog = (template: PaperTemplate) => {
    setCurrentTemplate(template);
    setShowDeleteDialog(true);
  };

  const handleDeleteTemplate = async () => {
    if (!currentTemplate) return;
    
    try {
      // Try the authenticated API first
      try {
        await deleteTemplate(currentTemplate.id);
      } catch (error) {
        // Fallback to direct SQL API
        await deleteTemplateDirect.mutateAsync(currentTemplate.id);
      }
      
      toast({
        title: "Success",
        description: "Template deleted successfully",
      });
      
      // Refresh templates and close dialog
      const instituteId = user?.role === USER_ROLES.SUPER_ADMIN 
        ? selectedInstituteId 
        : user?.instituteId;
      
      if (instituteId) {
        getTemplates(instituteId);
      }
      setShowDeleteDialog(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete template",
        variant: "destructive",
      });
    }
  };

  const handleDuplicateTemplate = (template: PaperTemplate) => {
    const duplicatedTemplate = {
      ...template,
      id: undefined,
      name: `${template.name} (Copy)`,
      createdAt: undefined,
      updatedAt: undefined,
      createdBy: user?.id,
    };
    
    setCurrentTemplate(duplicatedTemplate as PaperTemplate);
    setShowCreateDialog(true);
  };

  const filteredTemplates = searchTerm.length > 0
    ? templates.filter(t => 
        t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.description?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : templates;
  
  const handleUseTemplate = (templateId: number) => {
    // Navigate to paper creation page with template ID
    window.location.href = `/paper-generator/create?templateId=${templateId}`;
  };
  
  // Reset form based on current template or to empty
  useEffect(() => {
    if (showCreateDialog) {
      if (currentTemplate) {
        // Convert subjectId to string for the form if it exists
        const subjectIdStr = currentTemplate.subjectId ? currentTemplate.subjectId.toString() : undefined;
        
        form.reset({
          name: currentTemplate.name,
          description: currentTemplate.description || "",
          subjectId: subjectIdStr,
          duration: currentTemplate.duration,
          totalMarks: currentTemplate.totalMarks,
          settings: {
            instructions: currentTemplate.settings.instructions || "",
            headerText: currentTemplate.settings.headerText || "",
            footerText: currentTemplate.settings.footerText || "",
            watermarkText: currentTemplate.settings.watermarkText || "",
            difficultyDistribution: {
              easy: currentTemplate.settings.difficultyDistribution?.easy || 30,
              medium: currentTemplate.settings.difficultyDistribution?.medium || 50,
              hard: currentTemplate.settings.difficultyDistribution?.hard || 20
            },
            typeDistribution: currentTemplate.settings.typeDistribution || {}
          }
        });
      } else {
        // Reset to default values
        form.reset({
          name: "",
          description: "",
          subjectId: undefined,
          duration: 180,
          totalMarks: 100,
          settings: {
            instructions: "",
            headerText: "",
            footerText: "",
            watermarkText: "",
            difficultyDistribution: {
              easy: 30,
              medium: 50,
              hard: 20
            },
            typeDistribution: {}
          }
        });
      }
    }
  }, [showCreateDialog, currentTemplate, form]);
  
  // Handle form submission for creating a template
  const handleCreateTemplate = async (data: CreateTemplateFormValues) => {
    // For super admin, use the selected institute
    const instituteId = user?.role === USER_ROLES.SUPER_ADMIN 
      ? selectedInstituteId 
      : user?.instituteId;
      
    if (!instituteId) {
      toast({
        title: "Error",
        description: "Please select an institution",
        variant: "destructive",
      });
      return;
    }
    
    try {
      // Convert subjectId from string to number if not undefined
      const subjectId = data.subjectId ? parseInt(data.subjectId) : undefined;
      
      const templateData = {
        instituteId,
        name: data.name,
        description: data.description,
        subjectId: subjectId,
        duration: data.duration,
        totalMarks: data.totalMarks,
        settings: data.settings
      };
      
      if (currentTemplate?.id) {
        // Update existing template
        try {
          await updateTemplate({
            id: currentTemplate.id,
            ...templateData
          });
        } catch (error) {
          // Fallback to direct SQL API
          await updateTemplateDirect.mutateAsync({
            id: currentTemplate.id,
            ...templateData
          });
        }
        
        toast({
          title: "Success",
          description: "Template updated successfully",
        });
      } else {
        // Create new template
        try {
          await createTemplate(templateData);
        } catch (error) {
          // Fallback to direct SQL API
          await createTemplateDirect.mutateAsync(templateData);
        }
        
        toast({
          title: "Success",
          description: "Template created successfully",
        });
      }
      
      // Refresh templates and close dialog
      const refreshInstituteId = user?.role === USER_ROLES.SUPER_ADMIN 
        ? selectedInstituteId 
        : user?.instituteId;
        
      if (refreshInstituteId) {
        getTemplates(refreshInstituteId);
      }
      setShowCreateDialog(false);
      setCurrentTemplate(null);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to save template",
        variant: "destructive",
      });
    }
  };

  return (
    <DashboardLayout>
      <div className="py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-semibold text-neutral-900">Paper Templates</h1>
            <Button onClick={() => setShowCreateDialog(true)}>
              <Plus className="mr-2 h-4 w-4" /> Create Template
            </Button>
          </div>
          
          {/* Institute selector for super admin */}
          {user?.role === USER_ROLES.SUPER_ADMIN && (
            <div className="mt-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <Building className="h-5 w-5 text-primary" />
                    <div className="flex-1">
                      <label htmlFor="institute-select" className="text-sm font-medium mb-1 block">
                        Select Institution
                      </label>
                      <Select
                        value={selectedInstituteId?.toString() || ""}
                        onValueChange={(value) => setSelectedInstituteId(parseInt(value))}
                      >
                        <SelectTrigger id="institute-select">
                          <SelectValue placeholder="Select an institution" />
                        </SelectTrigger>
                        <SelectContent>
                          {institutes.map((institute) => (
                            <SelectItem key={institute.id} value={institute.id.toString()}>
                              {institute.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <div className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Search Templates</CardTitle>
                <CardDescription>Find paper templates by name or description</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="relative">
                  <Input
                    placeholder="Search templates..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pr-10"
                  />
                  <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-neutral-400" />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {isLoading ? (
                // Loading skeletons
                Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="bg-white rounded-lg shadow overflow-hidden animate-pulse">
                    <div className="h-24 bg-gray-200"></div>
                    <div className="p-4">
                      <div className="h-6 bg-gray-200 rounded mb-3 w-3/4"></div>
                      <div className="h-4 bg-gray-200 rounded mb-2 w-full"></div>
                      <div className="h-4 bg-gray-200 rounded mb-2 w-5/6"></div>
                      <div className="h-10 bg-gray-200 rounded mt-4"></div>
                    </div>
                  </div>
                ))
              ) : filteredTemplates.length === 0 ? (
                <div className="col-span-full text-center py-12 bg-white rounded-lg shadow">
                  <FileText className="mx-auto h-12 w-12 text-neutral-400 mb-4" />
                  <h3 className="text-lg font-medium mb-1">No Templates Found</h3>
                  <p className="text-neutral-500 mb-4">Create your first template to get started</p>
                  <Button onClick={() => setShowCreateDialog(true)}>
                    <Plus className="mr-2 h-4 w-4" /> Create Template
                  </Button>
                </div>
              ) : (
                // Actual templates
                filteredTemplates.map((template) => (
                  <Card key={template.id} className="overflow-hidden">
                    <div className="h-24 bg-gradient-to-r from-primary-100 to-primary-50 flex items-center justify-center">
                      <FileText className="h-12 w-12 text-primary-600" />
                    </div>
                    <CardHeader>
                      <CardTitle>{template.name}</CardTitle>
                      <CardDescription>
                        {template.subjectId && subjects.find(s => s.id === template.subjectId)?.name && (
                          <Badge variant="outline" className="mb-2">
                            {subjects.find(s => s.id === template.subjectId)?.name}
                          </Badge>
                        )}
                        <div className="flex items-center space-x-4 mt-2 text-sm text-neutral-500">
                          <div className="flex items-center">
                            <Calendar className="h-4 w-4 mr-1" />
                            <span>{template.totalMarks} marks</span>
                          </div>
                          <div className="flex items-center">
                            <Clock className="h-4 w-4 mr-1" />
                            <span>{template.duration} min</span>
                          </div>
                        </div>
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {template.description && (
                        <p className="text-sm text-neutral-600 mb-4">
                          {template.description.length > 100 
                            ? `${template.description.substring(0, 100)}...` 
                            : template.description}
                        </p>
                      )}
                      
                      <div className="space-y-2">
                        <div className="text-xs font-medium text-neutral-500">Difficulty Distribution:</div>
                        <div className="flex h-2 overflow-hidden bg-neutral-200 rounded">
                          {template.settings.difficultyDistribution?.easy && (
                            <div 
                              className="bg-green-500" 
                              style={{ width: `${template.settings.difficultyDistribution.easy}%` }}
                              title={`Easy: ${template.settings.difficultyDistribution.easy}%`}
                            ></div>
                          )}
                          {template.settings.difficultyDistribution?.medium && (
                            <div 
                              className="bg-yellow-500" 
                              style={{ width: `${template.settings.difficultyDistribution.medium}%` }}
                              title={`Medium: ${template.settings.difficultyDistribution.medium}%`}
                            ></div>
                          )}
                          {template.settings.difficultyDistribution?.hard && (
                            <div 
                              className="bg-red-500" 
                              style={{ width: `${template.settings.difficultyDistribution.hard}%` }}
                              title={`Hard: ${template.settings.difficultyDistribution.hard}%`}
                            ></div>
                          )}
                        </div>
                        <div className="flex justify-between text-xs text-neutral-500">
                          <span>Easy: {template.settings.difficultyDistribution?.easy || 0}%</span>
                          <span>Medium: {template.settings.difficultyDistribution?.medium || 0}%</span>
                          <span>Hard: {template.settings.difficultyDistribution?.hard || 0}%</span>
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter className="flex justify-between space-x-2">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm">
                            Actions <ChevronDown className="ml-2 h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start">
                          <DropdownMenuItem onClick={() => handleOpenEditDialog(template)}>
                            <Edit className="mr-2 h-4 w-4" /> Edit Template
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDuplicateTemplate(template)}>
                            <DuplicateIcon className="mr-2 h-4 w-4" /> Duplicate
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => handleOpenDeleteDialog(template)} className="text-red-600">
                            <Trash2 className="mr-2 h-4 w-4" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                      <Link href={`/paper-generator/create?templateId=${template.id}`}>
                        <Button>
                          <Copy className="mr-2 h-4 w-4" /> Use Template
                        </Button>
                      </Link>
                    </CardFooter>
                  </Card>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Create Template Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{currentTemplate?.id ? "Edit Template" : "Create New Paper Template"}</DialogTitle>
            <DialogDescription>
              {currentTemplate?.id ? "Update template settings" : "Define a reusable template for generating question papers"}
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleCreateTemplate)} className="space-y-6">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Template Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. NEET Physics Standard Template" {...field} />
                      </FormControl>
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
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a subject" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="any_subject">Any Subject</SelectItem>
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

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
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
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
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
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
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
                        placeholder="Brief description of the template..."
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
                name="settings.instructions"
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

              <Separator />
              
              <div>
                <h3 className="text-lg font-medium mb-4">Difficulty Distribution (%)</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <FormField
                    control={form.control}
                    name="settings.difficultyDistribution.easy"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Easy ({field.value}%)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            step={5}
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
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
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            step={5}
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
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
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            step={5}
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="text-sm text-right mt-2">
                  Total: {
                    form.watch("settings.difficultyDistribution.easy") +
                    form.watch("settings.difficultyDistribution.medium") +
                    form.watch("settings.difficultyDistribution.hard")
                  }% 
                  {
                    (form.watch("settings.difficultyDistribution.easy") +
                      form.watch("settings.difficultyDistribution.medium") +
                      form.watch("settings.difficultyDistribution.hard")) !== 100 && 
                    <span className="text-red-500 ml-2">(Must be 100%)</span>
                  }
                </div>
              </div>

              <div>
                <h3 className="text-lg font-medium mb-4">Question Type Distribution (%)</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="settings.typeDistribution.mcq_single"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>MCQ (Single)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            step={5}
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="settings.typeDistribution.mcq_multiple"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>MCQ (Multiple)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            step={5}
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="settings.typeDistribution.short_answer"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Short Answer</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            step={5}
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="settings.typeDistribution.long_answer"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Long Answer</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            step={5}
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="settings.typeDistribution.assertion_reason"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Assertion-Reason</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            step={5}
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="settings.typeDistribution.match_following"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Match Following</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            step={5}
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="settings.typeDistribution.fill_blanks"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Fill in Blanks</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            step={5}
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="text-sm text-right mt-2">
                  Total: {
                    (form.watch("settings.typeDistribution.mcq_single") || 0) +
                    (form.watch("settings.typeDistribution.mcq_multiple") || 0) +
                    (form.watch("settings.typeDistribution.short_answer") || 0) +
                    (form.watch("settings.typeDistribution.long_answer") || 0) +
                    (form.watch("settings.typeDistribution.assertion_reason") || 0) +
                    (form.watch("settings.typeDistribution.match_following") || 0) +
                    (form.watch("settings.typeDistribution.fill_blanks") || 0)
                  }% 
                  {
                    ((form.watch("settings.typeDistribution.mcq_single") || 0) +
                      (form.watch("settings.typeDistribution.mcq_multiple") || 0) +
                      (form.watch("settings.typeDistribution.short_answer") || 0) +
                      (form.watch("settings.typeDistribution.long_answer") || 0) +
                      (form.watch("settings.typeDistribution.assertion_reason") || 0) +
                      (form.watch("settings.typeDistribution.match_following") || 0) +
                      (form.watch("settings.typeDistribution.fill_blanks") || 0)) !== 100 && 
                    <span className="text-red-500 ml-2">(Must be 100%)</span>
                  }
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                <FormField
                  control={form.control}
                  name="settings.headerText"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Header Text (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Annual Examination 2023" {...field} />
                      </FormControl>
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
                        <Input placeholder="e.g. CONFIDENTIAL" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => {
                  setShowCreateDialog(false);
                  setCurrentTemplate(null);
                }}>
                  Cancel
                </Button>
                <Button type="submit">{currentTemplate?.id ? "Update Template" : "Create Template"}</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Template</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this template? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => {
              setShowDeleteDialog(false);
              setCurrentTemplate(null);
            }}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteTemplate} className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      
      {/* Edit Template Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Template</DialogTitle>
            <DialogDescription>
              Update template settings
            </DialogDescription>
          </DialogHeader>
          
          {currentTemplate && (
            <TemplateForm
              subjects={subjects}
              existingTemplate={currentTemplate}
              onCancel={() => {
                setShowEditDialog(false);
                setCurrentTemplate(null);
              }}
              onSuccess={() => {
                setShowEditDialog(false);
                setCurrentTemplate(null);
                if (user?.instituteId) {
                  getTemplates(user.instituteId);
                }
                toast({
                  title: "Success",
                  description: "Template updated successfully",
                });
              }}
              customSubmit={async (values) => {
                if (!currentTemplate) return;
                
                try {
                  // Calculate the correct institute ID
                  const instituteId = selectedInstituteId || user?.instituteId || 3;
                  const userId = user?.id || 1;
                  
                  // Convert subjectId from string to number if not undefined
                  const subjectId = values.subjectId ? parseInt(values.subjectId) : undefined;
                  
                  const templateData = {
                    id: currentTemplate.id,
                    instituteId,
                    name: values.name,
                    description: values.description,
                    subjectId,
                    duration: values.duration,
                    totalMarks: values.totalMarks,
                    createdBy: userId,
                    settings: values.settings
                  };
                  
                  // Always use direct SQL API
                  console.log("Using direct API for template update");
                  await updateTemplateDirect.mutateAsync(templateData);
                } catch (error: any) {
                  toast({
                    title: "Error",
                    description: error.message || "Failed to update template",
                    variant: "destructive",
                  });
                  throw error;
                }
              }}
              submitButtonLabel="Update Template"
            />
          )}
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
