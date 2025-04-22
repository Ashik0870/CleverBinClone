import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { useLocation, useParams, Link } from "wouter";
import { useQuestionBank } from "@/hooks/use-question-bank";
import { useToast } from "@/hooks/use-toast";
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle,
  CardDescription,
  CardFooter
} from "@/components/ui/card";
import { QuestionForm } from "@/components/custom/question-form";
import { ArrowLeft } from "lucide-react";
import { Question } from "@shared/schema";

export default function EditQuestion() {
  const { id } = useParams();
  const [_, navigate] = useLocation();
  const { toast } = useToast();
  const { questions, getQuestions, updateQuestion } = useQuestionBank();
  const [question, setQuestion] = useState<Question | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchQuestion = async () => {
      setIsLoading(true);
      try {
        // Try to find the question in the current list first
        const questionId = parseInt(id);
        let foundQuestion = questions.find(q => q.id === questionId);
        
        // If not found, fetch it directly
        if (!foundQuestion) {
          const response = await fetch(`/api/questions/${questionId}`);
          if (!response.ok) {
            throw new Error(`Failed to fetch question: ${response.status}`);
          }
          const data = await response.json();
          foundQuestion = data.question;
        }
        
        if (foundQuestion) {
          setQuestion(foundQuestion);
        } else {
          toast({
            title: "Error",
            description: "Question not found",
            variant: "destructive"
          });
          navigate("/question-bank");
        }
      } catch (error: any) {
        console.error("Error fetching question:", error);
        toast({
          title: "Error",
          description: error.message || "Failed to fetch question",
          variant: "destructive"
        });
        navigate("/question-bank");
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchQuestion();
  }, [id, questions, navigate, toast]);

  const handleSubmit = async (data: any) => {
    try {
      await updateQuestion(parseInt(id), data);
      toast({
        title: "Success",
        description: "Question updated successfully"
      });
      navigate("/question-bank");
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update question",
        variant: "destructive"
      });
    }
  };

  return (
    <DashboardLayout>
      <div className="py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
          <div className="flex items-center mb-6">
            <Button 
              variant="ghost" 
              size="sm" 
              className="mr-2" 
              onClick={() => navigate("/question-bank")}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Questions
            </Button>
          </div>
          <h1 className="text-2xl font-semibold text-neutral-900 mb-6">Edit Question</h1>
          
          {isLoading ? (
            <div className="flex justify-center items-center py-10">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
            </div>
          ) : question ? (
            <QuestionForm 
              initialValues={question}
              onSubmit={handleSubmit}
              isEdit={true}
            />
          ) : (
            <Card>
              <CardContent className="py-10">
                <div className="text-center">
                  <h3 className="text-lg font-medium mb-2">Question not found</h3>
                  <p className="text-neutral-500 mb-4">The question you're looking for doesn't exist or you don't have permission to view it.</p>
                  <Link href="/question-bank">
                    <Button>
                      Go back to Question Bank
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}