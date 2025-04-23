import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

export default function CreateTemplateTest() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('Test Template');
  const [description, setDescription] = useState('A test template');
  
  const handleCreate = async () => {
    try {
      setLoading(true);
      
      // Create a simple template with the minimal required fields
      const templateData = {
        instituteId: 1, // Default to first institute
        name: name,
        description: description,
        duration: 60,
        totalMarks: 100, 
        createdBy: 1, // System user
        settings: {
          headerText: "Test Header",
          footerText: "Test Footer",
          watermarkText: "Test Watermark",
          difficultyDistribution: {
            easy: 30,
            medium: 50,
            hard: 20
          },
          typeDistribution: {
            "MULTIPLE_CHOICE": 50,
            "SHORT_ANSWER": 30,
            "LONG_ANSWER": 20
          },
          instructions: "Answer all questions",
          sections: []
        }
      };
      
      console.log("Creating template with data:", JSON.stringify(templateData));
      
      const response = await fetch('/direct-sql-api/direct-templates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(templateData),
      });
      
      const result = await response.json();
      console.log("API response:", result);
      
      if (!response.ok) {
        throw new Error(result.message || 'Failed to create template');
      }
      
      toast({
        title: "Success!",
        description: "Template created successfully",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to create template",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="container mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Template Creator Test</h1>
      <Card className="w-full max-w-md mx-auto">
        <CardHeader>
          <CardTitle>Create Simple Template</CardTitle>
          <CardDescription>
            This will create a template with minimal required fields
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Template Name</Label>
            <Input 
              id="name" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              placeholder="Enter template name"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea 
              id="description" 
              value={description} 
              onChange={(e) => setDescription(e.target.value)} 
              placeholder="Enter description"
            />
          </div>
        </CardContent>
        <CardFooter>
          <Button 
            className="w-full" 
            onClick={handleCreate}
            disabled={loading}
          >
            {loading ? 'Creating...' : 'Create Template'}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}