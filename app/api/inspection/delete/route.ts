import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import fs from 'fs';
import path from 'path';

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    console.log('Attempting to delete inspection log with ID:', id);

    if (!id) {
       return NextResponse.json({ success: false, error: 'ID required' }, { status: 400 });
    }

    // Logic for deleting from database
    const db = await getDb();
    
    // Delete from SQLite
    await db.run('DELETE FROM inspections WHERE id = ?', [id]);
    
    // We don't easily delete from CSV without rewriting, but SQLite is primary.
    // For now, SQLite deletion is enough for the UI to reflect changes correctly.

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
