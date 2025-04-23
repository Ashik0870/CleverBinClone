import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { useToast } from "@/hooks/use-toast";
import { useQuestionBank } from "@/hooks/use-question-bank";
import { useAuth } from "@/hooks/use-auth";
import { Upload, FileType, X, Download, Check, AlertCircle, Info } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import * as XLSX from "xlsx";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  DIFFICULTY_LEVELS,
  DIFFICULTY_LABELS,
  QUESTION_TYPES,
  QUESTION_TYPE_LABELS
} from "@/lib/constants";

interface QuestionImportProps {
  instituteId: number;
  subjectId: number;
  onImportComplete: () => void;
}

const SAMPLE_DATA = [
  {
    "content": "What is the capital of France?",
    "type": "MULTIPLE_CHOICE",
    "difficulty": "EASY",
    "marks": 1,
    "options": JSON.stringify({
      "choices": [
        {"id": "a", "text": "London", "isCorrect": false},
        {"id": "b", "text": "Paris", "isCorrect": true},
        {"id": "c", "text": "Berlin", "isCorrect": false},
        {"id": "d", "text": "Madrid", "isCorrect": false}
      ]
    })
  },
  {
    "content": "Solve the equation: 2x + 5 = 15",
    "type": "SHORT_ANSWER",
    "difficulty": "MEDIUM",
    "marks": 2,
    "options": JSON.stringify({
      "correctAnswers": ["5"],
      "solution": "2x + 5 = 15\n2x = 10\nx = 5"
    })
  },
  {
    "content": "The earth rotates around the sun.",
    "type": "TRUE_FALSE",
    "difficulty": "EASY",
    "marks": 1,
    "options": JSON.stringify({
      "correctAnswer": true
    })
  },
  {
    "content": "Complete the sentence: The capital of Italy is ___.",
    "type": "FILL_IN_BLANK",
    "difficulty": "EASY",
    "marks": 1,
    "options": JSON.stringify({
      "blanks": [
        {"id": 1, "answer": "Rome"}
      ]
    })
  }
];

