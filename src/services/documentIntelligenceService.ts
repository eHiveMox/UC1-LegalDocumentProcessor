import { DocumentAnalysisClient, AzureKeyCredential } from '@azure/ai-form-recognizer';
import { documentIntelligenceConfig } from '@/config/sharepoint';
import { TextAnalyzer, type AnalyzedDocumentData } from '@/utils/textAnalysis';

export interface ProcessingStep {
  name: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  startTime?: string;
  endTime?: string;
  error?: string;
}

export interface DocumentResult {
  id: string;
  fileName: string;
  status: 'processing' | 'completed' | 'failed';
  steps: ProcessingStep[];
  extractedText?: string;
  extractedData?: {
    keyValuePairs?: Array<{
      key: string;
      value: string;
      confidence: number;
    }>;
    tables?: Array<{
      rowCount: number;
      columnCount: number;
      cells: Array<{
        content: string;
        rowIndex: number;
        columnIndex: number;
      }>;
    }>;
    entities?: Array<{
      category: string;
      text: string;
      confidence: number;
    }>;
    analyzedData?: AnalyzedDocumentData;
  };
  metadata?: {
    pageCount: number;
    language?: string;
    contentType?: string;
  };
  processingTime?: number;
  createdAt: string;
}

class DocumentIntelligenceService {
  private client: DocumentAnalysisClient | null = null;
  private isInitialized = false;

  // Configuration from config file
  private readonly config = documentIntelligenceConfig;

  async initialize(): Promise<boolean> {
    if (this.isInitialized) return true;

    if (!this.config.endpoint || !this.config.apiKey) {
      console.error('Azure Document Intelligence credentials not configured');
      return false;
    }

    try {
      this.client = new DocumentAnalysisClient(
        this.config.endpoint,
        new AzureKeyCredential(this.config.apiKey)
      );
      this.isInitialized = true;
      return true;
    } catch (error) {
      console.error('Failed to initialize Document Intelligence client:', error);
      return false;
    }
  }

  async processDocument(
    fileContent: Blob,
    fileName: string,
    progressCallback?: (result: DocumentResult) => void
  ): Promise<DocumentResult> {
    if (!this.client) {
      throw new Error('Document Intelligence client not initialized');
    }

    const documentId = `doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const startTime = new Date().toISOString();

    // Initialize result object
    const result: DocumentResult = {
      id: documentId,
      fileName,
      status: 'processing',
      steps: [
        { name: 'Document Upload', status: 'completed', startTime, endTime: startTime },
        { name: 'OCR Processing', status: 'in_progress' },
        { name: 'Text Extraction', status: 'pending' },
        { name: 'Data Analysis', status: 'pending' },
        { name: 'Completion', status: 'pending' }
      ],
      createdAt: startTime
    };

    // Notify progress
    progressCallback?.(result);

    try {
      // Step 1: OCR Processing
      result.steps[1].startTime = new Date().toISOString();
      progressCallback?.(result);

      const poller = await this.client.beginAnalyzeDocument(
        'prebuilt-read', // Use prebuilt read model for general document processing
        fileContent
      );

      // Wait for completion
      const analyzeResult = await poller.pollUntilDone();

      result.steps[1].status = 'completed';
      result.steps[1].endTime = new Date().toISOString();
      result.steps[2].status = 'in_progress';
      result.steps[2].startTime = new Date().toISOString();
      progressCallback?.(result);

      // Step 2: Text Extraction
      let extractedText = '';
      if (analyzeResult.content) {
        extractedText = analyzeResult.content;
      }

      result.steps[2].status = 'completed';
      result.steps[2].endTime = new Date().toISOString();
      result.steps[3].status = 'in_progress';
      result.steps[3].startTime = new Date().toISOString();
      progressCallback?.(result);

      // Step 3: Data Analysis
      const extractedData: DocumentResult['extractedData'] = {
        keyValuePairs: [],
        tables: [],
        entities: [],
        analyzedData: undefined
      };

      // Extract key-value pairs
      if (analyzeResult.keyValuePairs) {
        extractedData.keyValuePairs = analyzeResult.keyValuePairs
          .filter(kvp => kvp.key && kvp.value)
          .map(kvp => ({
            key: kvp.key!.content || '',
            value: kvp.value!.content || '',
            confidence: kvp.confidence || 0
          }));
      }

      // Extract tables
      if (analyzeResult.tables) {
        extractedData.tables = analyzeResult.tables.map(table => ({
          rowCount: table.rowCount,
          columnCount: table.columnCount,
          cells: table.cells.map(cell => ({
            content: cell.content,
            rowIndex: cell.rowIndex,
            columnIndex: cell.columnIndex
          }))
        }));
      }

      // Analyze extracted text for structured information
      if (extractedText) {
        extractedData.analyzedData = TextAnalyzer.analyzeText(extractedText);
      }

      // Extract pages metadata
      const metadata = {
        pageCount: analyzeResult.pages?.length || 0,
        language: analyzeResult.languages?.[0]?.locale,
        contentType: 'application/pdf' // Default, could be detected from file
      };

      result.steps[3].status = 'completed';
      result.steps[3].endTime = new Date().toISOString();
      result.steps[4].status = 'completed';
      result.steps[4].startTime = new Date().toISOString();
      result.steps[4].endTime = new Date().toISOString();

      // Final result
      result.status = 'completed';
      result.extractedText = extractedText;
      result.extractedData = extractedData;
      result.metadata = metadata;
      result.processingTime = Date.now() - new Date(startTime).getTime();

      progressCallback?.(result);
      return result;

    } catch (error) {
      console.error('Document processing failed:', error);
      
      // Find the current step and mark it as failed
      const currentStepIndex = result.steps.findIndex(step => step.status === 'in_progress');
      if (currentStepIndex !== -1) {
        result.steps[currentStepIndex].status = 'failed';
        result.steps[currentStepIndex].endTime = new Date().toISOString();
        result.steps[currentStepIndex].error = error instanceof Error ? error.message : 'Unknown error';
      }

      result.status = 'failed';
      progressCallback?.(result);
      throw error;
    }
  }

  async processBatch(
    files: Array<{ content: Blob; fileName: string; id: string }>,
    progressCallback?: (results: Map<string, DocumentResult>) => void
  ): Promise<Map<string, DocumentResult>> {
    const results = new Map<string, DocumentResult>();

    // Process files one by one (can be made parallel later)
    for (const file of files) {
      try {
        const result = await this.processDocument(
          file.content,
          file.fileName,
          (progress) => {
            results.set(file.id, progress);
            progressCallback?.(results);
          }
        );
        results.set(file.id, result);
      } catch (error) {
        // Error already handled in processDocument
        progressCallback?.(results);
      }
    }

    return results;
  }

  isConfigured(): boolean {
    return !!(this.config.endpoint && this.config.apiKey);
  }

  getRequiredConfiguration() {
    return {
      endpoint: 'Your Azure Document Intelligence endpoint (e.g., https://your-resource.cognitiveservices.azure.com/)',
      apiKey: 'Your Azure Document Intelligence API key',
      envVars: {
        VITE_AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT: 'Azure Document Intelligence endpoint',
        VITE_AZURE_DOCUMENT_INTELLIGENCE_KEY: 'Azure Document Intelligence API key'
      }
    };
  }
}

export const documentIntelligenceService = new DocumentIntelligenceService();
