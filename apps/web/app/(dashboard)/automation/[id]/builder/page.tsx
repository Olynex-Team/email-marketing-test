import { notFound } from 'next/navigation';
import { getWorkflow } from '@/lib/actions/automation';
import { WorkflowBuilder } from '../../../../../components/pages/automation/workflow-builder';

export const metadata = {
  title: 'Visual Workflow Builder | Marketing Automation',
};

export default async function WorkflowBuilderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await getWorkflow(id);

  if (!result.success || !result.data) {
    notFound();
  }

  return <WorkflowBuilder workflow={result.data} />;
}