export function QuestionImport({ instituteId, subjectId, onImportComplete }: QuestionImportProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const { createQuestion } = useQuestionBank();
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [importedQuestions, setImportedQuestions] = useState<any[]>([]);
  const [importSuccess, setImportSuccess] = useState<boolean>(false);
  const [importStats, setImportStats] = useState<{
    total: number;
    success: number;
    failed: number;
    errors: string[];
  }>({ total: 0, success: 0, failed: 0, errors: [] });

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      const file = acceptedFiles[0];
      if (file.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" || 
          file.type === "application/vnd.ms-excel" ||
          file.type === "text/csv") {
        setFile(file);
        setFileName(file.name);
        readFile(file);
      } else {
        toast({
          title: "Invalid file format",
          description: "Please upload an Excel or CSV file.",
          variant: "destructive",
        });
      }
    }
  }, [toast]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
      'text/csv': ['.csv']
    },
    maxFiles: 1
  });

  const readFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);
        
        if (jsonData.length > 0) {
          setImportedQuestions(jsonData);
          toast({
            title: "File read successfully",
            description: `Found ${jsonData.length} questions in file`,
          });
        } else {
          toast({
            title: "No data found",
            description: "The file doesn't contain any questions or has an invalid format",
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error("Error reading file:", error);
        toast({
          title: "Error reading file",
          description: "Please make sure the file is a valid Excel or CSV file",
          variant: "destructive",
        });
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleImport = async () => {
    if (!instituteId || !subjectId) {
      toast({
        title: "Missing information",
        description: "Please select an institute and subject first",
        variant: "destructive",
      });
      return;
    }

    if (importedQuestions.length === 0) {
      toast({
        title: "No data to import",
        description: "Please upload a valid file first",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setProgress(0);
    const errors: string[] = [];
    let successCount = 0;
    
    try {
      for (let i = 0; i < importedQuestions.length; i++) {
        const questionData = importedQuestions[i];
        
        try {
          // Handle the options field which might be a string or an object
          let optionsData;
          if (typeof questionData.options === 'string') {
            try {
              // Try to parse as JSON string
              optionsData = JSON.parse(questionData.options);
            } catch (e) {
              // If not valid JSON, create a default structure based on question type
              if (questionData.type === 'MULTIPLE_CHOICE' || questionData.type === 'MULTIPLE_SELECT') {
                optionsData = {
                  choices: [
                    { id: 'a', text: questionData.options, isCorrect: true }
                  ]
                };
              } else {
                optionsData = {
                  correctAnswers: [questionData.options]
                };
              }
            }
          } else if (typeof questionData.options === 'object') {
            // If already an object, use it directly
            optionsData = questionData.options;
          } else {
            // Default empty object
            optionsData = {};
          }
          
          // Convert the imported data to the format expected by the API
          const formattedData = {
            instituteId,
            subjectId,
            content: questionData.content || "",
            type: questionData.type || "MULTIPLE_CHOICE",
            difficulty: questionData.difficulty || "MEDIUM",
            marks: parseInt(questionData.marks) || 1,
            options: optionsData,
            createdBy: user?.id || 1, // Add the current user's ID as the creator
          };
          
          // Create the question
          await createQuestion(formattedData);
          successCount++;
        } catch (error: any) {
          console.error("Error processing row:", error, questionData);
          errors.push(`Row ${i + 1}: ${error.message || "Unknown error"}`);
        }
        
        // Update progress
        setProgress(Math.round(((i + 1) / importedQuestions.length) * 100));
      }
      
      // Set import stats
      setImportStats({
        total: importedQuestions.length,
        success: successCount,
        failed: importedQuestions.length - successCount,
        errors,
      });
      
      setImportSuccess(true);
      
      if (successCount > 0) {
        toast({
          title: "Import completed",
          description: `Successfully imported ${successCount} out of ${importedQuestions.length} questions`,
        });
        
        if (successCount === importedQuestions.length) {
          onImportComplete();
        }
      } else {
        toast({
          title: "Import failed",
          description: "Failed to import any questions. Please check the errors below.",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      console.error("Error importing questions:", error);
      toast({
        title: "Import failed",
        description: error.message || "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  const downloadSampleFile = () => {
    // Create a worksheet from the sample data
    const worksheet = XLSX.utils.json_to_sheet(SAMPLE_DATA);
    
    // Create a workbook and add the worksheet
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Questions");
    
    // Generate and download the Excel file
    XLSX.writeFile(workbook, "question_import_template.xlsx");
  };
  
  const resetImport = () => {
    setFile(null);
    setFileName("");
    setImportedQuestions([]);
    setImportSuccess(false);
    setImportStats({ total: 0, success: 0, failed: 0, errors: [] });
    setProgress(0);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Bulk Import Questions</CardTitle>
        <CardDescription>
          Upload an Excel or CSV file to import multiple questions at once
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!importSuccess ? (
          <>
            <div className="mb-6">
              <Alert className="bg-amber-50 border-amber-200">
                <Info className="h-4 w-4 text-amber-500" />
                <AlertTitle className="text-amber-800">Important Format Instructions</AlertTitle>
                <AlertDescription className="text-amber-700">
                  <p className="mb-2">Your file must have these columns: <strong>content, type, difficulty, marks, options</strong></p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>The <strong>options</strong> column must contain a JSON string</li>
                    <li>See the downloadable template for example formats by question type</li>
                    <li>Make sure to use double quotes for all property names in the JSON</li>
                    <li>The structure depends on the question type (MCQ, short answer, etc.)</li>
                  </ul>
                  <p className="mt-2 text-sm font-medium">Download the template file to see working examples:</p>
                  <Button 
                    variant="secondary" 
                    size="sm" 
                    className="mt-2 bg-white" 
                    onClick={downloadSampleFile}
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Download Template
                  </Button>
                </AlertDescription>
              </Alert>
            </div>

            <div 
              {...getRootProps()} 
              className={`border-2 border-dashed rounded-md p-8 text-center cursor-pointer transition-colors ${
                isDragActive ? "border-primary bg-primary/5" : "border-gray-300 hover:border-primary/50"
              }`}
            >
              <input {...getInputProps()} />
              {file ? (
                <div className="flex flex-col items-center">
                  <FileType className="h-10 w-10 text-primary mb-2" />
                  <p className="text-sm font-medium">{fileName}</p>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="mt-2" 
                    onClick={(e) => {
                      e.stopPropagation();
                      resetImport();
                    }}
                  >
                    <X className="h-4 w-4 mr-1" />
                    Remove
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <Upload className="h-10 w-10 text-gray-400 mb-2" />
                  <p className="text-sm font-medium mb-1">Click or drag file to this area to upload</p>
                  <p className="text-xs text-gray-500">
                    Support for Excel (.xlsx, .xls) and CSV (.csv) files
                  </p>
                </div>
              )}
            </div>

            {isLoading && (
              <div className="mt-6">
                <Label>Importing questions...</Label>
                <Progress value={progress} className="mt-2" />
                <p className="text-sm text-gray-500 mt-1">
                  Processed {Math.round((progress / 100) * importedQuestions.length)} of {importedQuestions.length} questions
                </p>
              </div>
            )}
          </>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              {importStats.success > 0 ? (
                <Check className="h-6 w-6 text-green-500" />
              ) : (
                <AlertCircle className="h-6 w-6 text-red-500" />
              )}
              <h3 className="text-lg font-medium">Import Results</h3>
            </div>
            
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-gray-50 p-4 rounded-md">
                <p className="text-sm text-gray-500">Total</p>
                <p className="text-2xl font-bold">{importStats.total}</p>
              </div>
              <div className="bg-green-50 p-4 rounded-md">
                <p className="text-sm text-green-600">Successful</p>
                <p className="text-2xl font-bold text-green-700">{importStats.success}</p>
              </div>
              <div className="bg-red-50 p-4 rounded-md">
                <p className="text-sm text-red-600">Failed</p>
                <p className="text-2xl font-bold text-red-700">{importStats.failed}</p>
              </div>
            </div>
            
            {importStats.errors.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Errors</h4>
                <div className="bg-red-50 p-3 rounded-md max-h-40 overflow-y-auto">
                  <ul className="text-sm text-red-700 list-disc pl-5">
                    {importStats.errors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
            
            <Button variant="secondary" onClick={resetImport}>
              Import More Questions
            </Button>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex justify-between">
        {!importSuccess && (
          <>
            <Button variant="secondary" onClick={resetImport} disabled={isLoading || !file}>
              Reset
            </Button>
            <Button 
              onClick={handleImport} 
              disabled={isLoading || importedQuestions.length === 0}
            >
              {isLoading ? "Importing..." : "Import Questions"}
            </Button>
          </>
        )}
      </CardFooter>
    </Card>
  );
}