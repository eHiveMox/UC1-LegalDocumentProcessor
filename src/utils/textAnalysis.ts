export interface ExtractedEntityInfo {
  type: 'company' | 'ein' | 'address' | 'phone' | 'email' | 'date' | 'person' | 'other';
  value: string;
  confidence: number;
  context?: string;
}

export interface AnalyzedDocumentData {
  companyNames: ExtractedEntityInfo[];
  einNumbers: ExtractedEntityInfo[];
  addresses: ExtractedEntityInfo[];
  phoneNumbers: ExtractedEntityInfo[];
  emails: ExtractedEntityInfo[];
  dates: ExtractedEntityInfo[];
  people: ExtractedEntityInfo[];
  other: ExtractedEntityInfo[];
}

export class TextAnalyzer {
  // Regex patterns for various entity types
  private static readonly patterns = {
    ein: /\b(?:EIN|Tax ID|Employer ID|Federal ID)[\s:]*(\d{2}-?\d{7})\b/gi,
    phone: /\b(?:\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})\b/g,
    email: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
    zipCode: /\b\d{5}(?:-\d{4})?\b/g,
    date: /\b(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[\s,]*\d{1,2}[\s,]*\d{4}\b|\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b|\b\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}\b/gi,
    website: /\b(?:https?:\/\/)?(?:www\.)?[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\b/g,
    ssn: /\b\d{3}-?\d{2}-?\d{4}\b/g,
  };

  // Common company suffixes and indicators
  private static readonly companyIndicators = [
    'Inc', 'Inc.', 'LLC', 'Corp', 'Corp.', 'Corporation', 'Company', 'Co.', 'Ltd', 'Ltd.',
    'Limited', 'Partnership', 'LLP', 'LP', 'Holdings', 'Group', 'Enterprises', 'Solutions',
    'Services', 'Systems', 'Technologies', 'Tech', 'Consulting', 'Associates', 'Partners'
  ];

  // Address indicators
  private static readonly addressIndicators = [
    'Street', 'St', 'Avenue', 'Ave', 'Boulevard', 'Blvd', 'Road', 'Rd', 'Lane', 'Ln',
    'Drive', 'Dr', 'Circle', 'Cir', 'Court', 'Ct', 'Place', 'Pl', 'Suite', 'Ste',
    'Floor', 'Building', 'Bldg'
  ];

  static analyzeText(text: string): AnalyzedDocumentData {
    const result: AnalyzedDocumentData = {
      companyNames: [],
      einNumbers: [],
      addresses: [],
      phoneNumbers: [],
      emails: [],
      dates: [],
      people: [],
      other: []
    };

    if (!text) return result;

    // Extract EIN numbers
    result.einNumbers = this.extractEINNumbers(text);

    // Extract phone numbers
    result.phoneNumbers = this.extractPhoneNumbers(text);

    // Extract email addresses
    result.emails = this.extractEmails(text);

    // Extract dates
    result.dates = this.extractDates(text);

    // Extract addresses
    result.addresses = this.extractAddresses(text);

    // Extract company names
    result.companyNames = this.extractCompanyNames(text);

    // Extract people names (basic implementation)
    result.people = this.extractPeopleNames(text);

    return result;
  }

  private static extractEINNumbers(text: string): ExtractedEntityInfo[] {
    const matches: ExtractedEntityInfo[] = [];
    let match;

    while ((match = this.patterns.ein.exec(text)) !== null) {
      const ein = match[1].replace(/-/g, '');
      if (ein.length === 9 && /^\d{9}$/.test(ein)) {
        matches.push({
          type: 'ein',
          value: `${ein.substring(0, 2)}-${ein.substring(2)}`,
          confidence: 0.9,
          context: this.getContext(text, match.index, 50)
        });
      }
    }

    return matches;
  }

  private static extractPhoneNumbers(text: string): ExtractedEntityInfo[] {
    const matches: ExtractedEntityInfo[] = [];
    let match;

    while ((match = this.patterns.phone.exec(text)) !== null) {
      const formatted = `(${match[1]}) ${match[2]}-${match[3]}`;
      matches.push({
        type: 'phone',
        value: formatted,
        confidence: 0.85,
        context: this.getContext(text, match.index, 30)
      });
    }

    return matches;
  }

  private static extractEmails(text: string): ExtractedEntityInfo[] {
    const matches: ExtractedEntityInfo[] = [];
    let match;

    while ((match = this.patterns.email.exec(text)) !== null) {
      matches.push({
        type: 'email',
        value: match[0],
        confidence: 0.95,
        context: this.getContext(text, match.index, 30)
      });
    }

    return matches;
  }

