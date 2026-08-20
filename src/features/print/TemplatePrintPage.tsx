import { useParams } from 'react-router-dom';
import { Alert, Box, CircularProgress } from '@mui/material';
import { useQuery } from '../../data/hooks';
import { PrintLayout } from './PrintLayout';

export function TemplatePrintPage() {
  const { id = '' } = useParams();
  const templateQuery = useQuery((b) => b.getTemplate(id), [id]);
  const template = templateQuery.data;

  if (templateQuery.loading && !template) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }
  if (!template) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">Template nicht gefunden.</Alert>
      </Box>
    );
  }

  const count = template.graph.nodes.length;

  return (
    <PrintLayout
      title={template.name}
      subtitle={template.description}
      meta={[`${count} Skill${count === 1 ? '' : 's'}`]}
      graph={template.graph}
    />
  );
}
