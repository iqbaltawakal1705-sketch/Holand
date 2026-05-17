import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET() {
  try {
    const db = await getDb();
    const rows = await db.all('SELECT * FROM inspections ORDER BY timestamp DESC');
    
    const header = "nomor,tanggal,kode_pcb,status,jenis_kerusakan,nama_operator\n";
    const csvContent = rows.map((row: any) => {
      // Escape potential commas in details/types
      const defectType = (row.defect_type || '').replace(/"/g, '""');
      const operatorName = (row.operator_name || '').replace(/"/g, '""');
      return `${row.id},${row.timestamp},${row.pcb_code},${row.status},"${defectType}","${operatorName}"`;
    }).join('\n');

    const fullContent = header + csvContent;

    return new NextResponse(fullContent, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename=inspection_history.csv',
      },
    });
  } catch (error) {
    console.error('Export Error:', error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
