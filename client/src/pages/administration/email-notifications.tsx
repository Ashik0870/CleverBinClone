import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Send, Clock, Bell, Users, TestTube } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { Sidebar } from "@/components/layout/sidebar";

type QuestionPaper = {
  id: number;
  title: string;
  status: string;
  examDate: string;
  duration: number;
  totalMarks: number;
  instituteId: number;
};

type Student = {
  id: number;
  name: string;
  email: string;
  instituteId: number;
};

export default function EmailNotifications() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedPaper, setSelectedPaper] = useState<string>("");
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [customSubject, setCustomSubject] = useState("");
  const [customMessage, setCustomMessage] = useState("");
  const [isHtml, setIsHtml] = useState(false);

  // Fetch question papers
  const { data: papersResponse, isLoading: papersLoading } = useQuery({
    queryKey: ["/api/question-papers"],
  });

  // Fetch students
  const { data: studentsResponse, isLoading: studentsLoading } = useQuery({
    queryKey: ["/api/students"],
  });

  // Extract papers and students from response
  const papers = papersResponse?.papers || [];
  const students = studentsResponse?.students || [];

  // Test email connection
  const testEmailMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/notifications/test");
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Email Test",
        description: data.success ? "Email service is working correctly!" : "Email service test failed",
        variant: data.success ? "default" : "destructive",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Email Test Failed",
        description: error.message || "Failed to test email service",
        variant: "destructive",
      });
    },
  });

  // Send quiz live notification
  const quizLiveMutation = useMutation({
    mutationFn: async ({ paperId }: { paperId: number }) => {
      const response = await apiRequest("POST", "/api/notifications/quiz-live", { paperId });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Quiz Live Notification",
        description: data.message || "Quiz live notifications sent successfully!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Notification Failed",
        description: error.message || "Failed to send quiz live notifications",
        variant: "destructive",
      });
    },
  });

  // Send quiz reminder
  const quizReminderMutation = useMutation({
    mutationFn: async ({ paperId, hoursLeft, studentIds }: { paperId: number; hoursLeft: number; studentIds?: number[] }) => {
      const response = await apiRequest("POST", "/api/notifications/quiz-reminder", { 
        paperId, 
        hoursLeft,
        studentIds 
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Quiz Reminder",
        description: data.message || "Quiz reminders sent successfully!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Reminder Failed",
        description: error.message || "Failed to send quiz reminders",
        variant: "destructive",
      });
    },
  });

  // Send custom email
  const customEmailMutation = useMutation({
    mutationFn: async ({ recipients, subject, message, isHtml }: { 
      recipients: string[]; 
      subject: string; 
      message: string; 
      isHtml: boolean;
    }) => {
      const response = await apiRequest("POST", "/api/notifications/custom", { 
        recipients, 
        subject, 
        message, 
        isHtml 
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Custom Email",
        description: data.message || "Custom emails sent successfully!",
      });
      setCustomSubject("");
      setCustomMessage("");
      setSelectedStudents([]);
    },
    onError: (error: any) => {
      toast({
        title: "Email Failed",
        description: error.message || "Failed to send custom emails",
        variant: "destructive",
      });
    },
  });

  const handleQuizLiveNotification = () => {
    if (!selectedPaper) {
      toast({
        title: "Selection Required",
        description: "Please select a question paper",
        variant: "destructive",
      });
      return;
    }
    quizLiveMutation.mutate({ paperId: parseInt(selectedPaper) });
  };

  const handleQuizReminder = (hoursLeft: number) => {
    if (!selectedPaper) {
      toast({
        title: "Selection Required",
        description: "Please select a question paper",
        variant: "destructive",
      });
      return;
    }
    quizReminderMutation.mutate({ 
      paperId: parseInt(selectedPaper), 
      hoursLeft,
      studentIds: selectedStudents.length > 0 ? selectedStudents.map(id => parseInt(id)) : undefined
    });
  };

  const handleCustomEmail = () => {
    if (!customSubject || !customMessage || selectedStudents.length === 0) {
      toast({
        title: "Missing Information",
        description: "Please fill in subject, message, and select at least one student",
        variant: "destructive",
      });
      return;
    }

    const studentEmails = safeStudents
      .filter(student => selectedStudents.includes(student.id.toString()))
      .map(student => student.email);

    customEmailMutation.mutate({
      recipients: studentEmails,
      subject: customSubject,
      message: customMessage,
      isHtml
    });
  };

  if (papersLoading || studentsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // Ensure papers and students are arrays
  const safePapers = Array.isArray(papers) ? papers : [];
  const safeStudents = Array.isArray(students) ? students : [];

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-auto p-6">
          <div className="max-w-6xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Email Notifications</h1>
                <p className="text-gray-600 mt-1">Manage automated quiz notifications and custom emails</p>
              </div>
              <Button
                onClick={() => testEmailMutation.mutate()}
                disabled={testEmailMutation.isPending}
                variant="outline"
                className="flex items-center gap-2"
              >
                {testEmailMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <TestTube className="h-4 w-4" />
                )}
                Test Email Service
              </Button>
            </div>

            {/* Quiz Notifications */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  Automated Quiz Notifications
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="paper-select">Select Question Paper</Label>
                  <Select value={selectedPaper} onValueChange={setSelectedPaper}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a question paper..." />
                    </SelectTrigger>
                    <SelectContent>
                      {safePapers.map((paper) => (
                        <SelectItem key={paper.id} value={paper.id.toString()}>
                          {paper.title} ({paper.status}) - {paper.totalMarks} marks
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Button
                    onClick={handleQuizLiveNotification}
                    disabled={quizLiveMutation.isPending || !selectedPaper}
                    className="flex items-center gap-2"
                  >
                    {quizLiveMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Bell className="h-4 w-4" />
                    )}
                    Send "Quiz Live" Alert
                  </Button>

                  <Button
                    onClick={() => handleQuizReminder(24)}
                    disabled={quizReminderMutation.isPending || !selectedPaper}
                    variant="outline"
                    className="flex items-center gap-2"
                  >
                    {quizReminderMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Clock className="h-4 w-4" />
                    )}
                    24-Hour Reminder
                  </Button>

                  <Button
                    onClick={() => handleQuizReminder(1)}
                    disabled={quizReminderMutation.isPending || !selectedPaper}
                    variant="outline"
                    className="flex items-center gap-2"
                  >
                    {quizReminderMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Clock className="h-4 w-4" />
                    )}
                    1-Hour Reminder
                  </Button>
                </div>

                <div className="bg-blue-50 p-4 rounded-lg">
                  <h4 className="font-medium text-blue-900 mb-2">📅 Automated Scheduler Information</h4>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>• Quiz live notifications are sent automatically when papers are published</li>
                    <li>• 24-hour reminders are sent automatically to students who haven't completed quizzes</li>
                    <li>• 1-hour urgent reminders are sent automatically before quiz deadlines</li>
                    <li>• The scheduler runs in the background and checks every few minutes</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            {/* Custom Email */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Send className="h-5 w-5" />
                  Send Custom Email
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="student-select">Select Recipients</Label>
                  <Select 
                    value={selectedStudents.join(",")} 
                    onValueChange={(value) => {
                      if (value) {
                        const ids = value.split(",");
                        setSelectedStudents(ids);
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose students..." />
                    </SelectTrigger>
                    <SelectContent>
                      {safeStudents.map((student) => (
                        <SelectItem key={student.id} value={student.id.toString()}>
                          {student.name} ({student.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedStudents.length > 0 && (
                    <p className="text-sm text-gray-600 mt-1">
                      {selectedStudents.length} student{selectedStudents.length > 1 ? 's' : ''} selected
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="subject">Subject</Label>
                  <Input
                    id="subject"
                    value={customSubject}
                    onChange={(e) => setCustomSubject(e.target.value)}
                    placeholder="Enter email subject..."
                  />
                </div>

                <div>
                  <Label htmlFor="message">Message</Label>
                  <Textarea
                    id="message"
                    value={customMessage}
                    onChange={(e) => setCustomMessage(e.target.value)}
                    placeholder="Enter your message..."
                    rows={6}
                  />
                </div>

                <div className="flex items-center gap-4">
                  <Button
                    onClick={handleCustomEmail}
                    disabled={customEmailMutation.isPending}
                    className="flex items-center gap-2"
                  >
                    {customEmailMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    Send Custom Email
                  </Button>

                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={isHtml}
                      onChange={(e) => setIsHtml(e.target.checked)}
                      className="rounded"
                    />
                    Send as HTML
                  </label>
                </div>
              </CardContent>
            </Card>

            {/* Status Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-100 rounded-full">
                      <Clock className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Scheduler Status</p>
                      <p className="font-semibold text-green-600">Running</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 rounded-full">
                      <Users className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Active Students</p>
                      <p className="font-semibold text-blue-600">{safeStudents.length}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-purple-100 rounded-full">
                      <Bell className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Available Papers</p>
                      <p className="font-semibold text-purple-600">{safePapers.length}</p>
                    </div>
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