import { useState } from 'react';
import { Link } from 'wouter';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { apiRequest } from '@/lib/queryClient';

import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Loader2, CheckCircle, XCircle, ArrowLeft } from 'lucide-react';

const requestResetSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address' })
});

type RequestResetFormValues = z.infer<typeof requestResetSchema>;

export default function RequestPasswordResetPage() {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resetLink, setResetLink] = useState<string | null>(null);

  const form = useForm<RequestResetFormValues>({
    resolver: zodResolver(requestResetSchema),
    defaultValues: {
      email: ''
    }
  });

  const onSubmit = async (data: RequestResetFormValues) => {
    try {
      setStatus('loading');
      setErrorMessage(null);
      setResetLink(null);

      const response = await apiRequest('POST', '/api/auth/request-reset', {
        email: data.email
      });

      const responseData = await response.json();
      
      if (response.ok) {
        setStatus('success');
        // In development, we return the reset link for testing
        if (responseData.resetLink) {
          setResetLink(responseData.resetLink);
        }
      } else {
        setStatus('error');
        setErrorMessage(responseData.message || 'Failed to request password reset. Please try again.');
      }
    } catch (error) {
      console.error('Error requesting password reset:', error);
      setStatus('error');
      setErrorMessage('An unexpected error occurred. Please try again later.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl font-bold">Reset Your Password</CardTitle>
          <CardDescription>
            Enter your email address below and we'll send you a link to reset your password.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {status === 'error' && (
            <Alert variant="destructive" className="mb-4">
              <XCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          )}

          {status === 'success' && (
            <Alert className="mb-4 bg-green-50 text-green-800 border-green-200">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertTitle>Check your email</AlertTitle>
              <AlertDescription>
                If an account exists with that email, we've sent instructions to reset your password.
              </AlertDescription>
              {resetLink && (
                <div className="mt-2 p-2 bg-gray-100 rounded text-sm">
                  <p>Development link:</p>
                  <Link href={resetLink}>
                    <a className="text-blue-600 hover:underline break-all">{resetLink}</a>
                  </Link>
                </div>
              )}
            </Alert>
          )}

          {status !== 'success' && (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input 
                          type="email" 
                          placeholder="Enter your email address" 
                          {...field} 
                          disabled={status === 'loading'}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={status === 'loading'}
                >
                  {status === 'loading' ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Sending Reset Link...
                    </>
                  ) : 'Send Reset Link'}
                </Button>
              </form>
            </Form>
          )}
        </CardContent>
        <CardFooter className="flex justify-center">
          <Link href="/auth">
            <Button variant="link">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Login
            </Button>
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}