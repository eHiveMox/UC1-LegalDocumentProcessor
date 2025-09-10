import { useState } from "react";
import { FileText, Cloud, X, Trash2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import SharePointBrowser from "@/components/SharePointBrowser";
import type { SharePointFile } from "@/services/sharePointService";
import { documentIntelligenceService, type DocumentResult } from "@/services/documentIntelligenceService";
import { sharePointService } from "@/services/sharePointService";

export default function Upload() {
  const [sharePointFiles, setSharePointFiles] = useState<SharePointFile[]>([]);
  const [processingFiles, setProcessingFiles] = useState<Set<string>>(new Set());
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingResults, setProcessingResults] = useState<Map<string, DocumentResult>>(new Map());

  const handleSharePointFilesSelected = (newFiles: SharePointFile[]) => {
    // Accumulate files instead of replacing them
    setSharePointFiles(prevFiles => {
      const existingIds = new Set(prevFiles.map(f => f.id));
      const uniqueNewFiles = newFiles.filter(f => !existingIds.has(f.id));
      return [...prevFiles, ...uniqueNewFiles];
    });
  };

  const removeFileFromQueue = (fileId: string) => {
    setSharePointFiles(prevFiles => prevFiles.filter(f => f.id !== fileId));
    setProcessingFiles(prevProcessing => {
      const newProcessing = new Set(prevProcessing);
      newProcessing.delete(fileId);
      return newProcessing;
    });
  };

  const clearQueue = () => {
    setSharePointFiles([]);
    setProcessingFiles(new Set());
  };

  const toggleProcessingFile = (fileId: string) => {
    const newProcessing = new Set(processingFiles);
    if (newProcessing.has(fileId)) {
      newProcessing.delete(fileId);
    } else {
      newProcessing.add(fileId);
    }
    setProcessingFiles(newProcessing);
  };

  const handleProcessDocuments = async () => {
    if (!documentIntelligenceService.isConfigured()) {
      alert('Azure Document Intelligence is not configured. Please set up the required credentials.');
      return;
    }

    const filesToProcess = sharePointFiles.filter(file => processingFiles.has(file.id));
    setIsProcessing(true);

    try {
      // Initialize document intelligence service
      const initialized = await documentIntelligenceService.initialize();
      if (!initialized) {
        throw new Error('Failed to initialize Document Intelligence service');
      }

      // Download files from SharePoint and process them
      const filesWithContent: Array<{ content: Blob; fileName: string; id: string }> = [];
      
      for (const file of filesToProcess) {
        try {
          const blob = await sharePointService.downloadFile(file.id);
          filesWithContent.push({
            content: blob,
            fileName: file.name,
            id: file.id
          });
        } catch (error) {
          console.error(`Failed to download file ${file.name}:`, error);
        }
      }

      // Process documents
      const newResults = new Map(processingResults);
      
      for (const fileWithContent of filesWithContent) {
        try {
          const result = await documentIntelligenceService.processDocument(
            fileWithContent.content,
            fileWithContent.fileName
          );
          newResults.set(fileWithContent.id, result);
        } catch (error) {
          console.error(`Failed to process ${fileWithContent.fileName}:`, error);
        }
      }

      setProcessingResults(newResults);

      // Store results in localStorage for the Ingestion page
      const existingResults = JSON.parse(localStorage.getItem('processedDocuments') || '[]');
      const allResults = [...existingResults, ...Array.from(newResults.values())];
      localStorage.setItem('processedDocuments', JSON.stringify(allResults));

      // Trigger storage event for other components listening
      window.dispatchEvent(new Event('storage'));

      alert(`Successfully processed ${newResults.size} documents!`);
    } catch (error) {
      console.error('Error processing documents:', error);
      alert('Error processing documents. Please check the console for details.');
    } finally {
      setIsProcessing(false);
    }
  };

  const formatSharePointFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  return (
    <div className="p-6 space-y-6">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-2 flex items-center justify-center gap-3">
          <Cloud className="h-8 w-8" />
          SharePoint Document Processing
        </h1>
        <p className="text-muted-foreground">
          Connect to SharePoint and process documents using Azure AI Document Intelligence
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* SharePoint Browser */}
        <div className="lg:col-span-1">
          <SharePointBrowser onFilesSelected={handleSharePointFilesSelected} />
        </div>

        {/* Processing Queue */}
        <div className="space-y-6">
          {sharePointFiles.length > 0 && (
            <Card className="card-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Cloud className="h-5 w-5" />
                  Document Processing Queue
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  {sharePointFiles.map((file) => (
                    <div key={file.id} className="flex items-center space-x-3 p-3 border rounded-lg">
                      <Checkbox
                        id={`process-${file.id}`}
                        checked={processingFiles.has(file.id)}
                        onCheckedChange={() => toggleProcessingFile(file.id)}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-blue-500" />
                          <span className="font-medium truncate">{file.name}</span>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {formatSharePointFileSize(file.size)} • Modified {new Date(file.lastModified).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">
                          Ready
                        </Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeFileFromQueue(file.id)}
                          className="h-8 w-8 p-0"
                          title="Remove from queue"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t pt-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm text-muted-foreground">
                      {processingFiles.size} of {sharePointFiles.length} selected for processing
                    </span>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setProcessingFiles(new Set(sharePointFiles.map(f => f.id)))}
                      >
                        Select All
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={clearQueue}
                        className="text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-3 w-3 mr-1" />
                        Clear Queue
                      </Button>
                    </div>
                  </div>
                  
                  <Button 
                    onClick={handleProcessDocuments}
                    disabled={processingFiles.size === 0 || isProcessing}
                    className="w-full"
                  >
                    {isProcessing ? (
                      <>
                        <Clock className="h-4 w-4 mr-2 animate-spin" />
                        Processing {processingFiles.size} Document{processingFiles.size !== 1 ? 's' : ''}...
                      </>
                    ) : (
                      <>
                        <FileText className="h-4 w-4 mr-2" />
                        Process {processingFiles.size} Document{processingFiles.size !== 1 ? 's' : ''} with AI
                      </>
                    )}
                  </Button>
                  
                  <div className="text-sm text-muted-foreground mt-2">
                    {isProcessing ? (
                      <div className="space-y-2">
                        <span>Processing documents with Azure AI Document Intelligence...</span>
                        <Progress value={(processingResults.size / processingFiles.size) * 100} className="h-2" />
                        <span className="text-xs">
                          {processingResults.size} of {processingFiles.size} completed
                        </span>
                      </div>
                    ) : (
                      'Documents will be processed using Azure AI Document Intelligence for text extraction and analysis.'
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {sharePointFiles.length === 0 && (
            <Card className="card-shadow">
              <CardContent className="text-center py-8">
                <Cloud className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">
                  Select documents from SharePoint to process with Azure AI Document Intelligence
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}