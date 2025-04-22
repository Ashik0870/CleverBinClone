import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DIFFICULTY_LEVELS, QUESTION_TYPES } from '@/lib/constants';

export default function ApiTest() {
  const [response, setResponse] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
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
    } catch (error) {
      console.error('Error:', error);
      setResponse({ error: String(error) });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-6">API Testing Tool</h1>
      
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
                      {Object.entries(QUESTION_TYPES).map(([key, label]) => (
                        <SelectItem key={key} value={key}>{label}</SelectItem>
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
                      {Object.entries(DIFFICULTY_LEVELS).map(([key, label]) => (
                        <SelectItem key={key} value={key}>{label}</SelectItem>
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
    </div>
  );
}