import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { useQuestionBank } from "@/hooks/use-question-bank";
import { useAuth } from "@/hooks/use-auth";
import { Plus, Search, Filter, Edit, Upload, FileUp, Trash2, AlertTriangle } from "lucide-react";
import { Link, useLocation } from "wouter";
import { QuestionImport } from "@/components/custom/question-import";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataTable } from "@/components/ui/data-table";
import { ColumnDef } from "@tanstack/react-table";
import { 
  DIFFICULTY_LABELS, 
  DIFFICULTY_LEVELS, 
  QUESTION_TYPE_LABELS, 
  QUESTION_TYPES 
} from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { QuestionTypeRenderer } from "@/components/custom/question-type-renderer";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Separator } from "@/components/ui/separator";

export default function QuestionBankIndex() {
  const { user } = useAuth();
  const { 
    getSubjects, 
    getQuestions,
    deleteQuestion, 
    subjects, 
    questions, 
    isLoadingSubjects, 
    isLoadingQuestions,
    isDeletingQuestion
  } = useQuestionBank();
  
  // Add states for institutes
  const [institutes, setInstitutes] = useState<any[]>([]);
  const [isLoadingInstitutes, setIsLoadingInstitutes] = useState(false);
  const [selectedInstitute, setSelectedInstitute] = useState<string | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  // Fetch institutes for super admin users
  useEffect(() => {
    const fetchInstitutes = async () => {
      if (user?.role === 'SUPER_ADMIN') {
        setIsLoadingInstitutes(true);
        try {
          const response = await fetch('/api/institutes');
          const data = await response.json();
          setInstitutes(data.institutes || []);
        } catch (error) {
          console.error('Error fetching institutes:', error);
        } finally {
          setIsLoadingInstitutes(false);
        }
      }
    };
    
    fetchInstitutes();
  }, [user]);

  // Keep track of whether subjects have been loaded for this institute
  const [subjectsLoaded, setSubjectsLoaded] = useState(false);
  
  // Load subjects only when the institute is changed
  useEffect(() => {
    const loadSubjects = async () => {
      let instituteId = null;
      // For super admin, use selected institute
      if (user?.role === 'SUPER_ADMIN' && selectedInstitute) {
        instituteId = parseInt(selectedInstitute);
      } 
      // For institute users, use their institute ID
      else if (user?.instituteId) {
        instituteId = user.instituteId;
      }
      
      if (instituteId) {
        console.log("Loading subjects for institute ID:", instituteId);
        const result = await getSubjects(instituteId);
        console.log("Loaded subjects:", result);
        setSubjectsLoaded(true);
      }
    };
    
    setSubjectsLoaded(false);
    loadSubjects();
    // Don't include getSubjects in the dependency array to prevent infinite loops
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, selectedInstitute]);

  // Load questions only when a subject is selected
  useEffect(() => {
    const getFilteredQuestions = async () => {
      if (!selectedSubject) return;
      
      let instituteId = null;
      // For super admin, use selected institute
      if (user?.role === 'SUPER_ADMIN' && selectedInstitute) {
        instituteId = parseInt(selectedInstitute);
      } 
      // For institute users, use their institute ID
      else if (user?.instituteId) {
        instituteId = user.instituteId;
      } else {
        return; // No institute ID available
      }
      
      const filters: any = {
        instituteId: instituteId,
        subjectId: parseInt(selectedSubject)
      };
      
      if (selectedDifficulty && selectedDifficulty !== 'all_difficulties') {
        filters.difficulty = selectedDifficulty;
      }
      
      if (selectedType && selectedType !== 'all_types') {
        filters.type = selectedType;
      }
      
      await getQuestions(filters);
    };
    
    getFilteredQuestions();
    // Don't include getQuestions in dependency array to prevent infinite loops
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.role, selectedInstitute, selectedSubject, selectedDifficulty, selectedType]);

  const handleInstituteChange = (value: string) => {
    setSelectedInstitute(value);
    // Reset other selections when institute changes
    setSelectedSubject(null);
    setSelectedDifficulty(null);
    setSelectedType(null);
  };
  
  const handleSubjectChange = (value: string) => {
    setSelectedSubject(value);
  };

  const handleDifficultyChange = (value: string) => {
    setSelectedDifficulty(value);
  };

  const handleTypeChange = (value: string) => {
    setSelectedType(value);
  };

  const navigate = useLocation()[1];
  
  // State for bulk import modal
  const [showImport, setShowImport] = useState(false);

  const handleEditQuestion = (questionId: number) => {
    navigate(`/question-bank/edit/${questionId}`);
  };
  
  // State for delete confirmation dialog
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [questionToDelete, setQuestionToDelete] = useState<number | null>(null);
  
  const handleDeleteQuestion = async () => {
    if (!questionToDelete) return;
    
    try {
      await deleteQuestion(questionToDelete);
      
      // Refresh questions after delete
      if (selectedSubject) {
        const instituteId = user?.role === 'SUPER_ADMIN' && selectedInstitute 
          ? parseInt(selectedInstitute) 
          : user?.instituteId;
        
        if (instituteId) {
          const filters: any = {
            instituteId,
            subjectId: parseInt(selectedSubject)
          };
          
          if (selectedDifficulty && selectedDifficulty !== 'all_difficulties') {
            filters.difficulty = selectedDifficulty;
          }
          
          if (selectedType && selectedType !== 'all_types') {
            filters.type = selectedType;
          }
          
          getQuestions(filters);
        }
      }
      
      // Close dialog
      setIsDeleteDialogOpen(false);
      setQuestionToDelete(null);
    } catch (error) {
      console.error('Error deleting question:', error);
    }
  };

  const handleImportComplete = () => {
    // Refresh questions
    if (selectedSubject) {
      const instituteId = user?.role === 'SUPER_ADMIN' && selectedInstitute 
        ? parseInt(selectedInstitute) 
        : user?.instituteId;
      
      if (instituteId) {
        const filters: any = {
          instituteId,
          subjectId: parseInt(selectedSubject)
        };
        
        if (selectedDifficulty && selectedDifficulty !== 'all_difficulties') {
          filters.difficulty = selectedDifficulty;
        }
        
        if (selectedType && selectedType !== 'all_types') {
          filters.type = selectedType;
        }
        
        getQuestions(filters);
      }
    }
    setShowImport(false);
  };

  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "content",
      header: "Question",
      cell: ({ row }) => {
        const question = row.original;
        return (
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value={`question-${question.id}`} className="border-none">
              <AccordionTrigger className="py-0">
                <div className="text-left">
                  <div dangerouslySetInnerHTML={{ __html: question.content.substring(0, 100) + (question.content.length > 100 ? "..." : "") }} />
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="py-2">
                  <QuestionTypeRenderer 
                    question={question} 
                    showMetadata={false}
                    showSolution={true}
                  />
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        );
      },
    },
    {
      accessorKey: "type",
      header: "Type",
      cell: ({ row }) => {
        const type = row.getValue("type") as keyof typeof QUESTION_TYPE_LABELS;
        return <span>{QUESTION_TYPE_LABELS[type]}</span>;
      },
    },
    {
      accessorKey: "difficulty",
      header: "Difficulty",
      cell: ({ row }) => {
        const difficulty = row.getValue("difficulty") as keyof typeof DIFFICULTY_LABELS;
        
        // Get appropriate styling based on difficulty
        let badgeClass = "";
        if (difficulty === DIFFICULTY_LEVELS.EASY) {
          badgeClass = "bg-green-100 text-green-800 border-green-200";
        } else if (difficulty === DIFFICULTY_LEVELS.MEDIUM) {
          badgeClass = "bg-yellow-100 text-yellow-800 border-yellow-200";
        } else {
          badgeClass = "bg-red-100 text-red-800 border-red-200";
        }
        
        return (
          <Badge variant="outline" className={badgeClass}>
            {DIFFICULTY_LABELS[difficulty]}
          </Badge>
        );
      },
    },
    {
      accessorKey: "marks",
      header: "Marks",
      cell: ({ row }) => {
        return <span>{row.getValue("marks")}</span>;
      },
    },
    {
      accessorKey: "usageCount",
      header: "Used",
      cell: ({ row }) => {
        return <span>{row.getValue("usageCount")} times</span>;
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const question = row.original;
        return (
          <div className="flex space-x-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => handleEditQuestion(question.id)}
              className="h-8 w-8 p-0"
            >
              <Edit className="h-4 w-4" />
              <span className="sr-only">Edit</span>
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => {
                setQuestionToDelete(question.id);
                setIsDeleteDialogOpen(true);
              }}
              className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
            >
              <Trash2 className="h-4 w-4" />
              <span className="sr-only">Delete</span>
            </Button>
          </div>
        );
      },
    },
  ];

  const filteredQuestions = searchTerm.length > 0
    ? questions.filter(q => 
        q.content.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : questions;

  return (
    <DashboardLayout>
      <div className="py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-neutral-900">Question Bank</h1>
              <div className="flex mt-2 space-x-4">
                <Link href="/question-bank/subjects">
                  <span className="text-sm text-primary hover:text-primary/80 transition-colors">
                    Manage Subjects
                  </span>
                </Link>
                <Link href="/question-bank/chapters">
                  <span className="text-sm text-primary hover:text-primary/80 transition-colors">
                    Manage Chapters
                  </span>
                </Link>
                <Link href="/question-bank/topics">
                  <span className="text-sm text-primary hover:text-primary/80 transition-colors">
                    Manage Topics
                  </span>
                </Link>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Button 
                variant="outline" 
                className="mr-2"
                onClick={() => setShowImport(true)}
                disabled={!selectedSubject}
              >
                <FileUp className="mr-2 h-4 w-4" /> Import Questions
              </Button>
              <Link href="/question-bank/create">
                <Button>
                  <Plus className="mr-2 h-4 w-4" /> Add Question
                </Button>
              </Link>
            </div>
          </div>

          <div className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Question Filters</CardTitle>
                <CardDescription>Filter questions by subject, difficulty, and type</CardDescription>
              </CardHeader>
              <CardContent>
                <div className={`grid grid-cols-1 gap-4 ${user?.role === 'SUPER_ADMIN' ? 'md:grid-cols-3 lg:grid-cols-5' : 'md:grid-cols-4'}`}>
                  {/* Institute selector for super admin */}
                  {user?.role === 'SUPER_ADMIN' && (
                    <div className="md:col-span-1 lg:col-span-1">
                      <label className="block text-sm font-medium text-neutral-700 mb-1">Institute <span className="text-red-500">*</span></label>
                      <Select 
                        onValueChange={handleInstituteChange}
                        value={selectedInstitute || undefined}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select an institute" />
                        </SelectTrigger>
                        <SelectContent>
                          {institutes.map((institute) => (
                            <SelectItem key={institute.id} value={institute.id.toString()}>
                              {institute.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1">Subject</label>
                    <Select onValueChange={handleSubjectChange} value={selectedSubject || undefined}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a subject" />
                      </SelectTrigger>
                      <SelectContent>
                        {subjects.map((subject) => (
                          <SelectItem key={subject.id} value={subject.id.toString()}>
                            {subject.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1">Difficulty</label>
                    <Select onValueChange={handleDifficultyChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="All difficulties" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all_difficulties">All difficulties</SelectItem>
                        {Object.entries(DIFFICULTY_LABELS).map(([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1">Question Type</label>
                    <Select onValueChange={handleTypeChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="All types" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all_types">All types</SelectItem>
                        {Object.entries(QUESTION_TYPE_LABELS).map(([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1">Search</label>
                    <div className="relative">
                      <Input
                        placeholder="Search questions..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pr-10"
                      />
                      <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-neutral-400" />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Questions</CardTitle>
                <CardDescription>
                  {filteredQuestions.length} questions found
                  {selectedSubject && subjects.find(s => s.id.toString() === selectedSubject)?.name && 
                    ` in ${subjects.find(s => s.id.toString() === selectedSubject)?.name}`}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {user?.role === 'SUPER_ADMIN' && !selectedInstitute ? (
                  <div className="text-center py-10 text-neutral-500">
                    <Filter className="mx-auto h-12 w-12 text-neutral-400 mb-4" />
                    <h3 className="text-lg font-medium mb-1">Select an Institute</h3>
                    <p>As a Super Admin, you need to select an institute first</p>
                  </div>
                ) : !selectedSubject ? (
                  <div className="text-center py-10 text-neutral-500">
                    <Filter className="mx-auto h-12 w-12 text-neutral-400 mb-4" />
                    <h3 className="text-lg font-medium mb-1">Select a Subject</h3>
                    <p>Please select a subject to view questions</p>
                  </div>
                ) : isLoadingQuestions ? (
                  <div className="flex justify-center items-center py-10">
                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
                  </div>
                ) : filteredQuestions.length === 0 ? (
                  <div className="text-center py-10 text-neutral-500">
                    <Search className="mx-auto h-12 w-12 text-neutral-400 mb-4" />
                    <h3 className="text-lg font-medium mb-1">No Questions Found</h3>
                    <p>Try adjusting your filters or add new questions</p>
                    <Link href="/question-bank/create">
                      <Button className="mt-4">
                        <Plus className="mr-2 h-4 w-4" /> Add Question
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <DataTable
                    columns={columns}
                    data={filteredQuestions}
                    searchColumn="content"
                    searchPlaceholder="Search questions..."
                  />
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Question Import Dialog */}
      <Dialog open={showImport} onOpenChange={setShowImport}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Import Questions</DialogTitle>
            <DialogDescription>
              Upload a CSV or Excel file with questions to import into the question bank
            </DialogDescription>
          </DialogHeader>
          
          {selectedSubject && (
            <QuestionImport 
              instituteId={user?.role === 'SUPER_ADMIN' && selectedInstitute 
                ? parseInt(selectedInstitute) 
                : user?.instituteId || 0}
              subjectId={parseInt(selectedSubject)}
              onImportComplete={handleImportComplete}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <AlertTriangle className="h-5 w-5 text-red-500 mr-2" />
              Delete Question
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this question? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end space-x-2 mt-4">
            <Button 
              variant="outline" 
              onClick={() => setIsDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDeleteQuestion}
              disabled={isDeletingQuestion}
            >
              {isDeletingQuestion ? (
                <>
                  <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                  Deleting...
                </>
              ) : (
                "Delete Question"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
