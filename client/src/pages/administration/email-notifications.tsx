import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { useNotifications } from '@/hooks/use-notifications';
import { useAuth } from '@/hooks/use-auth';
import { Mail, Send, Settings, TestTube, Users, Bell, AlertCircle, CheckCircle, Cog, Globe, Building2 } from 'lucide-react';
import { Link } from 'wouter';

export default function EmailNotifications() {
  const { toast } = useToast();
  const {
    testEmailConnection,
    sendCustomEmail,
    sendPaperPublishedNotification,
    sendQuizReminder,
  } = useNotifications();

  const { user } = useAuth();
  // We'll fetch papers and institutes data via API when needed

  // Test email state
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');

  // Custom email state
  const [customEmail, setCustomEmail] = useState({
    recipients: '',
    subject: '',
    message: '',
    isHtml: false,
  });

  // Paper notification state
  const [paperNotification, setPaperNotification] = useState({
    paperId: '',
    studentIds: [] as number[],
  });

  // Quiz reminder state
  const [quizReminder, setQuizReminder] = useState({
    paperId: '',
    hoursLeft: 24,
    studentIds: [] as number[],
  });

  // SMTP Settings state (for display purposes)
  const [smtpSettings, setSmtpSettings] = useState({
    host: 'smtp.gmail.com',
    port: '587',
    user: '',
    secure: false,
  });

  const handleTestConnection = async () => {
    setTestStatus('testing');
    try {
      const result = await testEmailConnection.mutateAsync();
      if (result.success) {
        setTestStatus('success');
        toast({
          title: 'Email Connection Successful',
          description: 'Email service is configured and working properly.',
        });
      } else {
        setTestStatus('error');
        toast({
          title: 'Email Connection Failed',
          description: result.message || 'Please check your SMTP configuration.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      setTestStatus('error');
      toast({
        title: 'Connection Test Failed',
        description: 'Unable to test email connection.',
        variant: 'destructive',
      });
    }
  };

  const handleSendCustomEmail = async () => {
    if (!customEmail.recipients || !customEmail.subject || !customEmail.message) {
      toast({
        title: 'Missing Information',
        description: 'Please fill in all required fields.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const recipients = customEmail.recipients
        .split(',')
        .map(email => email.trim())
        .filter(email => email.includes('@'));

      if (recipients.length === 0) {
        throw new Error('No valid email addresses found');
      }

      const result = await sendCustomEmail.mutateAsync({
        recipients,
        subject: customEmail.subject,
        message: customEmail.message,
        isHtml: customEmail.isHtml,
      });

      if (result.success) {
        toast({
          title: 'Email Sent Successfully',
          description: `Custom email sent to ${recipients.length} recipients.`,
        });
        setCustomEmail({
          recipients: '',
          subject: '',
          message: '',
          isHtml: false,
        });
      }
    } catch (error) {
      toast({
        title: 'Failed to Send Email',
        description: error instanceof Error ? error.message : 'Unknown error occurred',
        variant: 'destructive',
      });
    }
  };

  const handleSendPaperNotification = async () => {
    if (!paperNotification.paperId) {
      toast({
        title: 'Missing Information',
        description: 'Please select a paper.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const result = await sendPaperPublishedNotification.mutateAsync({
        paperId: parseInt(paperNotification.paperId),
        studentIds: paperNotification.studentIds.length > 0 ? paperNotification.studentIds : undefined,
      });

      if (result.success) {
        toast({
          title: 'Notification Sent',
          description: result.message,
        });
        setPaperNotification({
          paperId: '',
          studentIds: [],
        });
      }
    } catch (error) {
      toast({
        title: 'Failed to Send Notification',
        description: 'Unable to send paper published notification.',
        variant: 'destructive',
      });
    }
  };

  const handleSendQuizReminder = async () => {
    if (!quizReminder.paperId || !quizReminder.hoursLeft) {
      toast({
        title: 'Missing Information',
        description: 'Please select a paper and specify hours remaining.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const result = await sendQuizReminder.mutateAsync({
        paperId: parseInt(quizReminder.paperId),
        hoursLeft: quizReminder.hoursLeft,
        studentIds: quizReminder.studentIds.length > 0 ? quizReminder.studentIds : undefined,
      });

      if (result.success) {
        toast({
          title: 'Reminder Sent',
          description: result.message,
        });
        setQuizReminder({
          paperId: '',
          hoursLeft: 24,
          studentIds: [],
        });
      }
    } catch (error) {
      toast({
        title: 'Failed to Send Reminder',
        description: 'Unable to send quiz reminder.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Mail className="h-6 w-6" />
          <h1 className="text-2xl font-bold">Email Notifications</h1>
        </div>
        <div className="flex items-center space-x-2">
          {user?.role === 'SUPER_ADMIN' && (
            <Link href="/administration/global-email-settings">
              <Button variant="outline" size="sm">
                <Globe className="h-4 w-4 mr-2" />
                Global Settings
              </Button>
            </Link>
          )}
          {(user?.role === 'INSTITUTE_ADMIN' || user?.role === 'SUPER_ADMIN') && (
            <Link href="/administration/institute-email-settings">
              <Button variant="outline" size="sm">
                <Building2 className="h-4 w-4 mr-2" />
                Institute Settings
              </Button>
            </Link>
          )}
        </div>
      </div>

      <Tabs defaultValue="settings" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="settings">
            <Settings className="h-4 w-4 mr-2" />
            Settings
          </TabsTrigger>
          <TabsTrigger value="custom">
            <Send className="h-4 w-4 mr-2" />
            Custom Email
          </TabsTrigger>
          <TabsTrigger value="notifications">
            <Bell className="h-4 w-4 mr-2" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="reminders">
            <AlertCircle className="h-4 w-4 mr-2" />
            Reminders
          </TabsTrigger>
        </TabsList>

        {/* Email Settings Tab */}
        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Settings className="h-5 w-5" />
                <span>SMTP Configuration</span>
              </CardTitle>
              <CardDescription>
                Configure your email server settings. Make sure to set environment variables for production.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>For Gmail:</strong> Use App Passwords instead of your regular password. 
                  Enable 2FA and generate an App Password in your Google Account settings.
                </AlertDescription>
              </Alert>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="smtp-host">SMTP Host</Label>
                  <Input
                    id="smtp-host"
                    value={smtpSettings.host}
                    onChange={(e) => setSmtpSettings(prev => ({ ...prev, host: e.target.value }))}
                    placeholder="smtp.gmail.com"
                    disabled
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtp-port">SMTP Port</Label>
                  <Input
                    id="smtp-port"
                    value={smtpSettings.port}
                    onChange={(e) => setSmtpSettings(prev => ({ ...prev, port: e.target.value }))}
                    placeholder="587"
                    disabled
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="smtp-user">SMTP Username</Label>
                <Input
                  id="smtp-user"
                  value={smtpSettings.user}
                  onChange={(e) => setSmtpSettings(prev => ({ ...prev, user: e.target.value }))}
                  placeholder="your-email@gmail.com"
                  disabled
                />
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="smtp-secure"
                  checked={smtpSettings.secure}
                  onCheckedChange={(checked) => setSmtpSettings(prev => ({ ...prev, secure: checked }))}
                  disabled
                />
                <Label htmlFor="smtp-secure">Use TLS/SSL</Label>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Test Email Connection</h4>
                  <p className="text-sm text-muted-foreground">
                    Verify that your email configuration is working
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  {testStatus === 'success' && (
                    <Badge variant="secondary" className="text-green-600">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Connected
                    </Badge>
                  )}
                  {testStatus === 'error' && (
                    <Badge variant="destructive">
                      <AlertCircle className="h-3 w-3 mr-1" />
                      Failed
                    </Badge>
                  )}
                  <Button
                    onClick={handleTestConnection}
                    disabled={testEmailConnection.isPending || testStatus === 'testing'}
                    variant="outline"
                  >
                    <TestTube className="h-4 w-4 mr-2" />
                    {testStatus === 'testing' ? 'Testing...' : 'Test Connection'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Environment Variables</CardTitle>
              <CardDescription>
                Set these environment variables in your deployment configuration
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-gray-50 p-4 rounded-lg font-mono text-sm space-y-1">
                <div>SMTP_HOST=smtp.gmail.com</div>
                <div>SMTP_PORT=587</div>
                <div>SMTP_USER=your-email@gmail.com</div>
                <div>SMTP_PASS=your-app-password</div>
                <div>SMTP_SECURE=false</div>
                <div>APP_URL=https://your-domain.com</div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Custom Email Tab */}
        <TabsContent value="custom" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Send className="h-5 w-5" />
                <span>Send Custom Email</span>
              </CardTitle>
              <CardDescription>
                Send custom emails to multiple recipients
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="recipients">Recipients</Label>
                <Textarea
                  id="recipients"
                  value={customEmail.recipients}
                  onChange={(e) => setCustomEmail(prev => ({ ...prev, recipients: e.target.value }))}
                  placeholder="Enter email addresses separated by commas (email1@example.com, email2@example.com)"
                  rows={3}
                />
                <p className="text-sm text-muted-foreground">
                  Separate multiple email addresses with commas
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Input
                  id="subject"
                  value={customEmail.subject}
                  onChange={(e) => setCustomEmail(prev => ({ ...prev, subject: e.target.value }))}
                  placeholder="Email subject line"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message"
                  value={customEmail.message}
                  onChange={(e) => setCustomEmail(prev => ({ ...prev, message: e.target.value }))}
                  placeholder="Type your message here..."
                  rows={8}
                />
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="is-html"
                  checked={customEmail.isHtml}
                  onCheckedChange={(checked) => setCustomEmail(prev => ({ ...prev, isHtml: checked }))}
                />
                <Label htmlFor="is-html">Send as HTML</Label>
              </div>

              <Button
                onClick={handleSendCustomEmail}
                disabled={sendCustomEmail.isPending}
                className="w-full"
              >
                <Send className="h-4 w-4 mr-2" />
                {sendCustomEmail.isPending ? 'Sending...' : 'Send Email'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications Tab */}
        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Bell className="h-5 w-5" />
                <span>Paper Published Notification</span>
              </CardTitle>
              <CardDescription>
                Notify students when a new quiz or paper is available
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="paper-select">Select Paper</Label>
                <Select
                  value={paperNotification.paperId}
                  onValueChange={(value) => setPaperNotification(prev => ({ ...prev, paperId: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a paper to notify about" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Sample Quiz 1</SelectItem>
                    <SelectItem value="2">Sample Quiz 2</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Alert>
                <Users className="h-4 w-4" />
                <AlertDescription>
                  This will send notifications to all active students in your institute. 
                  Students will receive an email with paper details and access link.
                </AlertDescription>
              </Alert>

              <Button
                onClick={handleSendPaperNotification}
                disabled={sendPaperPublishedNotification.isPending}
                className="w-full"
              >
                <Bell className="h-4 w-4 mr-2" />
                {sendPaperPublishedNotification.isPending ? 'Sending...' : 'Send Notification'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reminders Tab */}
        <TabsContent value="reminders" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <AlertCircle className="h-5 w-5" />
                <span>Quiz Reminder</span>
              </CardTitle>
              <CardDescription>
                Send reminder emails to students about upcoming quiz deadlines
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="reminder-paper-select">Select Paper</Label>
                <Select
                  value={quizReminder.paperId}
                  onValueChange={(value) => setQuizReminder(prev => ({ ...prev, paperId: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a paper for reminder" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Sample Quiz 1</SelectItem>
                    <SelectItem value="2">Sample Quiz 2</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="hours-left">Hours Remaining</Label>
                <Input
                  id="hours-left"
                  type="number"
                  value={quizReminder.hoursLeft}
                  onChange={(e) => setQuizReminder(prev => ({ ...prev, hoursLeft: parseInt(e.target.value) || 24 }))}
                  placeholder="24"
                  min="1"
                  max="168"
                />
                <p className="text-sm text-muted-foreground">
                  Number of hours until the quiz deadline
                </p>
              </div>

              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  This will send reminder emails to students who haven't completed the quiz yet.
                </AlertDescription>
              </Alert>

              <Button
                onClick={handleSendQuizReminder}
                disabled={sendQuizReminder.isPending}
                className="w-full"
              >
                <AlertCircle className="h-4 w-4 mr-2" />
                {sendQuizReminder.isPending ? 'Sending...' : 'Send Reminder'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}