import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Textarea } from "@/components/ui/textarea";

export default function ApiTestPage() {
  const [apiUrl, setApiUrl] = useState('/direct-sql-api/test-connection');
  const [method, setMethod] = useState('GET');
  const [requestBody, setRequestBody] = useState('{}');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTest = async () => {
    try {
      setLoading(true);
      setResponse('Sending request...');
      
      const options: RequestInit = {
        method,
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        }
      };
      
      if (method !== 'GET' && requestBody) {
        options.body = requestBody;
      }
      
      const fetchResponse = await fetch(apiUrl, options);
      const result = await fetchResponse.text();
      
      setResponse(`Status: ${fetchResponse.status} ${fetchResponse.statusText}\n\nHeaders:\n${
        Array.from(fetchResponse.headers.entries())
          .map(([key, value]) => `${key}: ${value}`)
          .join('\n')
      }\n\nResponse:\n${result}`);
    } catch (error) {
      setResponse(`Error: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle>API Test Tool</CardTitle>
            <CardDescription>Test direct database API endpoints</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center space-x-2">
              <div className="w-1/4">
                <select 
                  className="w-full p-2 border rounded"
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                >
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PATCH">PATCH</option>
                  <option value="DELETE">DELETE</option>
                </select>
              </div>
              <div className="flex-1">
                <Input
                  placeholder="API endpoint URL"
                  value={apiUrl}
                  onChange={(e) => setApiUrl(e.target.value)}
                />
              </div>
            </div>
            
            {method !== 'GET' && (
              <div>
                <Textarea
                  placeholder="Request body (JSON)"
                  value={requestBody}
                  onChange={(e) => setRequestBody(e.target.value)}
                  rows={5}
                />
              </div>
            )}
            
            <div>
              <Textarea
                placeholder="Response will appear here"
                value={response}
                readOnly
                rows={12}
                className="font-mono text-sm"
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button onClick={handleTest} disabled={loading}>
              {loading ? 'Sending...' : 'Send Request'}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </DashboardLayout>
  );
}