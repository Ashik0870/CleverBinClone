import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DIFFICULTY_LEVELS, QUESTION_TYPES, QUESTION_TYPE_LABELS, DIFFICULTY_LABELS } from '@/lib/constants';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

export default function ApiTest() {
  const [response, setResponse] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [questions, setQuestions] = useState<any[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [filterInstitute, setFilterInstitute] = useState<string>("3");
  const [filterSubject, setFilterSubject] = useState<string>("3");
  const [formData, setFormData] = useState({
    instituteId: 3, // Demo Institute
    subjectId: 3, // Mathematics
    type: 'MCQ_SINGLE',
    difficulty: 'MEDIUM',
    marks: 1,
    content: 'What is the capital of France?',
    options: {
      choices: [
        { id: '1', text: 'London', isCorrect: false },
        { id: '2', text: 'Berlin', isCorrect: false },
        { id: '3', text: 'Paris', isCorrect: true },
        { id: '4', text: 'Madrid', isCorrect: false }
      ]
    }
  });

  const handleInputChange = (name: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleChoiceChange = (index: number, field: string, value: any) => {
    const updatedChoices = [...formData.options.choices];
    updatedChoices[index] = { ...updatedChoices[index], [field]: value };
    
    setFormData(prev => ({
      ...prev,
      options: {
        ...prev.options,
        choices: updatedChoices
      }
    }));
  };

  const addChoice = () => {
    const newId = (formData.options.choices.length + 1).toString();
    setFormData(prev => ({
      ...prev,
      options: {
        ...prev.options,
        choices: [...prev.options.choices, { id: newId, text: '', isCorrect: false }]
      }
    }));
  };

  const removeChoice = (index: number) => {
    const updatedChoices = formData.options.choices.filter((_, i) => i !== index);
    setFormData(prev => ({
      ...prev,
      options: {
        ...prev.options,
        choices: updatedChoices
      }
    }));
  };

  const fetchQuestions = async () => {
    setLoadingQuestions(true);
    try {
      const queryParams = new URLSearchParams();
      if (filterInstitute) queryParams.append('instituteId', filterInstitute);
      if (filterSubject) queryParams.append('subjectId', filterSubject);
      
      const response = await fetch(`/direct-sql-api/direct-questions?${queryParams.toString()}`);
      const data = await response.json();
      
      if (data.success) {
        setQuestions(data.questions);
      } else {
        console.error("Failed to fetch questions:", data.message);
        setQuestions([]);
      }
    } catch (error) {
      console.error("Error fetching questions:", error);
      setQuestions([]);
    } finally {
      setLoadingQuestions(false);
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, [filterInstitute, filterSubject]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setResponse(null);

    try {
      console.log('Submitting data:', formData);
      const response = await fetch('/direct-sql-api/direct-questions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();
      setResponse(data);
      console.log('Response:', data);
      
      // If successful, refresh the questions list
      if (data.success) {
        fetchQuestions();
      }
    } catch (error) {
      console.error('Error:', error);
      setResponse({ error: String(error) });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-2">API Testing Tool</h1>
      <div className="bg-blue-50 border border-blue-200 text-blue-800 rounded-md p-4 mb-6">
        <p className="text-sm mb-2"><strong>Note:</strong> This page is for testing purposes only.</p>
        <p className="text-sm">Questions created here <strong>won't appear</strong> in the main Question Bank interface since they bypass the normal authentication flow. Use this page to verify your question formats work correctly.</p>
      </div>
      
      <Tabs defaultValue="create">
        <TabsList className="mb-4">
          <TabsTrigger value="create">Create Questions</TabsTrigger>
          <TabsTrigger value="view">View Questions</TabsTrigger>
        </TabsList>
        
        <TabsContent value="create">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Question Creation</CardTitle>
                <CardDescription>Test creating questions directly via API</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="instituteId">Institute ID</Label>
                      <Input 
                        id="instituteId" 
                        type="number" 
                        value={formData.instituteId}
                        onChange={e => handleInputChange('instituteId', parseInt(e.target.value))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="subjectId">Subject ID</Label>
                      <Input 
                        id="subjectId" 
                        type="number" 
                        value={formData.subjectId}
                        onChange={e => handleInputChange('subjectId', parseInt(e.target.value))}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="type">Question Type</Label>
                      <Select 
                        value={formData.type} 
                        onValueChange={value => handleInputChange('type', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(QUESTION_TYPES).map(([key]) => (
                            <SelectItem key={key} value={key}>{QUESTION_TYPE_LABELS[key as keyof typeof QUESTION_TYPE_LABELS]}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="difficulty">Difficulty</Label>
                      <Select 
                        value={formData.difficulty} 
                        onValueChange={value => handleInputChange('difficulty', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select difficulty" />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(DIFFICULTY_LEVELS).map(([key]) => (
                            <SelectItem key={key} value={key}>{DIFFICULTY_LABELS[key as keyof typeof DIFFICULTY_LABELS]}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="marks">Marks</Label>
                    <Input 
                      id="marks" 
                      type="number" 
                      value={formData.marks}
                      onChange={e => handleInputChange('marks', parseInt(e.target.value))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="content">Question Content</Label>
                    <Textarea 
                      id="content" 
                      value={formData.content}
                      onChange={e => handleInputChange('content', e.target.value)}
                      rows={3}
                    />
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <Label>Choices</Label>
                      <Button type="button" variant="outline" size="sm" onClick={addChoice}>Add Choice</Button>
                    </div>
                    
                    {formData.options.choices.map((choice, index) => (
                      <div key={index} className="grid grid-cols-[1fr_auto_auto] gap-2 items-center">
                        <Input 
                          value={choice.text}
                          onChange={e => handleChoiceChange(index, 'text', e.target.value)}
                          placeholder="Choice text"
                        />
                        <div className="flex items-center space-x-2">
                          <input 
                            type="checkbox" 
                            id={`correct-${index}`} 
                            checked={choice.isCorrect}
                            onChange={e => handleChoiceChange(index, 'isCorrect', e.target.checked)}
                            className="h-4 w-4"
                          />
                          <Label htmlFor={`correct-${index}`} className="text-sm">Correct</Label>
                        </div>
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => removeChoice(index)}
                          className="text-red-500 h-8 w-8 p-0"
                        >
                          ✕
                        </Button>
                      </div>
                    ))}
                  </div>
                </form>
              </CardContent>
              <CardFooter>
                <Button 
                  onClick={handleSubmit} 
                  disabled={isLoading}
                  className="w-full"
                >
                  {isLoading ? 'Submitting...' : 'Create Question'}
                </Button>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>API Response</CardTitle>
                <CardDescription>Response from the server</CardDescription>
              </CardHeader>
              <CardContent>
                <pre className="bg-gray-100 p-4 rounded-md overflow-auto max-h-[500px] text-sm">
                  {response ? JSON.stringify(response, null, 2) : 'No response yet'}
                </pre>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="view">
          <Card>
            <CardHeader>
              <CardTitle>Questions List</CardTitle>
              <CardDescription>View all created questions by filters</CardDescription>
              
              <div className="flex gap-4 mt-4">
                <div className="w-1/2">
                  <Label htmlFor="filterInstitute">Institute ID</Label>
                  <Input 
                    id="filterInstitute"
                    value={filterInstitute}
                    onChange={e => setFilterInstitute(e.target.value)}
                    placeholder="Filter by Institute ID"
                  />
                </div>
                <div className="w-1/2">
                  <Label htmlFor="filterSubject">Subject ID</Label>
                  <Input 
                    id="filterSubject"
                    value={filterSubject}
                    onChange={e => setFilterSubject(e.target.value)}
                    placeholder="Filter by Subject ID"
                  />
                </div>
              </div>
              
              <Button 
                className="mt-4"
                onClick={fetchQuestions}
                disabled={loadingQuestions}
              >
                {loadingQuestions ? 'Loading...' : 'Refresh Questions'}
              </Button>
            </CardHeader>
            
            <CardContent>
              {loadingQuestions ? (
                <div className="text-center py-8">Loading questions...</div>
              ) : questions.length === 0 ? (
                <div className="text-center py-8">No questions found for the selected filters.</div>
              ) : (
                <div className="space-y-6">
                  {questions.map(question => (
                    <div key={question.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <Badge className="mb-2">{QUESTION_TYPE_LABELS[question.type as keyof typeof QUESTION_TYPE_LABELS] || question.type}</Badge>
                          <Badge variant="outline" className="ml-2">{DIFFICULTY_LABELS[question.difficulty as keyof typeof DIFFICULTY_LABELS] || question.difficulty}</Badge>
                          <Badge variant="secondary" className="ml-2">{question.marks} Marks</Badge>
                        </div>
                        <div className="text-sm text-gray-500">
                          ID: {question.id}
                        </div>
                      </div>
                      
                      <div className="font-medium mb-4">{question.content}</div>
                      
                      {question.options && question.options.choices && (
                        <div className="space-y-2">
                          {question.options.choices.map((choice: any, index: number) => (
                            <div key={index} className="flex items-center gap-2">
                              <div className={`w-5 h-5 flex items-center justify-center rounded-full border ${choice.isCorrect ? 'bg-green-100 border-green-500 text-green-700' : 'border-gray-300'}`}>
                                {choice.isCorrect && '✓'}
                              </div>
                              <div>{choice.text}</div>
                            </div>
                          ))}
                        </div>
                      )}
                      
                      <div className="mt-4 text-xs text-gray-500">
                        Subject ID: {question.subjectId} • 
                        {question.chapterId ? ` Chapter ID: ${question.chapterId} • ` : ' '}
                        {question.topicId ? ` Topic ID: ${question.topicId} • ` : ' '}
                        Created: {new Date(question.createdAt).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}