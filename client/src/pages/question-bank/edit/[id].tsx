import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuestionBank } from "@/hooks/use-question-bank";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Loader2, ArrowLeft, Save } from "lucide-react";
import { QuestionForm } from "@/components/custom/question-form";

export default function EditQuestion() {
  const { id } = useParams();
  const questionId = parseInt(id);
  const [_, navigate] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const { getQuestion, updateQuestion } = useQuestionBank();
  const [question, setQuestion] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchQuestion = async () => {
      if (isNaN(questionId)) {
        toast({
          title: "Invalid question ID",
          description: "The question ID is not valid",
          variant: "destructive",
        });
        navigate("/question-bank");
        return;
      }

      setLoading(true);
      try {
        const questionData = await getQuestion(questionId);
        if (!questionData) {
          toast({
            title: "Question not found",
            description: "The requested question could not be found",
            variant: "destructive",
          });
          navigate("/question-bank");
          return;
        }

        setQuestion(questionData);
      } catch (error: any) {
        toast({
          title: "Error loading question",
          description: error.message || "Failed to load question details",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchQuestion();
    // Remove getQuestion from the dependency array to prevent infinite loops
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionId, navigate, toast]);

  const handleSubmit = async (formData: any) => {
    if (!question) return;

    setSaving(true);
    try {
      console.log('Submitting update for question:', formData);
      
      // Prepare the question data for update, ensuring required fields are present
      const updatedQuestion = {
        ...formData,
        id: question.id,
        instituteId: question.instituteId,
        createdBy: question.createdBy || 1, // Make sure createdBy is included
      };

      // Update the question using the direct SQL API
      console.log('Sending update to API:', updatedQuestion);
      
      // Use a direct fetch to ensure we're hitting the correct endpoint
      const response = await fetch(`/direct-sql-api/direct-questions/${questionId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedQuestion),
      });
      
      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || "Failed to update question");
      }
      
      console.log('Update response:', result);

      toast({
        title: "Question updated",
        description: "The question has been updated successfully",
      });

      // Navigate back to the question bank
      navigate("/question-bank");
    } catch (error: any) {
      console.error('Error updating question:', error);
      toast({
        title: "Error updating question",
        description: error.message || "Failed to update the question",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => navigate("/question-bank")}
                className="mr-4"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Questions
              </Button>
              <h1 className="text-2xl font-semibold text-neutral-900">Edit Question</h1>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Question Details</CardTitle>
              <CardDescription>
                Update the question information below
              </CardDescription>
            </CardHeader>

            <CardContent>
              {loading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : question ? (
                <QuestionForm 
                  defaultValues={question} 
                  onSubmit={handleSubmit}
                  submitButtonLabel="Update Question"
                  submitButtonIcon={<Save className="mr-2 h-4 w-4" />}
                  isSubmitting={saving}
                  showCancelButton={true}
                  onCancel={() => navigate("/question-bank")}
                />
              ) : (
                <div className="text-center py-8 text-neutral-500">
                  <p>Question not found or you don't have permission to edit it.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}