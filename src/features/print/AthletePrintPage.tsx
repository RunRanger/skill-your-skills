import { useParams } from 'react-router-dom';
import { Alert, Box, CircularProgress } from '@mui/material';
import { useQuery } from '../../data/hooks';
import { computeProgress } from '../../domain/graph';
import { PrintLayout } from './PrintLayout';

export function AthletePrintPage() {
  const { id = '' } = useParams();
  const athleteQuery = useQuery((b) => b.getAthleteByLink(id), [id]);
  const athlete = athleteQuery.data;

  // Das Team steht nur auf dem Blatt — fehlt die Zuordnung, bleibt die Zeile leer.
  const teamQuery = useQuery(
    (b) => (athlete?.teamId ? b.getTeam(athlete.teamId) : Promise.resolve(null)),
    [athlete?.teamId],
  );

  if (athleteQuery.loading && !athlete) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }
  if (!athlete) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">Zu diesem Link gibt es keinen Athleten.</Alert>
      </Box>
    );
  }

  const progress = computeProgress(athlete);
  const team = teamQuery.data;

  return (
    <PrintLayout
      title={`${athlete.emoji} ${athlete.name}`}
      subtitle={team ? `${team.emoji} ${team.name}` : undefined}
      meta={[
        `Level ${progress.level}`,
        `${progress.doneCount}/${progress.totalCount} Skills`,
        `${progress.xp} XP`,
      ]}
      graph={athlete.graph}
      completed={athlete.completed}
    />
  );
}
