import { useState, useEffect } from 'react';
import { useParams } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, File, FileQuestion, CheckCircle2, XCircle } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { usePapers } from '@/hooks/use-papers';
import { useInstitutes } from '@/hooks/use-institutes';
import { PAPER_STATUS, QUESTION_TYPES, DIFFICULTY_LEVELS } from '@/lib/constants';
import { formatDateTime } from '@/lib/utils';
import { Subject } from '@shared/schema';

export default function PaperDetail() {
  const { id } = useParams();
  const paperId = parseInt(id);
  const [tab, setTab] = useState('details');
  
  // Get paper details and questions using existing usePapers hook
  const { 
    currentPaper, 
    paperQuestions, 
    generatePdf,
    getPaperDetails,
    updatePaperStatus,
    isGeneratingPdf,
    isLoading: papersLoading
  } = usePapers();
  
  // Load paper details when component mounts
  useEffect(() => {
    const loadPaper = async () => {
      try {
        await getPaperDetails(paperId);
      } catch (error) {
        console.error("Error loading paper details on mount:", error);
      }
    };
    
    loadPaper();
  }, [paperId, getPaperDetails]);
  
  // Get list of institutes for finding the institute name
  const { institutes } = useInstitutes();
  
  // Use React Query to fetch subject data
  const { data: subjectData, isLoading: subjectLoading } = useQuery({
    queryKey: [`/api/direct-subjects/${currentPaper?.subjectId || 0}`],
    queryFn: async () => {
      if (!currentPaper?.subjectId) return { subject: null };
      try {
        const response = await fetch(`/api/direct-subjects/${currentPaper.subjectId}`);
        if (!response.ok) {
          throw new Error('Failed to fetch subject data');
        }
        return response.json();
      } catch (error) {
        console.error('Error fetching subject:', error);
        return { subject: null };
      }
    },
    enabled: !!currentPaper?.subjectId && currentPaper.subjectId > 0,
    staleTime: 5 * 60 * 1000, // 5 minutes cache
  });
  
  // Find institute name from the list of institutes
  const institute = currentPaper?.instituteId 
    ? institutes.find(i => i.id === currentPaper.instituteId) 
    : undefined;
  
  const handleGeneratePdf = (type: 'paper' | 'answer_key' | 'solution') => {
    generatePdf(paperId, type);
  };
  
  const handleUpdateStatus = async (status: keyof typeof PAPER_STATUS) => {
    try {
      await updatePaperStatus(paperId, status);
      // Refresh the details
      await getPaperDetails(paperId);
    } catch (error) {
      console.error("Error updating paper status:", error);
    }
  };
  
  if (papersLoading || !currentPaper) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }
  
  return (
    <DashboardLayout>
      <div className="container mx-auto p-4">
        <div className="flex flex-col md:flex-row items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold mb-2">{currentPaper.title}</h1>
            <div className="flex flex-wrap gap-2 mb-4">
              <Badge variant="outline">{PAPER_STATUS[currentPaper.status]}</Badge>
              {subjectData?.subject?.name && (
                <Badge>{subjectData.subject.name}</Badge>
              )}
              {institute?.name && (
                <Badge variant="secondary">{institute.name}</Badge>
              )}
            </div>
          </div>
          
          <div className="flex flex-wrap gap-2 mt-4 md:mt-0">
            <Button 
              variant="outline" 
              onClick={() => handleGeneratePdf('paper')}
              disabled={isGeneratingPdf}
            >
              {isGeneratingPdf ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <File className="mr-2 h-4 w-4" />}
              Download Paper
            </Button>
            <Button 
              variant="outline" 
              onClick={() => handleGeneratePdf('answer_key')}
              disabled={isGeneratingPdf}
            >
              {isGeneratingPdf ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <File className="mr-2 h-4 w-4" />}
              Download Answer Key
            </Button>
            <Button 
              variant="outline" 
              onClick={() => handleGeneratePdf('solution')}
              disabled={isGeneratingPdf}
            >
              {isGeneratingPdf ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <File className="mr-2 h-4 w-4" />}
              Download Solution
            </Button>
          </div>
        </div>
        
        {currentPaper.status === PAPER_STATUS.PENDING_REVIEW && (
          <div className="flex gap-2 mb-6">
            <Button 
              variant="default" 
              className="bg-green-600 hover:bg-green-700"
              onClick={() => handleUpdateStatus(PAPER_STATUS.APPROVED)}
            >
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Approve Paper
            </Button>
            <Button 
              variant="destructive" 
              onClick={() => handleUpdateStatus(PAPER_STATUS.REJECTED)}
            >
              <XCircle className="mr-2 h-4 w-4" />
              Reject Paper
            </Button>
          </div>
        )}
        
        <Tabs defaultValue="details" value={tab} onValueChange={setTab} className="w-full">
          <TabsList className="grid w-full md:w-[400px] grid-cols-2">
            <TabsTrigger value="details">Paper Details</TabsTrigger>
            <TabsTrigger value="questions">Questions ({paperQuestions.length})</TabsTrigger>
          </TabsList>
          
          <TabsContent value="details" className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Exam Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="grid grid-cols-2">
                      <span className="font-medium">Exam Date:</span>
                      <span>{currentPaper.examDate ? formatDateTime(currentPaper.examDate) : 'Not specified'}</span>
                    </div>
                    <div className="grid grid-cols-2">
                      <span className="font-medium">Duration:</span>
                      <span>{currentPaper.duration} minutes</span>
                    </div>
                    <div className="grid grid-cols-2">
                      <span className="font-medium">Total Marks:</span>
                      <span>{currentPaper.totalMarks}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Paper Settings</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {currentPaper.settings?.headerText && (
                      <div className="grid grid-cols-2">
                        <span className="font-medium">Header:</span>
                        <span>{currentPaper.settings.headerText}</span>
                      </div>
                    )}
                    {currentPaper.settings?.footerText && (
                      <div className="grid grid-cols-2">
                        <span className="font-medium">Footer:</span>
                        <span>{currentPaper.settings.footerText}</span>
                      </div>
                    )}
                    {currentPaper.settings?.watermarkText && (
                      <div className="grid grid-cols-2">
                        <span className="font-medium">Watermark:</span>
                        <span>{currentPaper.settings.watermarkText}</span>
                      </div>
                    )}
                    {currentPaper.settings?.difficultyDistribution && (
                      <div className="grid grid-cols-2">
                        <span className="font-medium">Difficulty:</span>
                        <span>
                          Easy: {currentPaper.settings.difficultyDistribution.easy}%,
                          Medium: {currentPaper.settings.difficultyDistribution.medium}%,
                          Hard: {currentPaper.settings.difficultyDistribution.hard}%
                        </span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
              
              {currentPaper.description && (
                <Card className="md:col-span-2">
                  <CardHeader>
                    <CardTitle>Description</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p>{currentPaper.description}</p>
                  </CardContent>
                </Card>
              )}
              
              {currentPaper.instructions && (
                <Card className="md:col-span-2">
                  <CardHeader>
                    <CardTitle>Instructions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div dangerouslySetInnerHTML={{ __html: currentPaper.instructions }} />
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
          
          <TabsContent value="questions" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Questions</CardTitle>
                <CardDescription>
                  Total {paperQuestions.length} questions included in this paper
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[80px]">Q. No.</TableHead>
                      <TableHead>Question</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Difficulty</TableHead>
                      <TableHead className="text-right">Marks</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paperQuestions.map((pq) => (
                      <TableRow key={pq.id}>
                        <TableCell className="font-medium">{pq.questionNumber || '-'}</TableCell>
                        <TableCell>
                          <div dangerouslySetInnerHTML={{ 
                            __html: pq.question?.content?.slice(0, 100) + (pq.question?.content?.length > 100 ? '...' : '') 
                          }} />
                        </TableCell>
                        <TableCell>
                          {pq.question?.type ? QUESTION_TYPES[pq.question.type as keyof typeof QUESTION_TYPES] : '-'}
                        </TableCell>
                        <TableCell>
                          {pq.question?.difficulty ? 
                            DIFFICULTY_LEVELS[pq.question.difficulty as keyof typeof DIFFICULTY_LEVELS] : '-'}
                        </TableCell>
                        <TableCell className="text-right">{pq.marks}</TableCell>
                      </TableRow>
                    ))}
                    {paperQuestions.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-4">
                          No questions found in this paper
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}