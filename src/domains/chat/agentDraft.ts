/** Context entered by a person stays editable and never causes a send. */
export function appendAgentContext(existing: string, context: string): string {
  const brief = context.trim().slice(0, 700);
  if (!brief || existing === brief || existing.endsWith('\n\n' + brief)) return existing;
  return [existing, brief].filter(Boolean).join('\n\n');
}
