import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { useEffect, useState, useCallback } from "react";
import { usePapers } from "@/hooks/use-papers";
import { useAuth } from "@/hooks/use-auth";
import { useInstitutes } from "@/hooks/use-institutes";
import { 
  FileText, 
  Plus, 
  Search, 
  Download, 
  CheckCircle2, 
  Clock, 
  File, 
  FileQuestion 
} from "lucide-react";
import { Link } from "wouter";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useQuestionBank } from "@/hooks/use-question-bank";
import { Badge } from "@/components/ui/badge";
import { PAPER_STATUS, PAPER_STATUS_COLORS, PAPER_STATUS_LABELS, USER_ROLES } from "@/lib/constants";
import { PaperList } from "@/components/custom/paper-list";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";

export default function PaperGeneratorIndex() {
  const { user } = useAuth();
  const { toast } = useToast();
  const {
    institutes,
    getInstitutes,
    isLoading: isLoadingInstitutes,
  } = useInstitutes();
  
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<string>("all");
  const [selectedInstituteId, setSelectedInstituteId] = useState<number | null>(null);
  
  const isSuperAdmin = user?.role === USER_ROLES.SUPER_ADMIN;
  
  // Load institutes if super admin
  useEffect(() => {
    if (isSuperAdmin) {
      getInstitutes();
    }
  }, [isSuperAdmin, getInstitutes]);
  
  // Initialize selected institute first
  useEffect(() => {
    if (user) {
      if (user.instituteId) {
        // Regular user with an institute
        setSelectedInstituteId(user.instituteId);
      } else if (isSuperAdmin && institutes.length > 0) {
        // Super admin without an institute - use the first available
        setSelectedInstituteId(institutes[0].id);
      }
    }
  }, [user, institutes, isSuperAdmin]);
  
  // Use the hooks after state initialization
  const { 
    getPapers, 
    papers, 
    updatePaperStatus, 
    generatePdf, 
    isLoading 
  } = usePapers({
    instituteId: selectedInstituteId || undefined
  });
  
  const { 
    getSubjects, 
    subjects, 
    isLoadingSubjects 
  } = useQuestionBank();

  // Load subjects when institute changes
  useEffect(() => {
    if (selectedInstituteId) {
      getSubjects(selectedInstituteId);
      // Don't call loadPapers() here - it will be called by the other useEffect
    }
  }, [selectedInstituteId, getSubjects]);

  const loadPapers = useCallback(async () => {
    if (!selectedInstituteId) return;
    
    const filters: any = { instituteId: selectedInstituteId };
    
    if (selectedSubject) {
      filters.subjectId = parseInt(selectedSubject);
    }
    
    if (selectedStatus) {
      filters.status = selectedStatus;
    } else if (activeTab !== "all") {
      // If a tab is selected, filter by that status
      filters.status = activeTab;
    }
    
    console.log("Loading papers with filters:", filters);
    await getPapers(filters);
  }, [selectedInstituteId, selectedSubject, selectedStatus, activeTab, getPapers]);

  // Reload papers when filters change
  useEffect(() => {
    if (selectedInstituteId) {
      loadPapers();
    }
  }, [selectedSubject, selectedStatus, activeTab, selectedInstituteId, loadPapers]);

  const handleInstituteChange = (value: string) => {
    const instituteId = parseInt(value);
    setSelectedInstituteId(instituteId);
    setSelectedSubject(null); // Reset subject when institute changes
  };

  const handleSubjectChange = (value: string) => {
    if (value === "all_subjects") {
      setSelectedSubject(null);
    } else {
      setSelectedSubject(value);
    }
  };

  const handleStatusChange = (value: string) => {
    if (value === "all_statuses") {
      setSelectedStatus(null);
    } else {
      setSelectedStatus(value);
    }
  };

  const handleUpdateStatus = async (paperId: number, status: keyof typeof PAPER_STATUS) => {
    try {
      await updatePaperStatus(paperId, status);
      toast({
        title: "Status Updated",
        description: `Paper status updated to ${PAPER_STATUS_LABELS[status]}`,
      });
      loadPapers();
    } catch (error) {
      console.error("Error updating paper status:", error);
    }
  };

  const handleGeneratePdf = async (paperId: number, type: 'paper' | 'answer_key' | 'solution') => {
    try {
      await generatePdf(paperId, type);
    } catch (error) {
      console.error(`Error generating ${type} PDF:`, error);
    }
  };

  const filteredPapers = searchTerm.length > 0
    ? papers.filter(p => 
        p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.description?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : papers;

  // Group papers by status for status counts
  const paperCounts = {
    all: papers.length,
    draft: papers.filter(p => p.status === PAPER_STATUS.DRAFT).length,
    pending_review: papers.filter(p => p.status === PAPER_STATUS.PENDING_REVIEW).length,
    approved: papers.filter(p => p.status === PAPER_STATUS.APPROVED).length,
    rejected: papers.filter(p => p.status === PAPER_STATUS.REJECTED).length,
  };

  return (
    <DashboardLayout>
      <div className="py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-semibold text-neutral-900">Question Papers</h1>
            <Link href="/paper-generator/create">
              <Button>
                <Plus className="mr-2 h-4 w-4" /> Create Paper
              </Button>
            </Link>
          </div>

          <div className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Paper Filters</CardTitle>
                <CardDescription>Filter question papers by subject and status</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {isSuperAdmin && (
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1">Institute</label>
                      <Select 
                        onValueChange={handleInstituteChange} 
                        value={selectedInstituteId?.toString() || ""}
                        disabled={isLoadingInstitutes}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select institute" />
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
                    <Select 
                      onValueChange={handleSubjectChange}
                      value={selectedSubject || "all_subjects"}
                      disabled={isLoadingSubjects || !selectedInstituteId}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="All subjects" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all_subjects">All subjects</SelectItem>
                        {subjects.map((subject) => (
                          <SelectItem key={subject.id} value={subject.id.toString()}>
                            {subject.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1">Status</label>
                    <Select 
                      onValueChange={handleStatusChange}
                      value={selectedStatus || "all_statuses"}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="All statuses" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all_statuses">All statuses</SelectItem>
                        {Object.entries(PAPER_STATUS_LABELS).map(([value, label]) => (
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
                        placeholder="Search papers..."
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
            <Tabs defaultValue="all" value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid grid-cols-5 mb-4">
                <TabsTrigger value="all" className="relative">
                  All
                  <Badge variant="secondary" className="ml-2">{paperCounts.all}</Badge>
                </TabsTrigger>
                <TabsTrigger value="draft" className="relative">
                  Drafts
                  <Badge variant="secondary" className="ml-2">{paperCounts.draft}</Badge>
                </TabsTrigger>
                <TabsTrigger value="pending_review" className="relative">
                  Pending
                  <Badge variant="secondary" className="ml-2">{paperCounts.pending_review}</Badge>
                </TabsTrigger>
                <TabsTrigger value="approved" className="relative">
                  Approved
                  <Badge variant="secondary" className="ml-2">{paperCounts.approved}</Badge>
                </TabsTrigger>
                <TabsTrigger value="rejected" className="relative">
                  Rejected
                  <Badge variant="secondary" className="ml-2">{paperCounts.rejected}</Badge>
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="all" className="mt-0">
                <Card>
                  <CardHeader>
                    <CardTitle>All Papers</CardTitle>
                    <CardDescription>
                      {filteredPapers.length} papers found
                      {selectedSubject && subjects.find(s => s.id.toString() === selectedSubject)?.name && 
                        ` in ${subjects.find(s => s.id.toString() === selectedSubject)?.name}`}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    {isLoading ? (
                      <div className="flex justify-center items-center py-10">
                        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
                      </div>
                    ) : filteredPapers.length === 0 ? (
                      <div className="text-center py-10 text-neutral-500">
                        <FileText className="mx-auto h-12 w-12 text-neutral-400 mb-4" />
                        <h3 className="text-lg font-medium mb-1">No Papers Found</h3>
                        <p>Try adjusting your filters or create a new paper</p>
                        <Link href="/paper-generator/create">
                          <Button className="mt-4">
                            <Plus className="mr-2 h-4 w-4" /> Create Paper
                          </Button>
                        </Link>
                      </div>
                    ) : (
                      <div className="divide-y divide-neutral-200">
                        {filteredPapers.map((paper) => (
                          <div key={paper.id} className="p-4 hover:bg-neutral-50">
                            <div className="flex justify-between items-start">
                              <div className="flex items-start space-x-4">
                                <div className="h-12 w-12 flex items-center justify-center rounded-full bg-primary-100 text-primary-700">
                                  <FileText className="h-6 w-6" />
                                </div>
                                <div>
                                  <Link href={`/paper-generator/${paper.id}`}>
                                    <span className="text-lg font-medium text-primary-600 hover:underline cursor-pointer">
                                      {paper.title}
                                    </span>
                                  </Link>
                                  <div className="text-sm text-neutral-500 mt-1">
                                    {paper.totalMarks} marks • {paper.duration} minutes
                                    {paper.subjectId && subjects.find(s => s.id === paper.subjectId)?.name && 
                                      ` • ${subjects.find(s => s.id === paper.subjectId)?.name}`}
                                  </div>
                                  {paper.description && (
                                    <p className="text-sm text-neutral-600 mt-2">
                                      {paper.description.length > 100 
                                        ? `${paper.description.substring(0, 100)}...` 
                                        : paper.description}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="flex flex-col items-end space-y-2">
                                <Badge variant={
                                  paper.status === PAPER_STATUS.APPROVED 
                                    ? "success" 
                                    : paper.status === PAPER_STATUS.PENDING_REVIEW 
                                      ? "warning" 
                                      : paper.status === PAPER_STATUS.REJECTED 
                                        ? "destructive" 
                                        : "default"
                                }>
                                  {PAPER_STATUS_LABELS[paper.status as keyof typeof PAPER_STATUS_LABELS]}
                                </Badge>
                                
                                <div className="flex space-x-2">
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button variant="outline" size="sm">
                                        Actions
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      <Link href={`/paper-generator/${paper.id}`}>
                                        <DropdownMenuItem>
                                          <FileQuestion className="mr-2 h-4 w-4" />
                                          <span>View Details</span>
                                        </DropdownMenuItem>
                                      </Link>
                                      
                                      {/* Download options */}
                                      <DropdownMenuItem onSelect={() => handleGeneratePdf(paper.id, 'paper')}>
                                        <File className="mr-2 h-4 w-4" />
                                        <span>Download Paper</span>
                                      </DropdownMenuItem>
                                      <DropdownMenuItem onSelect={() => handleGeneratePdf(paper.id, 'answer_key')}>
                                        <File className="mr-2 h-4 w-4" />
                                        <span>Download Answer Key</span>
                                      </DropdownMenuItem>
                                      <DropdownMenuItem onSelect={() => handleGeneratePdf(paper.id, 'solution')}>
                                        <File className="mr-2 h-4 w-4" />
                                        <span>Download Solution</span>
                                      </DropdownMenuItem>
                                      
                                      {/* Status change options based on current status */}
                                      {paper.status === PAPER_STATUS.DRAFT && (
                                        <AlertDialog>
                                          <AlertDialogTrigger asChild>
                                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                              <Clock className="mr-2 h-4 w-4" />
                                              <span>Submit for Review</span>
                                            </DropdownMenuItem>
                                          </AlertDialogTrigger>
                                          <AlertDialogContent>
                                            <AlertDialogHeader>
                                              <AlertDialogTitle>Submit for Review</AlertDialogTitle>
                                              <AlertDialogDescription>
                                                Are you sure you want to submit this paper for review? 
                                                Once submitted, it will be sent to reviewers.
                                              </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                                              <AlertDialogAction onClick={() => handleUpdateStatus(paper.id, PAPER_STATUS.PENDING_REVIEW)}>
                                                Submit
                                              </AlertDialogAction>
                                            </AlertDialogFooter>
                                          </AlertDialogContent>
                                        </AlertDialog>
                                      )}
                                      
                                      {paper.status === PAPER_STATUS.PENDING_REVIEW && (
                                        <>
                                          <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                              <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                                <CheckCircle2 className="mr-2 h-4 w-4" />
                                                <span>Approve Paper</span>
                                              </DropdownMenuItem>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                              <AlertDialogHeader>
                                                <AlertDialogTitle>Approve Paper</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                  Are you sure you want to approve this paper? 
                                                  This will mark it as ready for use.
                                                </AlertDialogDescription>
                                              </AlertDialogHeader>
                                              <AlertDialogFooter>
                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => handleUpdateStatus(paper.id, PAPER_STATUS.APPROVED)}>
                                                  Approve
                                                </AlertDialogAction>
                                              </AlertDialogFooter>
                                            </AlertDialogContent>
                                          </AlertDialog>
                                          
                                          <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                              <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-red-500">
                                                <span>Reject Paper</span>
                                              </DropdownMenuItem>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                              <AlertDialogHeader>
                                                <AlertDialogTitle>Reject Paper</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                  Are you sure you want to reject this paper? 
                                                  This will send it back to draft status.
                                                </AlertDialogDescription>
                                              </AlertDialogHeader>
                                              <AlertDialogFooter>
                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                <AlertDialogAction 
                                                  onClick={() => handleUpdateStatus(paper.id, PAPER_STATUS.REJECTED)}
                                                  className="bg-red-500 hover:bg-red-600"
                                                >
                                                  Reject
                                                </AlertDialogAction>
                                              </AlertDialogFooter>
                                            </AlertDialogContent>
                                          </AlertDialog>
                                        </>
                                      )}
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="draft" className="mt-0">
                <Card>
                  <CardHeader>
                    <CardTitle>Draft Papers</CardTitle>
                    <CardDescription>Papers that are still being worked on</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <PaperList 
                      papers={filteredPapers.filter(p => p.status === PAPER_STATUS.DRAFT)} 
                      isLoading={isLoading} 
                    />
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="pending_review" className="mt-0">
                <Card>
                  <CardHeader>
                    <CardTitle>Pending Review</CardTitle>
                    <CardDescription>Papers waiting for review and approval</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <PaperList 
                      papers={filteredPapers.filter(p => p.status === PAPER_STATUS.PENDING_REVIEW)} 
                      isLoading={isLoading} 
                    />
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="approved" className="mt-0">
                <Card>
                  <CardHeader>
                    <CardTitle>Approved Papers</CardTitle>
                    <CardDescription>Papers that have been reviewed and approved</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <PaperList 
                      papers={filteredPapers.filter(p => p.status === PAPER_STATUS.APPROVED)} 
                      isLoading={isLoading} 
                    />
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="rejected" className="mt-0">
                <Card>
                  <CardHeader>
                    <CardTitle>Rejected Papers</CardTitle>
                    <CardDescription>Papers that require revisions</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <PaperList 
                      papers={filteredPapers.filter(p => p.status === PAPER_STATUS.REJECTED)} 
                      isLoading={isLoading} 
                    />
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
