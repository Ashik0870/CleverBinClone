import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertCircle, Loader2, Plus, Trash2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { USER_ROLES } from "@/lib/constants";

// Types
type Subject = {
  id: number;
  name: string;
  code: string;
  instituteId: number;
};

type User = {
  id: number;
  name: string;
  username: string;
  email: string;
  role: string;
  instituteId: number;
};

type FacultyAssignment = {
  id: number;
  userId: number;
  subjectId: number;
  instituteId: number;
  createdAt: string;
  createdBy: number;
  subjectName: string;
  subjectCode: string;
};

type FacultyWithAssignments = {
  id: number;
  name: string;
  email: string;
  username: string;
  assignments: FacultyAssignment[];
};

export default function FacultyAssignmentsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedFacultyId, setSelectedFacultyId] = useState<number | null>(null);
  const [selectedInstituteId, setSelectedInstituteId] = useState<number | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null);

  // Set institute ID based on user role
  useEffect(() => {
    if (user) {
      if (user.role === USER_ROLES.INSTITUTE_ADMIN && user.instituteId) {
        setSelectedInstituteId(user.instituteId);
      } else if (user.role === USER_ROLES.SUPER_ADMIN && !selectedInstituteId) {
        // Super admin needs to select an institute
      }
    }
  }, [user]);

  // Fetch institutes (for super admin)
  const { data: institutesData } = useQuery<{ institutes: { id: number; name: string }[] }>({
    queryKey: ["/api/institutes"],
    queryFn: ({ signal }) => 
      apiRequest("GET", "/api/institutes", undefined, { signal })
        .then(res => res.json()),
    enabled: user?.role === USER_ROLES.SUPER_ADMIN
  });

  // Fetch faculty users from the selected institute
  const { data: facultyData, isLoading: isLoadingFaculty } = useQuery<{ users: User[] }>({
    queryKey: ["/api/users", { role: "FACULTY", instituteId: selectedInstituteId }],
    queryFn: ({ signal }) => 
      apiRequest("GET", `/api/users?role=FACULTY&instituteId=${selectedInstituteId}`, undefined, { signal })
        .then(res => res.json()),
    enabled: !!selectedInstituteId
  });

  // Fetch subject assignments for selected faculty
  const { data: assignmentsData, isLoading: isLoadingAssignments } = useQuery<FacultyAssignment[]>({
    queryKey: ["/api/faculty/subject-assignments", selectedFacultyId],
    queryFn: ({ signal }) => 
      apiRequest("GET", `/api/faculty/subject-assignments/${selectedFacultyId}`, undefined, { signal })
        .then(res => res.json()),
    enabled: !!selectedFacultyId
  });

  // Fetch available subjects for assignment
  const { data: availableSubjectsData, isLoading: isLoadingSubjects, refetch: refetchAvailableSubjects } = useQuery<Subject[]>({
    queryKey: ["/api/faculty/available-subjects", selectedFacultyId, selectedInstituteId],
    queryFn: ({ signal }) => 
      apiRequest("GET", `/api/faculty/${selectedFacultyId}/available-subjects/${selectedInstituteId}`, undefined, { signal })
        .then(res => res.json()),
    enabled: !!selectedFacultyId && !!selectedInstituteId && showAddDialog
  });

  // Assign subject to faculty mutation
  const assignSubjectMutation = useMutation({
    mutationFn: async (data: { userId: number; subjectId: number; instituteId: number }) => {
      const response = await apiRequest("POST", "/api/faculty/subject-assignment", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Subject assigned successfully",
        description: "The faculty member now has access to this subject",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/faculty/subject-assignments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/faculty/available-subjects"] });
      setShowAddDialog(false);
      setSelectedSubjectId(null);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to assign subject",
        description: error.message || "An error occurred while assigning the subject",
        variant: "destructive",
      });
    }
  });

  // Remove subject assignment mutation
  const removeAssignmentMutation = useMutation({
    mutationFn: async (assignmentId: number) => {
      const response = await apiRequest("DELETE", `/api/faculty/subject-assignment/${assignmentId}`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Assignment removed",
        description: "Subject assignment has been removed from this faculty member",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/faculty/subject-assignments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/faculty/available-subjects"] });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to remove assignment",
        description: error.message || "An error occurred while removing the assignment",
        variant: "destructive",
      });
    }
  });

  // Handle assignment submission
  const handleAssignSubject = () => {
    if (!selectedFacultyId || !selectedSubjectId || !selectedInstituteId) {
      toast({
        title: "Missing information",
        description: "Please select a faculty member, subject, and institute",
        variant: "destructive",
      });
      return;
    }

    assignSubjectMutation.mutate({
      userId: selectedFacultyId,
      subjectId: selectedSubjectId,
      instituteId: selectedInstituteId
    });
  };

  // Group faculty users with their assignments
  const facultyWithAssignments: FacultyWithAssignments[] = facultyData?.users.map(faculty => ({
    ...faculty,
    assignments: assignmentsData && selectedFacultyId === faculty.id ? assignmentsData : []
  })) || [];

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Faculty Subject Assignments</h1>
      </div>

      {user?.role === USER_ROLES.SUPER_ADMIN && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Select Institute</CardTitle>
            <CardDescription>
              Choose an institute to manage faculty subject assignments
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Select
              value={selectedInstituteId?.toString() || ""}
              onValueChange={(value) => setSelectedInstituteId(parseInt(value))}
            >
              <SelectTrigger className="w-full md:w-1/2">
                <SelectValue placeholder="Select an institute" />
              </SelectTrigger>
              <SelectContent>
                {institutesData?.institutes.map((institute) => (
                  <SelectItem key={institute.id} value={institute.id.toString()}>
                    {institute.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      )}

      {!selectedInstituteId && user?.role === USER_ROLES.SUPER_ADMIN && (
        <Alert className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>No Institute Selected</AlertTitle>
          <AlertDescription>
            Please select an institute to view and manage faculty subject assignments.
          </AlertDescription>
        </Alert>
      )}

      {selectedInstituteId && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="md:col-span-1">
            <CardHeader>
              <CardTitle>Faculty Members</CardTitle>
              <CardDescription>
                Select a faculty member to manage their subject assignments
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingFaculty ? (
                <div className="flex justify-center p-4">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : facultyData?.users.length === 0 ? (
                <Alert>
                  <AlertTitle>No Faculty Found</AlertTitle>
                  <AlertDescription>
                    No faculty members found for this institute.
                  </AlertDescription>
                </Alert>
              ) : (
                <div className="space-y-2">
                  {facultyData?.users.map((faculty) => (
                    <Button
                      key={faculty.id}
                      variant={selectedFacultyId === faculty.id ? "default" : "outline"}
                      className="w-full justify-start"
                      onClick={() => setSelectedFacultyId(faculty.id)}
                    >
                      <div className="text-left">
                        <div>{faculty.name}</div>
                        <div className="text-xs text-muted-foreground">{faculty.email}</div>
                      </div>
                    </Button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Subject Assignments</CardTitle>
                <CardDescription>
                  {selectedFacultyId
                    ? `Manage subject assignments for the selected faculty member`
                    : `Select a faculty member to view their subject assignments`}
                </CardDescription>
              </div>
              {selectedFacultyId && (
                <Button 
                  onClick={() => {
                    setShowAddDialog(true);
                    refetchAvailableSubjects();
                  }}
                  size="sm"
                >
                  <Plus className="h-4 w-4 mr-2" /> Assign Subject
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {!selectedFacultyId ? (
                <Alert>
                  <AlertTitle>No Faculty Selected</AlertTitle>
                  <AlertDescription>
                    Please select a faculty member from the list to manage their subject assignments.
                  </AlertDescription>
                </Alert>
              ) : isLoadingAssignments ? (
                <div className="flex justify-center p-4">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : assignmentsData?.length === 0 ? (
                <Alert>
                  <AlertTitle>No Assignments Found</AlertTitle>
                  <AlertDescription>
                    This faculty member has no subject assignments yet. Click "Assign Subject" to add one.
                  </AlertDescription>
                </Alert>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Subject Name</TableHead>
                      <TableHead>Code</TableHead>
                      <TableHead>Assigned On</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {assignmentsData?.map((assignment) => (
                      <TableRow key={assignment.id}>
                        <TableCell className="font-medium">{assignment.subjectName}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{assignment.subjectCode}</Badge>
                        </TableCell>
                        <TableCell>
                          {new Date(assignment.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => removeAssignmentMutation.mutate(assignment.id)}
                            disabled={removeAssignmentMutation.isPending}
                          >
                            {removeAssignmentMutation.isPending ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4 text-destructive" />
                            )}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Add Subject Assignment Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Subject to Faculty</DialogTitle>
            <DialogDescription>
              Select a subject to assign to this faculty member
            </DialogDescription>
          </DialogHeader>
          
          {isLoadingSubjects ? (
            <div className="flex justify-center p-4">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : availableSubjectsData?.length === 0 ? (
            <Alert>
              <AlertTitle>No Available Subjects</AlertTitle>
              <AlertDescription>
                This faculty member is already assigned to all subjects in this institute.
              </AlertDescription>
            </Alert>
          ) : (
            <>
              <Select
                value={selectedSubjectId?.toString() || ""}
                onValueChange={(value) => setSelectedSubjectId(parseInt(value))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a subject" />
                </SelectTrigger>
                <SelectContent>
                  {availableSubjectsData?.map((subject) => (
                    <SelectItem key={subject.id} value={subject.id.toString()}>
                      {subject.name} ({subject.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setShowAddDialog(false)}
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handleAssignSubject}
                  disabled={!selectedSubjectId || assignSubjectMutation.isPending}
                >
                  {assignSubjectMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Assigning...
                    </>
                  ) : (
                    "Assign Subject"
                  )}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}