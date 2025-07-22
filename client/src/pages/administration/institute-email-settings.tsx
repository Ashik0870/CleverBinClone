import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { 
  Mail, 
  Settings, 
  TestTube, 
  Save, 
  AlertCircle, 
  CheckCircle, 
  Building2,
  Server,
  Shield,
  ArrowLeft
} from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { Sidebar } from '@/components/layout/sidebar';
import { Link } from 'wouter';

interface InstituteEmailSettings {
  id?: number;
  instituteId: number;
  provider: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPassword: string;
  fromEmail: string;
  fromName: string;
  apiKey?: string;
  isActive: boolean;
  testEmail: string;
  useGlobalFallback: boolean;
}

interface InstituteEmailSettingsProps {
  instituteId?: number;
}

export default function InstituteEmailSettings({ instituteId }: InstituteEmailSettingsProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  
  // Use current user's institute if not provided and user is institute admin
  const effectiveInstituteId = instituteId || 
    (user?.role === 'INSTITUTE_ADMIN' ? user?.instituteId : null);
  
  const [settings, setSettings] = useState<InstituteEmailSettings>({
    instituteId: effectiveInstituteId || 0,
    provider: 'smtp',
    smtpHost: 'smtp.gmail.com',
    smtpPort: 587,
    smtpSecure: false,
    smtpUser: '',
    smtpPassword: '',
    fromEmail: '',
    fromName: '',
    isActive: true,
    testEmail: '',
    useGlobalFallback: true
  });
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');

  useEffect(() => {
    if (effectiveInstituteId) {
      loadSettings();
    }
  }, [effectiveInstituteId]);

  const loadSettings = async () => {
    if (!effectiveInstituteId) return;
    
    try {
      const response = await apiRequest('GET', `/api/email-settings/institute/${effectiveInstituteId}`);
      const data = await response.json();
      if (data && Object.keys(data).length > 0) {
        setSettings(prev => ({ ...prev, ...data }));
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveSettings = async () => {
    if (!effectiveInstituteId) return;
    
    setIsSaving(true);
    try {
      const response = await apiRequest('POST', `/api/email-settings/institute/${effectiveInstituteId}`, settings);
      const data = await response.json();
      
      toast({
        title: 'Settings Saved',
        description: 'Institute email settings have been updated successfully.',
      });
      
      setSettings(prev => ({ ...prev, ...data }));
    } catch (error) {
      console.error('Error saving settings:', error);
      toast({
        title: 'Error',
        description: 'Failed to save email settings. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const testConnection = async () => {
    setTestStatus('testing');
    try {
      const response = await apiRequest('POST', '/api/email-settings/test-connection', {
        instituteId: effectiveInstituteId
      });
      const result = await response.json();
      
      if (result.success) {
        setTestStatus('success');
        toast({
          title: 'Connection Successful',
          description: 'Email service is configured correctly.',
        });
      } else {
        setTestStatus('error');
        toast({
          title: 'Connection Failed',
          description: result.message || 'Unable to connect to email service.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      setTestStatus('error');
      toast({
        title: 'Test Failed',
        description: 'Unable to test email connection.',
        variant: 'destructive',
      });
    }
  };

  if (!effectiveInstituteId) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            No institute selected. Please select an institute to configure email settings.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex h-screen bg-gray-50">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-auto p-6">
            <div className="max-w-6xl mx-auto space-y-6">
              <div className="flex items-center space-x-2">
                <Building2 className="h-6 w-6" />
                <h1 className="text-2xl font-bold">Institute Email Settings</h1>
              </div>
              <div className="animate-pulse">
                <Card>
                  <CardHeader>
                    <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="h-10 bg-gray-200 rounded"></div>
                      <div className="h-10 bg-gray-200 rounded"></div>
                      <div className="h-10 bg-gray-200 rounded"></div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-auto p-6">
          <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Building2 className="h-6 w-6" />
          <h1 className="text-2xl font-bold">Institute Email Settings</h1>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant="outline">Institute ID: {effectiveInstituteId}</Badge>
          {user?.role === 'SUPER_ADMIN' && (
            <Link href="/administration/global-email-settings">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Global Settings
              </Button>
            </Link>
          )}
        </div>
      </div>

      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          These settings apply specifically to this institute. You can override global settings or use them as fallback.
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <div className="flex items-center space-x-2">
            <Shield className="h-5 w-5" />
            <CardTitle>Fallback Configuration</CardTitle>
          </div>
          <CardDescription>
            Choose whether to use global settings as fallback
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2">
            <Switch
              checked={settings.useGlobalFallback}
              onCheckedChange={(checked) => setSettings(prev => ({ ...prev, useGlobalFallback: checked }))}
            />
            <Label>Use global email settings as fallback</Label>
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            If enabled, the system will use global settings when institute-specific settings fail or are disabled.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center space-x-2">
            <Server className="h-5 w-5" />
            <CardTitle>SMTP Configuration</CardTitle>
          </div>
          <CardDescription>
            Configure email service specifically for this institute
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="provider">Email Provider</Label>
              <Select
                value={settings.provider}
                onValueChange={(value) => setSettings(prev => ({ ...prev, provider: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select provider" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="smtp">SMTP</SelectItem>
                  <SelectItem value="sendgrid">SendGrid</SelectItem>
                  <SelectItem value="mailgun">Mailgun</SelectItem>
                  <SelectItem value="ses">Amazon SES</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="smtpHost">SMTP Host</Label>
              <Input
                id="smtpHost"
                value={settings.smtpHost}
                onChange={(e) => setSettings(prev => ({ ...prev, smtpHost: e.target.value }))}
                placeholder="smtp.gmail.com"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="smtpPort">SMTP Port</Label>
              <Input
                id="smtpPort"
                type="number"
                value={settings.smtpPort}
                onChange={(e) => setSettings(prev => ({ ...prev, smtpPort: parseInt(e.target.value) || 587 }))}
                placeholder="587"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="smtpSecure">Secure Connection</Label>
              <div className="flex items-center space-x-2">
                <Switch
                  id="smtpSecure"
                  checked={settings.smtpSecure}
                  onCheckedChange={(checked) => setSettings(prev => ({ ...prev, smtpSecure: checked }))}
                />
                <span className="text-sm text-muted-foreground">
                  {settings.smtpSecure ? 'SSL/TLS Enabled' : 'SSL/TLS Disabled'}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="smtpUser">SMTP Username</Label>
              <Input
                id="smtpUser"
                value={settings.smtpUser}
                onChange={(e) => setSettings(prev => ({ ...prev, smtpUser: e.target.value }))}
                placeholder="institute-email@example.com"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="smtpPassword">SMTP Password</Label>
              <Input
                id="smtpPassword"
                type="password"
                value={settings.smtpPassword}
                onChange={(e) => setSettings(prev => ({ ...prev, smtpPassword: e.target.value }))}
                placeholder="App password or SMTP password"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="fromEmail">From Email</Label>
              <Input
                id="fromEmail"
                type="email"
                value={settings.fromEmail}
                onChange={(e) => setSettings(prev => ({ ...prev, fromEmail: e.target.value }))}
                placeholder="noreply@institute.edu"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="fromName">From Name</Label>
              <Input
                id="fromName"
                value={settings.fromName}
                onChange={(e) => setSettings(prev => ({ ...prev, fromName: e.target.value }))}
                placeholder="Institute Name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="testEmail">Test Email</Label>
              <Input
                id="testEmail"
                type="email"
                value={settings.testEmail}
                onChange={(e) => setSettings(prev => ({ ...prev, testEmail: e.target.value }))}
                placeholder="admin@institute.edu"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="isActive">Service Status</Label>
              <div className="flex items-center space-x-2">
                <Switch
                  id="isActive"
                  checked={settings.isActive}
                  onCheckedChange={(checked) => setSettings(prev => ({ ...prev, isActive: checked }))}
                />
                <span className="text-sm text-muted-foreground">
                  {settings.isActive ? 'Email Service Active' : 'Email Service Disabled'}
                </span>
              </div>
            </div>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button 
                onClick={testConnection} 
                disabled={testStatus === 'testing'}
                variant="outline"
              >
                {testStatus === 'testing' ? (
                  <>
                    <TestTube className="h-4 w-4 mr-2 animate-spin" />
                    Testing...
                  </>
                ) : (
                  <>
                    <TestTube className="h-4 w-4 mr-2" />
                    Test Connection
                  </>
                )}
              </Button>

              {testStatus === 'success' && (
                <div className="flex items-center text-green-600 text-sm">
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Connection successful
                </div>
              )}

              {testStatus === 'error' && (
                <div className="flex items-center text-red-600 text-sm">
                  <AlertCircle className="h-4 w-4 mr-2" />
                  Connection failed
                </div>
              )}
            </div>

            <Button 
              onClick={saveSettings} 
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <Save className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Settings
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Usage Examples</CardTitle>
          <CardDescription>
            Common use cases for institute-specific email settings
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            <div className="p-4 border rounded-lg">
              <h4 className="font-medium mb-2">Institute Branding</h4>
              <p className="text-sm text-muted-foreground">
                Use your institute's email domain and branding for all communications sent to students and faculty.
              </p>
            </div>
            
            <div className="p-4 border rounded-lg">
              <h4 className="font-medium mb-2">Department-Specific Communications</h4>
              <p className="text-sm text-muted-foreground">
                Configure different email settings for different departments within your institute.
              </p>
            </div>
            
            <div className="p-4 border rounded-lg">
              <h4 className="font-medium mb-2">Regional Compliance</h4>
              <p className="text-sm text-muted-foreground">
                Meet regional email compliance requirements with institute-specific configurations.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
            </div>
          </div>
        </div>
      </div>
  );
}