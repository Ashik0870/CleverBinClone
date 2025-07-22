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
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const formSchema = z.object({
  name: z.string().min(3, "Name must be at least 3 characters"),
  email: z.string().email("Please enter a valid email address"),
  username: z.string().min(3, "Username must be at least 3 characters")
    .regex(/^[a-zA-Z0-9_-]+$/, "Username can only contain letters, numbers, underscores, and hyphens"),
  password: z.string()
    .min(8, "Password must be at least 8 characters")
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, "Password must contain at least one uppercase letter, one lowercase letter, and one number"),
  instituteId: z.number().optional(),
  role: z.enum(["FACULTY", "INSTITUTE_ADMIN", "REVIEWER", "SUPER_ADMIN", "STUDENT"] as const)
});

type FormValues = z.infer<typeof formSchema>;

export function RegisterForm() {
  const { register } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      username: "",
      password: "",
      role: "FACULTY"
    },
  });

  const onSubmit = async (values: FormValues) => {
    setIsLoading(true);
    try {
      await register(values);
      toast({
        title: "Registration Successful",
        description: "Your account has been created successfully. You can now log in.",
      });
    } catch (error: any) {
      toast({
        title: "Registration Failed",
        description: error.message || "An error occurred during registration",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Premium Header */}
      <div className="text-center">
        <h3 className="text-2xl font-bold text-slate-900 mb-2">Create Account</h3>
        <p className="text-slate-600">Join the professional platform</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid grid-cols-1 gap-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-bold text-slate-800 uppercase tracking-wider">Full Name</FormLabel>
                  <FormControl>
                    <div className="relative group">
                      <div className="absolute inset-0 bg-gradient-to-r from-emerald-600/20 to-teal-600/20 rounded-xl blur-sm opacity-0 group-focus-within:opacity-100 transition-opacity"></div>
                      <Input 
                        placeholder="Enter your full name" 
                        className="relative h-14 bg-white/80 border-0 rounded-xl shadow-lg focus:shadow-xl transition-all duration-300 font-medium text-lg placeholder:text-slate-400 focus:bg-white backdrop-blur-sm"
                        {...field} 
                      />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-bold text-slate-800 uppercase tracking-wider">Email Address</FormLabel>
                  <FormControl>
                    <div className="relative group">
                      <div className="absolute inset-0 bg-gradient-to-r from-emerald-600/20 to-teal-600/20 rounded-xl blur-sm opacity-0 group-focus-within:opacity-100 transition-opacity"></div>
                      <Input 
                        type="email" 
                        placeholder="Enter your email address" 
                        className="relative h-14 bg-white/80 border-0 rounded-xl shadow-lg focus:shadow-xl transition-all duration-300 font-medium text-lg placeholder:text-slate-400 focus:bg-white backdrop-blur-sm"
                        {...field} 
                      />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-bold text-slate-800 uppercase tracking-wider">Username</FormLabel>
                  <FormControl>
                    <div className="relative group">
                      <div className="absolute inset-0 bg-gradient-to-r from-emerald-600/20 to-teal-600/20 rounded-xl blur-sm opacity-0 group-focus-within:opacity-100 transition-opacity"></div>
                      <Input 
                        placeholder="Choose a unique username" 
                        className="relative h-14 bg-white/80 border-0 rounded-xl shadow-lg focus:shadow-xl transition-all duration-300 font-medium text-lg placeholder:text-slate-400 focus:bg-white backdrop-blur-sm"
                        {...field} 
                      />
                    </div>
                  </FormControl>
                  <FormDescription className="text-xs text-slate-500 font-medium">
                    Letters, numbers, underscores, and hyphens only
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-bold text-slate-800 uppercase tracking-wider">Password</FormLabel>
                  <FormControl>
                    <div className="relative group">
                      <div className="absolute inset-0 bg-gradient-to-r from-emerald-600/20 to-teal-600/20 rounded-xl blur-sm opacity-0 group-focus-within:opacity-100 transition-opacity"></div>
                      <Input
                        type={showPassword ? "text" : "password"}
                        placeholder="Create a secure password"
                        className="relative h-14 bg-white/80 border-0 rounded-xl shadow-lg focus:shadow-xl transition-all duration-300 font-medium text-lg placeholder:text-slate-400 focus:bg-white backdrop-blur-sm pr-14"
                        {...field}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-2 top-2 h-10 w-10 hover:bg-white/50 rounded-lg transition-all duration-200"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <EyeOff className="h-5 w-5 text-slate-600" />
                        ) : (
                          <Eye className="h-5 w-5 text-slate-600" />
                        )}
                      </Button>
                    </div>
                  </FormControl>
                  <FormDescription className="text-xs text-slate-500 font-medium">
                    8+ characters with uppercase, lowercase, and a number
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-bold text-slate-800 uppercase tracking-wider">Institutional Role</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <div className="relative group">
                        <div className="absolute inset-0 bg-gradient-to-r from-emerald-600/20 to-teal-600/20 rounded-xl blur-sm opacity-0 group-focus-within:opacity-100 transition-opacity"></div>
                        <SelectTrigger className="relative h-14 bg-white/80 border-0 rounded-xl shadow-lg focus:shadow-xl transition-all duration-300 font-medium text-lg backdrop-blur-sm">
                          <SelectValue placeholder="Select your role" />
                        </SelectTrigger>
                      </div>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="FACULTY">Faculty Member</SelectItem>
                      <SelectItem value="INSTITUTE_ADMIN">Institute Administrator</SelectItem>
                      <SelectItem value="REVIEWER">Academic Reviewer</SelectItem>
                      <SelectItem value="STUDENT">Student</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription className="text-xs text-slate-500 font-medium">
                    Your role determines system permissions and access level
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="pt-6">
            <Button 
              type="submit" 
              className="w-full h-14 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-lg rounded-xl transition-all duration-300 shadow-xl hover:shadow-2xl transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none" 
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-3 h-6 w-6 animate-spin" /> 
                  Creating your account...
                </>
              ) : (
                "Create Professional Account"
              )}
            </Button>
          </div>

          <div className="relative pt-8">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="bg-white px-6 text-slate-500 font-medium">Already have an account?</span>
            </div>
          </div>

          <div className="text-center pt-4">
            <Link href="/auth/login">
              <Button 
                type="button" 
                variant="outline" 
                className="w-full h-14 border-2 border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 font-bold text-lg rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl"
              >
                Sign In Instead
              </Button>
            </Link>
          </div>
        </form>
      </Form>
    </div>
  );
}