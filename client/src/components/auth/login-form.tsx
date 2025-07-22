import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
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
import { Eye, EyeOff, Loader2, User, Lock, ArrowRight } from "lucide-react";
import { Link } from "wouter";

const formSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type FormValues = z.infer<typeof formSchema>;

export function LoginForm() {
  const { login } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const onSubmit = async (values: FormValues) => {
    setIsLoading(true);
    try {
      await login(values.username, values.password);
    } catch (error: any) {
      toast({
        title: "Login Failed",
        description: error.message || "Invalid username or password",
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
        <h3 className="text-2xl font-bold text-slate-900 mb-2">Sign In</h3>
        <p className="text-slate-600">Access your professional dashboard</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-5">
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-bold text-slate-800 uppercase tracking-wider">Username</FormLabel>
                  <FormControl>
                    <div className="relative group">
                      <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/20 to-purple-600/20 rounded-xl blur-sm opacity-0 group-focus-within:opacity-100 transition-opacity"></div>
                      <Input 
                        placeholder="Enter your username" 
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
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-bold text-slate-800 uppercase tracking-wider">Password</FormLabel>
                  <FormControl>
                    <div className="relative group">
                      <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/20 to-purple-600/20 rounded-xl blur-sm opacity-0 group-focus-within:opacity-100 transition-opacity"></div>
                      <Input
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter your password"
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
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center space-x-3">
              <div className="relative">
                <input
                  type="checkbox"
                  id="remember"
                  className="sr-only"
                />
                <label 
                  htmlFor="remember" 
                  className="flex items-center space-x-2 cursor-pointer"
                >
                  <div className="w-5 h-5 bg-white border-2 border-slate-300 rounded flex items-center justify-center shadow-sm">
                    <svg className="w-3 h-3 text-indigo-600 opacity-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <span className="text-sm font-medium text-slate-700">Keep me signed in</span>
                </label>
              </div>
            </div>
            <Link href="/auth/request-reset">
              <div className="text-sm text-indigo-600 hover:text-indigo-700 cursor-pointer font-semibold transition-colors">
                Forgot password?
              </div>
            </Link>
          </div>

          <div className="pt-4">
            <Button 
              type="submit" 
              className="w-full h-14 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold text-lg rounded-xl transition-all duration-300 shadow-xl hover:shadow-2xl transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none" 
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-3 h-6 w-6 animate-spin" /> 
                  Authenticating...
                </>
              ) : (
                "Access Dashboard"
              )}
            </Button>
          </div>

          <div className="relative pt-8">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="bg-white px-6 text-slate-500 font-medium">New to QPG Professional?</span>
            </div>
          </div>

          <div className="text-center pt-4">
            <Link href="/auth/register">
              <Button 
                type="button" 
                variant="outline" 
                className="w-full h-14 border-2 border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 font-bold text-lg rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl"
              >
                Create Enterprise Account
              </Button>
            </Link>
          </div>
        </form>
      </Form>
    </div>
  );
}
