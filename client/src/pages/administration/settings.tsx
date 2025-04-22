import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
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
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { USER_ROLES } from "@/lib/constants";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Save, Settings as SettingsIcon } from "lucide-react";

interface Institute {
  id: number;
  name: string;
  code: string;
  logoUrl?: string;
  subdomain: string;
  address?: string;
  contactEmail: string;
  contactPhone?: string;
  settings?: {
    headerText?: string;
    footerText?: string;
    primaryColor?: string;
    secondaryColor?: string;
    watermarkText?: string;
    examNameTemplate?: string;
  };
}

const instituteSettingsSchema = z.object({
  settings: z.object({
    headerText: z.string().optional(),
    footerText: z.string().optional(),
    primaryColor: z.string().optional(),
    secondaryColor: z.string().optional(),
    watermarkText: z.string().optional(),
    examNameTemplate: z.string().optional(),
  }),
});

type InstituteSettingsFormValues = z.infer<typeof instituteSettingsSchema>;

export default function SettingsAdministration() {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  const [institute, setInstitute] = useState<Institute | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("general");

  const form = useForm<InstituteSettingsFormValues>({
    resolver: zodResolver(instituteSettingsSchema),
    defaultValues: {
      settings: {
        headerText: "",
        footerText: "",
        primaryColor: "#3b82f6",
        secondaryColor: "#f3f4f6",
        watermarkText: "",
        examNameTemplate: "{subject} - {term} Examination",
      },
    },
  });

  useEffect(() => {
    const fetchInstitute = async () => {
      try {
        setIsLoading(true);
        
        if (currentUser?.instituteId) {
          const res = await apiRequest("GET", `/api/institutes/${currentUser.instituteId}`);
          const data = await res.json();
          setInstitute(data.institute);
          
          // Set form values from institute settings
          form.reset({
            settings: data.institute.settings || {
              headerText: "",
              footerText: "",
              primaryColor: "#3b82f6",
              secondaryColor: "#f3f4f6",
              watermarkText: "",
              examNameTemplate: "{subject} - {term} Examination",
            },
          });
        }
      } catch (error) {
        console.error("Error fetching institute:", error);
        toast({
          title: "Error",
          description: "Failed to load institute settings. Please try again.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (currentUser) {
      fetchInstitute();
    }
  }, [currentUser, toast]);

  const handleSaveSettings = async (values: InstituteSettingsFormValues) => {
    if (!institute) return;
    
    try {
      setIsSaving(true);
      const res = await apiRequest("PATCH", `/api/institutes/${institute.id}`, {
        settings: values.settings,
      });
      const updatedInstitute = await res.json();
      
      setInstitute(updatedInstitute.institute);
      
      toast({
        title: "Success",
        description: "Settings have been saved successfully.",
      });
    } catch (error: any) {
      console.error("Error saving settings:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to save settings. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Only institute admins and super admins can access settings
  const canAccessSettings = currentUser?.role === USER_ROLES.SUPER_ADMIN || 
                            currentUser?.role === USER_ROLES.INSTITUTE_ADMIN;

  if (!canAccessSettings) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="text-center">
            <h1 className="text-2xl font-bold">Access Denied</h1>
            <p className="mt-2">You do not have permission to access institute settings.</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
            <p className="text-muted-foreground mt-1">
              Manage institute settings and branding
            </p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2 lg:w-[400px]">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="branding">Branding</TabsTrigger>
          </TabsList>
          
          <TabsContent value="general" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Institute Information</CardTitle>
                <CardDescription>
                  View and update basic information about your institute
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="text-center py-4">Loading institute information...</div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <h3 className="text-sm font-medium">Institute Name</h3>
                        <p className="text-sm text-muted-foreground mt-1">{institute?.name}</p>
                      </div>
                      <div>
                        <h3 className="text-sm font-medium">Institute Code</h3>
                        <p className="text-sm text-muted-foreground mt-1">{institute?.code}</p>
                      </div>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <h3 className="text-sm font-medium">Subdomain</h3>
                        <p className="text-sm text-muted-foreground mt-1">{institute?.subdomain}</p>
                      </div>
                      <div>
                        <h3 className="text-sm font-medium">Contact Email</h3>
                        <p className="text-sm text-muted-foreground mt-1">{institute?.contactEmail}</p>
                      </div>
                    </div>
                    <div>
                      <h3 className="text-sm font-medium">Address</h3>
                      <p className="text-sm text-muted-foreground mt-1">{institute?.address || 'Not provided'}</p>
                    </div>
                  </div>
                )}
              </CardContent>
              <CardFooter>
                <p className="text-sm text-muted-foreground">
                  To update basic institute information, please contact system administrators.
                </p>
              </CardFooter>
            </Card>
          </TabsContent>
          
          <TabsContent value="branding" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Branding Settings</CardTitle>
                <CardDescription>
                  Customize the appearance of question papers and reports
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="text-center py-4">Loading branding settings...</div>
                ) : (
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleSaveSettings)} className="space-y-6">
                      <div>
                        <h3 className="text-base font-medium">Document Branding</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          These settings will appear on generated question papers
                        </p>
                        <Separator className="my-4" />
                        <div className="space-y-4">
                          <FormField
                            control={form.control}
                            name="settings.headerText"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Header Text</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="Institute Name | Excellence in Education" />
                                </FormControl>
                                <FormDescription>
                                  Text that appears in the header of question papers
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
                                <FormLabel>Footer Text</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="© 2025 Institute Name. All rights reserved." />
                                </FormControl>
                                <FormDescription>
                                  Text that appears in the footer of question papers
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
                                <FormLabel>Watermark Text</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="CONFIDENTIAL" />
                                </FormControl>
                                <FormDescription>
                                  Optional watermark text for question papers
                                </FormDescription>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                      
                      <div>
                        <h3 className="text-base font-medium">Colors & Styling</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          Define colors used in your institute's documents
                        </p>
                        <Separator className="my-4" />
                        <div className="grid gap-4 md:grid-cols-2">
                          <FormField
                            control={form.control}
                            name="settings.primaryColor"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Primary Color</FormLabel>
                                <div className="flex space-x-2">
                                  <div 
                                    className="w-8 h-8 border rounded" 
                                    style={{ backgroundColor: field.value || '#3b82f6' }}
                                  />
                                  <FormControl>
                                    <Input {...field} />
                                  </FormControl>
                                </div>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="settings.secondaryColor"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Secondary Color</FormLabel>
                                <div className="flex space-x-2">
                                  <div 
                                    className="w-8 h-8 border rounded" 
                                    style={{ backgroundColor: field.value || '#f3f4f6' }}
                                  />
                                  <FormControl>
                                    <Input {...field} />
                                  </FormControl>
                                </div>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                      
                      <div>
                        <h3 className="text-base font-medium">Templates</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          Configure default templates for generated documents
                        </p>
                        <Separator className="my-4" />
                        <FormField
                          control={form.control}
                          name="settings.examNameTemplate"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Exam Name Template</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                              <FormDescription>
                                Use placeholders like {"{subject}"}, {"{term}"}, {"{year}"} which will be replaced with actual values
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      
                      <Button type="submit" disabled={isSaving}>
                        {isSaving ? "Saving..." : "Save Settings"}
                      </Button>
                    </form>
                  </Form>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}