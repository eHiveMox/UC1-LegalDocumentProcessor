import { useState, useEffect } from "react";
import { CheckCircle, Clock, XCircle, RotateCcw, ExternalLink, FileText, Eye, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { DocumentResult } from "@/services/documentIntelligenceService";

export default function Ingestion() {
  const [processedDocuments, setProcessedDocuments] = useState<DocumentResult[]>([]);
  const [selectedDocument, setSelectedDocument] = useState<DocumentResult | null>(null);

  // Load processed documents from localStorage (in a real app, this would come from an API)
  useEffect(() => {
    const stored = localStorage.getItem('processedDocuments');
    if (stored) {
      try {
        setProcessedDocuments(JSON.parse(stored));
      } catch (error) {
        console.error('Failed to load processed documents:', error);
      }
    }
  }, []);

  // Listen for new processed documents
  useEffect(() => {
    const handleStorageChange = () => {
      const stored = localStorage.getItem('processedDocuments');
      if (stored) {
        try {
          setProcessedDocuments(JSON.parse(stored));
        } catch (error) {
          console.error('Failed to load processed documents:', error);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const getStepIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="h-4 w-4 text-success" />;
      case 'failed': return <XCircle className="h-4 w-4 text-destructive" />;
      case 'in_progress': return <Clock className="h-4 w-4 text-warning animate-pulse" />;
      default: return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-success text-success-foreground">Completed</Badge>;
      case 'processing':
        return <Badge className="bg-warning text-warning-foreground">Processing</Badge>;
      case 'failed':
        return <Badge className="bg-destructive text-destructive-foreground">Failed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatDuration = (ms: number): string => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    }
    return `${seconds}s`;
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-foreground mb-2">Document Processing Pipeline</h1>
        <p className="text-muted-foreground">Monitor Azure AI Document Intelligence processing results</p>
      </div>

      {processedDocuments.length === 0 ? (
        <Card className="card-shadow">
          <CardContent className="text-center py-12">
            <FileText className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No Documents Processed Yet</h3>
            <p className="text-muted-foreground mb-4">
              Documents processed through Azure AI Document Intelligence will appear here
            </p>
            <Button onClick={() => window.location.href = '/upload'}>
              <FileText className="h-4 w-4 mr-2" />
              Process Documents
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[calc(100vh-12rem)] min-h-0">
          {/* Documents List */}
          <Card className="card-shadow flex flex-col min-h-0">
            <CardHeader className="flex-shrink-0 pb-4">
              <CardTitle>Processed Documents ({processedDocuments.length})</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 min-h-0 p-4 pt-0">
              <div className="h-full overflow-y-auto space-y-3 pr-2">
                {processedDocuments
                  .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                  .map((doc) => (
                  <div 
                    key={doc.id} 
                    className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                      selectedDocument?.id === doc.id ? 'bg-accent' : 'hover:bg-muted/50'
                    }`}
                    onClick={() => setSelectedDocument(doc)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-medium truncate">{doc.fileName}</h3>
                      {getStatusBadge(doc.status)}
                    </div>
                    
                    <div className="flex items-center justify-between text-sm text-muted-foreground mb-3">
                      <span>Processed {formatDate(doc.createdAt)}</span>
                      {doc.processingTime && (
                        <span>{formatDuration(doc.processingTime)}</span>
                      )}
                    </div>

                    <div className="grid grid-cols-5 gap-1">
                      {doc.steps.map((step, stepIndex) => (
                        <div key={stepIndex} className="flex flex-col items-center text-center">
                          {getStepIcon(step.status)}
                          <span className="text-xs mt-1 truncate w-full" title={step.name}>
                            {step.name}
                          </span>
                        </div>
                      ))}
                    </div>

                    {doc.status === 'failed' && (
                      <div className="mt-2 text-sm text-destructive">
                        {doc.steps.find(s => s.status === 'failed')?.error || 'Processing failed'}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Document Details */}
          <Card className="card-shadow flex flex-col min-h-0">
            <CardHeader className="flex-shrink-0 pb-4">
              <CardTitle>
                {selectedDocument ? 'Document Details' : 'Select a Document'}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 min-h-0 p-4 pt-0">
              {selectedDocument ? (
                <Tabs defaultValue="overview" className="flex flex-col h-full">
                  <TabsList className="grid w-full grid-cols-4 flex-shrink-0">
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="text">Text</TabsTrigger>
                    <TabsTrigger value="data">Data</TabsTrigger>
                    <TabsTrigger value="metadata">Metadata</TabsTrigger>
                  </TabsList>

                  <TabsContent value="overview" className="flex-1 overflow-y-auto space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-sm font-medium">Status:</span>
                        <div className="mt-1">{getStatusBadge(selectedDocument.status)}</div>
                      </div>
                      <div>
                        <span className="text-sm font-medium">Processing Time:</span>
                        <div className="mt-1 text-sm">
                          {selectedDocument.processingTime ? formatDuration(selectedDocument.processingTime) : 'N/A'}
                        </div>
                      </div>
                    </div>

                    <div>
                      <span className="text-sm font-medium">Processing Steps:</span>
                      <div className="mt-2 space-y-2">
                        {selectedDocument.steps.map((step, index) => (
                          <div key={index} className="flex items-center justify-between p-2 bg-muted/50 rounded">
                            <div className="flex items-center gap-2">
                              {getStepIcon(step.status)}
                              <span className="text-sm">{step.name}</span>
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {step.endTime && step.startTime ? 
                                formatDuration(new Date(step.endTime).getTime() - new Date(step.startTime).getTime()) : 
                                step.status === 'in_progress' ? 'Processing...' : '-'
                              }
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="text" className="flex-1 min-h-0 overflow-hidden">
                    <div className="h-full flex flex-col space-y-2">
                      <span className="text-sm font-medium flex-shrink-0">Extracted Text:</span>
                      <Textarea 
                        value={selectedDocument.extractedText || 'No text extracted'} 
                        readOnly 
                        className="flex-1 resize-none"
                      />
                    </div>
                  </TabsContent>

                  <TabsContent value="data" className="flex-1 min-h-0 overflow-y-auto">
                    <div className="space-y-6 pr-2">
                    {/* Analyzed Structured Data */}
                    {selectedDocument.extractedData?.analyzedData && (
                      <div className="space-y-6">
                        {/* Company Information */}
                        {selectedDocument.extractedData.analyzedData.companyNames.length > 0 && (
                          <div>
                            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                              <Badge variant="outline" className="bg-blue-50">Company Information</Badge>
                            </h4>
                            <div className="grid gap-2">
                              {selectedDocument.extractedData.analyzedData.companyNames.map((item, index) => (
                                <div key={index} className="flex justify-between items-center p-2 bg-muted/50 rounded">
                                  <span className="font-medium">{item.value}</span>
                                  <Badge variant="secondary">{Math.round(item.confidence * 100)}%</Badge>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* EIN Numbers */}
                        {selectedDocument.extractedData.analyzedData.einNumbers.length > 0 && (
                          <div>
                            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                              <Badge variant="outline" className="bg-green-50">EIN Numbers</Badge>
                            </h4>
                            <div className="grid gap-2">
                              {selectedDocument.extractedData.analyzedData.einNumbers.map((item, index) => (
                                <div key={index} className="flex justify-between items-center p-2 bg-muted/50 rounded">
                                  <span className="font-mono">{item.value}</span>
                                  <Badge variant="secondary">{Math.round(item.confidence * 100)}%</Badge>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Addresses */}
                        {selectedDocument.extractedData.analyzedData.addresses.length > 0 && (
                          <div>
                            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                              <Badge variant="outline" className="bg-purple-50">Addresses</Badge>
                            </h4>
                            <div className="grid gap-2">
                              {selectedDocument.extractedData.analyzedData.addresses.map((item, index) => (
                                <div key={index} className="p-3 bg-muted/50 rounded">
                                  <div className="flex justify-between items-start">
                                    <span className="flex-1">{item.value}</span>
                                    <Badge variant="secondary" className="ml-2">{Math.round(item.confidence * 100)}%</Badge>
                                  </div>
                                  {item.context && (
                                    <div className="text-xs text-muted-foreground mt-1">{item.context}</div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Contact Information */}
                        {(selectedDocument.extractedData.analyzedData.phoneNumbers.length > 0 || 
                          selectedDocument.extractedData.analyzedData.emails.length > 0) && (
                          <div>
                            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                              <Badge variant="outline" className="bg-orange-50">Contact Information</Badge>
                            </h4>
                            <div className="grid gap-3">
                              {selectedDocument.extractedData.analyzedData.phoneNumbers.length > 0 && (
                                <div>
                                  <span className="text-xs font-medium text-muted-foreground">Phone Numbers:</span>
                                  <div className="grid gap-1 mt-1">
                                    {selectedDocument.extractedData.analyzedData.phoneNumbers.map((item, index) => (
                                      <div key={index} className="flex justify-between items-center p-2 bg-muted/30 rounded">
                                        <span className="font-mono">{item.value}</span>
                                        <Badge variant="outline" size="sm">{Math.round(item.confidence * 100)}%</Badge>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                              {selectedDocument.extractedData.analyzedData.emails.length > 0 && (
                                <div>
                                  <span className="text-xs font-medium text-muted-foreground">Email Addresses:</span>
                                  <div className="grid gap-1 mt-1">
                                    {selectedDocument.extractedData.analyzedData.emails.map((item, index) => (
                                      <div key={index} className="flex justify-between items-center p-2 bg-muted/30 rounded">
                                        <span className="font-mono">{item.value}</span>
                                        <Badge variant="outline" size="sm">{Math.round(item.confidence * 100)}%</Badge>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Important Dates */}
                        {selectedDocument.extractedData.analyzedData.dates.length > 0 && (
                          <div>
                            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                              <Badge variant="outline" className="bg-yellow-50">Important Dates</Badge>
                            </h4>
                            <div className="grid gap-2">
                              {selectedDocument.extractedData.analyzedData.dates.map((item, index) => (
                                <div key={index} className="p-2 bg-muted/50 rounded">
                                  <div className="flex justify-between items-center">
                                    <span className="font-medium">{item.value}</span>
                                    <Badge variant="secondary">{Math.round(item.confidence * 100)}%</Badge>
                                  </div>
                                  {item.context && (
                                    <div className="text-xs text-muted-foreground mt-1">Context: {item.context}</div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* People */}
                        {selectedDocument.extractedData.analyzedData.people.length > 0 && (
                          <div>
                            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                              <Badge variant="outline" className="bg-indigo-50">People</Badge>
                            </h4>
                            <div className="grid gap-2">
                              {selectedDocument.extractedData.analyzedData.people.map((item, index) => (
                                <div key={index} className="p-2 bg-muted/50 rounded">
                                  <div className="flex justify-between items-center">
                                    <span className="font-medium">{item.value}</span>
                                    <Badge variant="secondary">{Math.round(item.confidence * 100)}%</Badge>
                                  </div>
                                  {item.context && (
                                    <div className="text-xs text-muted-foreground mt-1">Context: {item.context}</div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Original Azure AI Data */}
                    {selectedDocument.extractedData?.keyValuePairs && selectedDocument.extractedData.keyValuePairs.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                          <Badge variant="outline">Azure AI Key-Value Pairs</Badge>
                        </h4>
                        <Table className="mt-2">
                          <TableHeader>
                            <TableRow>
                              <TableHead>Key</TableHead>
                              <TableHead>Value</TableHead>
                              <TableHead>Confidence</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedDocument.extractedData.keyValuePairs.map((kvp, index) => (
                              <TableRow key={index}>
                                <TableCell className="font-medium">{kvp.key}</TableCell>
                                <TableCell>{kvp.value}</TableCell>
                                <TableCell>{Math.round(kvp.confidence * 100)}%</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}

                    {selectedDocument.extractedData?.tables && selectedDocument.extractedData.tables.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                          <Badge variant="outline">Tables Detected</Badge>
                        </h4>
                        <div className="mt-2 text-sm text-muted-foreground">
                          {selectedDocument.extractedData.tables.length} table(s) detected in the document
                        </div>
                      </div>
                    )}

                    {(!selectedDocument.extractedData?.analyzedData && 
                      !selectedDocument.extractedData?.keyValuePairs?.length && 
                      !selectedDocument.extractedData?.tables?.length) && (
                      <div className="text-center py-8 text-muted-foreground">
                        No structured data extracted from this document
                      </div>
                    )}
                    </div>
                  </TabsContent>

                  <TabsContent value="metadata" className="flex-1 min-h-0 overflow-y-auto">
                    <div className="space-y-4 pr-2">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-sm font-medium">Page Count:</span>
                        <div className="mt-1 text-sm">{selectedDocument.metadata?.pageCount || 0}</div>
                      </div>
                      <div>
                        <span className="text-sm font-medium">Language:</span>
                        <div className="mt-1 text-sm">{selectedDocument.metadata?.language || 'Not detected'}</div>
                      </div>
                      <div>
                        <span className="text-sm font-medium">Content Type:</span>
                        <div className="mt-1 text-sm">{selectedDocument.metadata?.contentType || 'Unknown'}</div>
                      </div>
                      <div>
                        <span className="text-sm font-medium">Document ID:</span>
                        <div className="mt-1 text-sm font-mono text-xs">{selectedDocument.id}</div>
                      </div>
                    </div>
                    </div>
                  </TabsContent>
                </Tabs>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Eye className="h-12 w-12 mx-auto mb-2" />
                  <p>Select a document from the list to view details</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}