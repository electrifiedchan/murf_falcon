import { NextResponse } from 'next/server';
import { execFileSync } from 'child_process';
import path from 'path';

const BACKEND_DIR = path.resolve(process.cwd(), '../backend');
const REFERENCE_ID = /^ESC-[A-F0-9]{6}$/;
const STATUSES = new Set(['OPEN', 'RESOLVED']);

// db.py lives in backend/src, so put it on sys.path before importing.
// Arguments go through argv, never into the code string, so request data
// cannot become Python source.
function runDb(script: string, args: string[] = []): string {
  return execFileSync(
    'uv',
    ['run', 'python', '-c', `import sys; sys.path.insert(0, './src'); ${script}`, ...args],
    { cwd: BACKEND_DIR, encoding: 'utf-8' }
  );
}

export async function GET() {
  try {
    const output = runDb('import json, db; print(json.dumps(db.get_all_escalation_tickets()))');
    const escalations = JSON.parse(output.trim());
    return NextResponse.json({ success: true, escalations });
  } catch (error: any) {
    console.error('API /api/escalations GET error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const referenceId = String(body?.reference_id ?? '').trim();
    const status = String(body?.status ?? '').trim().toUpperCase();

    if (!REFERENCE_ID.test(referenceId) || !STATUSES.has(status)) {
      return NextResponse.json(
        { success: false, error: 'A valid reference_id (ESC-XXXXXX) and status are required' },
        { status: 400 }
      );
    }

    runDb('import db; print(db.update_escalation_status(sys.argv[1], sys.argv[2]))', [
      referenceId,
      status,
    ]);

    return NextResponse.json({ success: true, reference_id: referenceId, status });
  } catch (error: any) {
    console.error('API /api/escalations POST error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
