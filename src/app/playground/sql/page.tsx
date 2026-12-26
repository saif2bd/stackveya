import type { Metadata } from "next";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { SqlWorkspaceLazy } from "@/components/workspace/lazy-workspaces";
import { Disclosure } from "@/components/ui/disclosure";

export const metadata: Metadata = { title: "Database Playground", description: "Real PostgreSQL in your browser with sample tables, exercises and saved queries." };
export default function Page() {
  return (
    <WorkspaceShell id="sql">
      <div className="mx-auto max-w-5xl space-y-4">
        <h2 className="text-xl font-extrabold">SQL sandbox — Stage 5</h2>
        <SqlWorkspaceLazy />
        <Disclosure title="Sample tables" hint="students, courses, enrollments">
          <ul className="list-disc space-y-1 pl-5 text-sm"><li><code>students(id, full_name, email unique, year_of_study 1–4)</code> — 4 rows</li><li><code>courses(id, code unique, title, credits)</code> — 3 rows</li><li><code>enrollments(student_id → students, course_id → courses, grade)</code> — primary key (student_id, course_id)</li></ul>
          <p className="mt-2 text-sm">Design your own schema in <a href="/playground/diagrams?kind=erd" className="font-semibold text-terracotta-dark underline">Diagram Studio (ERD)</a>, then create it here with <code>CREATE TABLE</code>.</p>
        </Disclosure>
      </div>
    </WorkspaceShell>
  );
}