  private static extractDates(text: string): ExtractedEntityInfo[] {
    const matches: ExtractedEntityInfo[] = [];
    let match;

    while ((match = this.patterns.date.exec(text)) !== null) {
      const dateStr = match[0];
      const context = this.getContext(text, match.index, 50).toLowerCase();
      
      let type = 'date';
      let confidence = 0.7;

      // Check for specific date types in context
      if (context.includes('incorporat') || context.includes('formed') || context.includes('establish')) {
        type = 'incorporation';
        confidence = 0.9;
      } else if (context.includes('effective') || context.includes('start')) {
        type = 'effective_date';
        confidence = 0.85;
      } else if (context.includes('expir') || context.includes('end')) {
        type = 'expiry_date';
        confidence = 0.85;
      }

      matches.push({
        type: 'date',
        value: dateStr,
        confidence,
        context: this.getContext(text, match.index, 50)
      });
    }

    return matches;
  }

  private static extractAddresses(text: string): ExtractedEntityInfo[] {
    const matches: ExtractedEntityInfo[] = [];
    const lines = text.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      // Look for lines with address indicators
      const hasAddressIndicator = this.addressIndicators.some(indicator => 
        line.toLowerCase().includes(indicator.toLowerCase())
      );

      // Look for lines with zip codes
      const hasZipCode = this.patterns.zipCode.test(line);

      if (hasAddressIndicator || hasZipCode) {
        // Try to build complete address by including adjacent lines
        let address = line;
        let confidence = hasAddressIndicator && hasZipCode ? 0.9 : 0.7;

        // Include next line if it looks like part of address (city, state, zip)
        if (i < lines.length - 1) {
          const nextLine = lines[i + 1].trim();
          if (nextLine && (this.patterns.zipCode.test(nextLine) || nextLine.split(' ').length <= 4)) {
            address += ', ' + nextLine;
            confidence = Math.min(confidence + 0.1, 0.95);
          }
        }

        if (address.length > 10) { // Minimum address length
          matches.push({
            type: 'address',
            value: address,
            confidence,
            context: `Line ${i + 1}`
          });
        }
      }
    }

    return matches;
  }

  private static extractCompanyNames(text: string): ExtractedEntityInfo[] {
    const matches: ExtractedEntityInfo[] = [];
    const lines = text.split('\n');

    for (const line of lines) {
      const trimmedLine = line.trim();
      
      // Skip very short or very long lines
      if (trimmedLine.length < 3 || trimmedLine.length > 100) continue;

      // Check if line contains company indicators
      const hasCompanyIndicator = this.companyIndicators.some(indicator => 
        trimmedLine.toLowerCase().includes(indicator.toLowerCase())
      );

      if (hasCompanyIndicator) {
        // Clean up the company name
        let companyName = trimmedLine;
        
        // Remove common prefixes
        companyName = companyName.replace(/^(company name:|entity name:|business name:)/i, '').trim();
        
        if (companyName.length > 2) {
          matches.push({
            type: 'company',
            value: companyName,
            confidence: 0.8,
            context: 'Contains company indicator'
          });
        }
      }

      // Also check for all-caps lines that might be company names
      if (trimmedLine === trimmedLine.toUpperCase() && 
          trimmedLine.length > 5 && 
          trimmedLine.length < 60 &&
          /^[A-Z\s,&.-]+$/.test(trimmedLine)) {
        matches.push({
          type: 'company',
          value: trimmedLine,
          confidence: 0.6,
          context: 'All caps format'
        });
      }
    }

    return matches;
  }

  private static extractPeopleNames(text: string): ExtractedEntityInfo[] {
    const matches: ExtractedEntityInfo[] = [];
    
    // Simple name patterns - looking for title + name combinations
    const namePatterns = [
      /\b(?:Mr\.?|Mrs\.?|Ms\.?|Dr\.?|President|CEO|CFO|Secretary|Director)\s+([A-Z][a-z]+\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/g,
      /\bBy:\s*([A-Z][a-z]+\s+[A-Z][a-z]+)/g,
      /\bSigned:\s*([A-Z][a-z]+\s+[A-Z][a-z]+)/g
    ];

    for (const pattern of namePatterns) {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        matches.push({
          type: 'person',
          value: match[1],
          confidence: 0.7,
          context: this.getContext(text, match.index, 30)
        });
      }
    }

    return matches;
  }

  private static getContext(text: string, index: number, radius: number): string {
    const start = Math.max(0, index - radius);
    const end = Math.min(text.length, index + radius);
    return text.substring(start, end).replace(/\s+/g, ' ').trim();
  }

  // Group and deduplicate extracted entities
  static groupAndDeduplicate(entities: ExtractedEntityInfo[]): ExtractedEntityInfo[] {
    const grouped = new Map<string, ExtractedEntityInfo>();

    for (const entity of entities) {
      const key = `${entity.type}:${entity.value.toLowerCase()}`;
      
      if (!grouped.has(key) || grouped.get(key)!.confidence < entity.confidence) {
        grouped.set(key, entity);
      }
    }

    return Array.from(grouped.values()).sort((a, b) => b.confidence - a.confidence);
  }
}
