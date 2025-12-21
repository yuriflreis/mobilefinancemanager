import { pick, types } from '@react-native-documents/picker';

export interface ImportedTransaction {
  id: string;
  date: Date;
  description: string;
  amount: number;
  type: 'income' | 'expense';
  selected: boolean;
  rawData?: string;
}

export interface ImportResult {
  success: boolean;
  transactions: ImportedTransaction[];
  error?: string;
  fileName?: string;
  fileType?: 'ofx' | 'csv';
}

const ImportService = {
  async pickFile(): Promise<{ uri: string; name: string; type: string } | null> {
    try {
      const [result] = await pick({
        type: [types.allFiles],
        allowMultiSelection: false,
      });
      
      if (result) {
        return {
          uri: result.uri,
          name: result.name || 'arquivo',
          type: result.type || '',
        };
      }
      return null;
    } catch (error: any) {
      if (error?.code === 'DOCUMENT_PICKER_CANCELED') {
        return null;
      }
      throw error;
    }
  },

  async readFileContent(uri: string): Promise<string> {
    const response = await fetch(uri);
    const text = await response.text();
    return text;
  },

  detectFileType(fileName: string, content: string): 'ofx' | 'csv' | null {
    const ext = fileName.toLowerCase().split('.').pop();
    if (ext === 'ofx' || ext === 'qfx') return 'ofx';
    if (ext === 'csv') return 'csv';
    if (content.includes('<OFX>') || content.includes('OFXHEADER')) return 'ofx';
    if (content.includes(',') && content.includes('\n')) return 'csv';
    return null;
  },

  parseOFX(content: string): ImportedTransaction[] {
    const transactions: ImportedTransaction[] = [];
    const stmtTrnRegex = /<STMTTRN>([\s\S]*?)<\/STMTTRN>/gi;
    let match;

    while ((match = stmtTrnRegex.exec(content)) !== null) {
      const block = match[1];
      const trn = this.parseOFXTransaction(block);
      if (trn) transactions.push(trn);
    }

    if (transactions.length === 0) {
      const altRegex = /<STMTTRN>([\s\S]*?)(?=<STMTTRN>|<\/BANKTRANLIST>|<\/STMTRS>|$)/gi;
      while ((match = altRegex.exec(content)) !== null) {
        const block = match[1];
        const trn = this.parseOFXTransaction(block);
        if (trn) transactions.push(trn);
      }
    }

    return transactions.sort((a, b) => b.date.getTime() - a.date.getTime());
  },

  parseOFXTransaction(block: string): ImportedTransaction | null {
    const getValue = (tag: string): string => {
      const patterns = [
        new RegExp(`<${tag}>([^<\\r\\n]+)`, 'i'),
        new RegExp(`<${tag}>\\s*([^<]+?)\\s*</${tag}>`, 'i'),
      ];
      for (const pattern of patterns) {
        const m = block.match(pattern);
        if (m && m[1]) return m[1].trim();
      }
      return '';
    };

    const dateStr = getValue('DTPOSTED');
    const amountStr = getValue('TRNAMT');
    const memo = getValue('MEMO') || getValue('NAME') || 'Transação importada';
    const fitid = getValue('FITID') || `imp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const trnType = getValue('TRNTYPE');

    if (!dateStr || !amountStr) return null;

    const date = this.parseOFXDate(dateStr);
    if (!date) return null;

    const amount = parseFloat(amountStr.replace(',', '.'));
    if (isNaN(amount)) return null;

    let type: 'income' | 'expense';
    if (trnType.toUpperCase() === 'CREDIT' || amount > 0) {
      type = 'income';
    } else {
      type = 'expense';
    }

    return {
      id: fitid,
      date,
      description: this.cleanDescription(memo),
      amount: Math.abs(amount),
      type,
      selected: true,
      rawData: block,
    };
  },

  parseOFXDate(dateStr: string): Date | null {
    const cleaned = dateStr.replace(/[^\d]/g, '').substring(0, 8);
    if (cleaned.length < 8) return null;

    const year = parseInt(cleaned.substring(0, 4));
    const month = parseInt(cleaned.substring(4, 6)) - 1;
    const day = parseInt(cleaned.substring(6, 8));

    const date = new Date(year, month, day);
    if (isNaN(date.getTime())) return null;

    return date;
  },

  cleanDescription(desc: string): string {
    return desc
      .replace(/\s+/g, ' ')
      .replace(/^\d{2}\/\d{2}\s*-?\s*/, '')
      .trim()
      .substring(0, 100);
  },

  parseCSV(content: string, hasHeader: boolean = true): ImportedTransaction[] {
    const lines = content.split(/\r?\n/).filter(line => line.trim());
    if (lines.length < (hasHeader ? 2 : 1)) return [];

    const transactions: ImportedTransaction[] = [];
    const startIndex = hasHeader ? 1 : 0;

    for (let i = startIndex; i < lines.length; i++) {
      const cols = this.parseCSVLine(lines[i]);
      if (cols.length < 3) continue;

      const trn = this.detectCSVFormat(cols, i);
      if (trn) transactions.push(trn);
    }

    return transactions.sort((a, b) => b.date.getTime() - a.date.getTime());
  },

  parseCSVLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if ((char === ',' || char === ';') && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim());

    return result;
  },

  detectCSVFormat(cols: string[], index: number): ImportedTransaction | null {
    let date: Date | null = null;
    let amount = 0;
    let description = '';
    let type: 'income' | 'expense' = 'expense';

    for (const col of cols) {
      if (!date) {
        date = this.parseFlexibleDate(col);
        if (date) continue;
      }

      const numVal = parseFloat(col.replace(/[R$\s]/g, '').replace(',', '.'));
      if (!isNaN(numVal) && numVal !== 0) {
        amount = Math.abs(numVal);
        type = numVal > 0 ? 'income' : 'expense';
        continue;
      }

      if (col.length > 3 && !description) {
        description = col;
      }
    }

    if (!date || amount === 0) return null;

    return {
      id: `csv_${index}_${Date.now()}`,
      date,
      description: description || 'Transação importada',
      amount,
      type,
      selected: true,
    };
  },

  parseFlexibleDate(str: string): Date | null {
    const cleaned = str.trim();
    
    const formats = [
      /^(\d{2})\/(\d{2})\/(\d{4})$/,
      /^(\d{2})-(\d{2})-(\d{4})$/,
      /^(\d{4})-(\d{2})-(\d{2})$/,
      /^(\d{4})\/(\d{2})\/(\d{2})$/,
    ];

    for (const format of formats) {
      const match = cleaned.match(format);
      if (match) {
        let year: number, month: number, day: number;
        
        if (format === formats[0] || format === formats[1]) {
          day = parseInt(match[1]);
          month = parseInt(match[2]) - 1;
          year = parseInt(match[3]);
        } else {
          year = parseInt(match[1]);
          month = parseInt(match[2]) - 1;
          day = parseInt(match[3]);
        }

        const date = new Date(year, month, day);
        if (!isNaN(date.getTime())) return date;
      }
    }

    return null;
  },

  async importFile(): Promise<ImportResult> {
    try {
      const file = await this.pickFile();
      if (!file) {
        return { success: false, transactions: [], error: 'Nenhum arquivo selecionado' };
      }

      const content = await this.readFileContent(file.uri);
      const fileType = this.detectFileType(file.name, content);

      if (!fileType) {
        return { 
          success: false, 
          transactions: [], 
          error: 'Formato não suportado. Use arquivos OFX ou CSV.' 
        };
      }

      let transactions: ImportedTransaction[];
      if (fileType === 'ofx') {
        transactions = this.parseOFX(content);
      } else {
        transactions = this.parseCSV(content);
      }

      if (transactions.length === 0) {
        return { 
          success: false, 
          transactions: [], 
          error: 'Nenhuma transação encontrada no arquivo.' 
        };
      }

      return {
        success: true,
        transactions,
        fileName: file.name,
        fileType,
      };
    } catch (error: any) {
      return {
        success: false,
        transactions: [],
        error: error.message || 'Erro ao processar arquivo',
      };
    }
  },
};

export default ImportService;
