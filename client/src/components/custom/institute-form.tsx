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
import { useInstitutes } from "@/hooks/use-institutes";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

const formSchema = z.object({
  name: z.string().min(3, "Name must be at least 3 characters"),
  code: z.string().min(2, "Code must be at least 2 characters")
    .max(10, "Code must be at most 10 characters")
    .regex(/^[A-Z0-9]+$/, "Code must contain only uppercase letters and numbers"),
  logoUrl: z.string().url("Please enter a valid URL").optional().or(z.literal("")),
  subdomain: z.string().min(3, "Subdomain must be at least 3 characters")
    .max(30, "Subdomain must be at most 30 characters")
    .regex(/^[a-z0-9-]+$/, "Subdomain must contain only lowercase letters, numbers, and hyphens"),
  address: z.string().optional(),
  contactEmail: z.string().email("Please enter a valid email address"),
  contactPhone: z.string().optional(),
  settings: z.object({
    headerText: z.string().optional(),
    footerText: z.string().optional(),
    primaryColor: z.string().optional(),
    secondaryColor: z.string().optional(),
    watermarkText: z.string().optional(),
    examNameTemplate: z.string().optional()
  }).optional()
});

export type InstituteFormValues = z.infer<typeof formSchema>;

interface InstituteFormProps {
  initialData?: InstituteFormValues;
  onSuccess?: () => void;
}

export function InstituteForm({ initialData, onSuccess }: InstituteFormProps) {
  const { createInstitute, updateInstitute, isCreating, isUpdating } = useInstitutes();
  const { toast } = useToast();
  const isSubmitting = isCreating || isUpdating;
  const isEditMode = !!initialData;

  const form = useForm<InstituteFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: initialData || {
      name: "",
      code: "",
      logoUrl: "",
      subdomain: "",
      address: "",
      contactEmail: "",
      contactPhone: "",
      settings: {
        headerText: "",
        footerText: "",
        primaryColor: "#3B82F6",
        secondaryColor: "#10B981",
        watermarkText: "",
        examNameTemplate: ""
      }
    }
  });

  const onSubmit = async (values: InstituteFormValues) => {
    try {
      if (isEditMode && initialData) {
        await updateInstitute(initialData.code, values);
        toast({
          title: "Success",
          description: "Institute updated successfully",
        });
      } else {
        await createInstitute(values);
        toast({
          title: "Success",
          description: "Institute created successfully",
        });
      }
      
      if (onSuccess) onSuccess();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to process institute. Please try again.",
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
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Institute Name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Bright Scholars Academy" {...field} />
                </FormControl>
                <FormDescription>
                  Enter the full name of the institute
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="code"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Institute Code</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. BSA2023" {...field} disabled={isEditMode} />
                </FormControl>
                <FormDescription>
                  A unique code to identify the institute (uppercase letters and numbers only)
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <FormField
            control={form.control}
            name="subdomain"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Subdomain</FormLabel>
                <FormControl>
                  <div className="flex items-center">
                    <Input placeholder="e.g. brightscholars" {...field} />
                    <span className="ml-2 text-muted-foreground">.sulonya-qpg.com</span>
                  </div>
                </FormControl>
                <FormDescription>
                  Choose a subdomain for institute access (lowercase, numbers, hyphens only)
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="logoUrl"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Logo URL (Optional)</FormLabel>
                <FormControl>
                  <Input placeholder="https://example.com/logo.png" {...field} />
                </FormControl>
                <FormDescription>
                  URL to the institute's logo
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="address"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Address (Optional)</FormLabel>
              <FormControl>
                <Textarea placeholder="Enter institute address" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <FormField
            control={form.control}
            name="contactEmail"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Contact Email</FormLabel>
                <FormControl>
                  <Input type="email" placeholder="e.g. admin@brightscholars.edu" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="contactPhone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Contact Phone (Optional)</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. +1-234-567-8900" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <FormField
            control={form.control}
            name="settings.headerText"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Default Header Text (Optional)</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Annual Examination 2023" {...field} />
                </FormControl>
                <FormDescription>
                  Default text to appear in the header of exam papers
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
                <FormLabel>Default Footer Text (Optional)</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. © 2023 Bright Scholars Academy" {...field} />
                </FormControl>
                <FormDescription>
                  Default text to appear in the footer of exam papers
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <FormField
            control={form.control}
            name="settings.primaryColor"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Primary Color (Optional)</FormLabel>
                <div className="flex items-center gap-2">
                  <FormControl>
                    <Input {...field} type="text" />
                  </FormControl>
                  <Input 
                    type="color" 
                    className="w-12 p-1 h-10" 
                    value={field.value || "#3B82F6"} 
                    onChange={(e) => field.onChange(e.target.value)}
                  />
                </div>
                <FormDescription>
                  Main color for institute branding
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="settings.secondaryColor"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Secondary Color (Optional)</FormLabel>
                <div className="flex items-center gap-2">
                  <FormControl>
                    <Input {...field} type="text" />
                  </FormControl>
                  <Input 
                    type="color" 
                    className="w-12 p-1 h-10" 
                    value={field.value || "#10B981"} 
                    onChange={(e) => field.onChange(e.target.value)}
                  />
                </div>
                <FormDescription>
                  Accent color for institute branding
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="settings.watermarkText"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Default Watermark (Optional)</FormLabel>
              <FormControl>
                <Input placeholder="e.g. CONFIDENTIAL" {...field} />
              </FormControl>
              <FormDescription>
                Text to appear as watermark on question papers
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="settings.examNameTemplate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Exam Name Template (Optional)</FormLabel>
              <FormControl>
                <Input placeholder="e.g. {subject} Examination - {term} {year}" {...field} />
              </FormControl>
              <FormDescription>
                Template for automatically naming exams. Use {subject}, {term}, {year} as placeholders.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {isEditMode ? "Updating..." : "Creating..."}
              </>
            ) : (
              isEditMode ? "Update Institute" : "Create Institute"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}
