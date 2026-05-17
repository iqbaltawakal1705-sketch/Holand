import fs from 'fs';
import path from 'path';

const DB_FILE = path.join(process.cwd(), 'database.json');

export async function getDb() {
  return {
    readDb,
    saveDb,
    run: async (query: string, params: any[] = []) => {
      const data = await readDb();
      const q = query.toUpperCase();
      
      if (q.includes('INSERT')) {
        const id = Date.now();
        data.inspections.push({ 
          id, 
          timestamp: params[0], 
          pcb_code: params[1], 
          status: params[2], 
          defect_type: params[3], 
          operator_name: params[4], 
          details: params[5] 
        });
        await saveDb(data);
        return { lastID: id };
      } else if (q.includes('DELETE')) {
        if (q.includes('WHERE')) {
          const idToDelete = parseInt(params[0]);
          data.inspections = data.inspections.filter((r: any) => r.id !== idToDelete);
        } else {
          data.inspections = [];
        }
        await saveDb(data);
        return { changes: 1 };
      }
      return { lastID: 0 };
    },
    all: async (query: string) => {
      const data = await readDb();
      return data.inspections.sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    },
    exec: async () => {} // No-op for init
  };
}

async function readDb() {
  if (!fs.existsSync(DB_FILE)) {
    return { inspections: [], templates: [] };
  }
  const content = fs.readFileSync(DB_FILE, 'utf-8');
  return JSON.parse(content);
}

async function saveDb(data: any) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

export interface InspectionRecord {
  id?: number;
  timestamp: string;
  pcb_code: string;
  status: 'OK' | 'NG';
  defect_type: string;
  operator_name: string;
  details?: string;
  image_url?: string;
}

export interface PCBTemplate {
  id: number;
  name: string;
  pcb_code: string;
  image_path: string;
  side: 'Front' | 'Back';
}
